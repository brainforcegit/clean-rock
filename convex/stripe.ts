/**
 * Stripe Webhook Handler for Convex
 *
 * Handles Stripe webhook events directly in Convex, replacing Django webhook handler.
 * Processes subscription and payment events to manage user credits and subscriptions.
 *
 * Features:
 * - Proper signature verification using Stripe SDK
 * - Idempotency via stripeEvents table
 * - Complete audit trail via creditLedger
 * - Credit banking for upgrades/downgrades
 * - Monthly billing cycle resets
 * - Yearly plan monthly drip mechanism
 */

import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";
import Stripe from "stripe";
import {
  getPlanConfig,
  getCreditPack,
  isSubscriptionProduct,
  isCreditPack,
  isTestMode,
  getEnvironmentName,
  isValidForCurrentEnvironment,
} from "./stripeConfig";
import { logAudit, logError, logInfo, logWarn } from "./utils/logger";
import { normalizeSubscriptionTier } from "./users";

/**
 * Initialize Stripe with secret key
 */
function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY not configured");
  }
  return new Stripe(secretKey, {
    apiVersion: "2025-09-30.clover",
  });
}

/**
 * Main webhook handler
 */
export const handleStripeWebhook = httpAction(async (ctx, request) => {
  logInfo("stripe.webhook.received", undefined, {
    url: request.url,
    method: request.method,
  });

  try {
    // Get signature and payload
    const signature = request.headers.get("stripe-signature");
    const payload = await request.text();

    if (!signature) {
      logError("stripe.webhook.no_signature", undefined);
      return new Response(
        JSON.stringify({ error: "Missing stripe-signature header" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Verify signature using Stripe SDK
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      logError("stripe.webhook.no_secret", undefined);
      return new Response(
        JSON.stringify({ error: "Webhook secret not configured" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const stripe = getStripeClient();
    let event: Stripe.Event;

    try {
      event = await stripe.webhooks.constructEventAsync(
        payload,
        signature,
        webhookSecret
      );
    } catch (err) {
      logError("stripe.webhook.invalid_signature", undefined, {
        error: err instanceof Error ? err.message : String(err),
      });
      return new Response(
        JSON.stringify({
          error: "Invalid signature",
          details: err instanceof Error ? err.message : String(err),
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    logInfo("stripe.webhook.event", undefined, {
      eventId: event.id,
      eventType: event.type,
      environment: getEnvironmentName(),
      isTestMode: isTestMode(),
    });

    // Check for idempotency
    const existingEvent = await ctx.runQuery(
      api.stripeBillingDb.findStripeEventById,
      { eventId: event.id }
    );

    if (existingEvent) {
      logInfo("stripe.webhook.duplicate", undefined, { eventId: event.id });
      return new Response(
        JSON.stringify({ received: true, duplicate: true }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // Insert event record with "pending" status
    const rawJson = JSON.stringify(event).substring(0, 5000); // Truncate for storage
    const eventRecordId = await ctx.runMutation(
      api.stripeBillingDb.insertStripeEvent,
      {
        eventId: event.id,
        type: event.type,
        status: "pending",
        raw: rawJson,
      }
    );

    // Route to appropriate handler based on event type
    let result: any;

    try {
      switch (event.type) {
        case "checkout.session.completed":
          result = await handleCheckoutSessionCompleted(ctx, event, stripe);
          break;

        case "customer.subscription.created":
          result = await handleSubscriptionCreated(ctx, event, stripe);
          break;

        case "customer.subscription.updated":
          result = await handleSubscriptionUpdated(ctx, event, stripe);
          break;

        case "customer.subscription.deleted":
          result = await handleSubscriptionDeleted(ctx, event, stripe);
          break;

        case "invoice.paid":
          result = await handleInvoicePaid(ctx, event, stripe);
          break;

        case "invoice.payment_failed":
          result = await handlePaymentFailed(ctx, event, stripe);
          break;

        default:
          logInfo("stripe.webhook.unhandled_event", undefined, {
            eventType: event.type,
          });
          await ctx.runMutation(api.stripeBillingDb.markStripeEventProcessed, {
            id: eventRecordId,
          });
          return new Response(
            JSON.stringify({ received: true, handled: false }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
      }

      // Mark event as processed
      await ctx.runMutation(api.stripeBillingDb.markStripeEventProcessed, {
        id: eventRecordId,
      });

      logAudit("stripe.webhook.success", undefined, {
        eventId: event.id,
        eventType: event.type,
        result,
      });

      return new Response(JSON.stringify({ received: true, result }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      // Mark event as error
      await ctx.runMutation(api.stripeBillingDb.markStripeEventError, {
        id: eventRecordId,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error; // Re-throw to be caught by outer catch
    }
  } catch (error) {
    logError("stripe.webhook.error", undefined, {
      error: error instanceof Error ? error.message : String(error),
    });

    return new Response(
      JSON.stringify({
        error: "Webhook handler failed",
        details: error instanceof Error ? error.message : String(error),
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

/**
 * Handle checkout.session.completed event
 * Triggered when customer completes checkout (subscription or one-time payment)
 */
async function handleCheckoutSessionCompleted(
  ctx: any,
  event: Stripe.Event,
  stripe: Stripe
) {
  const session = event.data.object as Stripe.Checkout.Session;
  const customerEmail = session.customer_details?.email;

  if (!customerEmail) {
    logError("stripe.checkout.no_email", undefined, {
      sessionId: session.id,
    });
    return { error: "No customer email" };
  }

  logInfo("stripe.checkout.session_completed", undefined, {
    sessionId: session.id,
    customerEmail,
    mode: session.mode,
  });

  // Find user by email
  const user = await ctx.runQuery(api.users.findByEmail, {
    email: customerEmail,
  });

  if (!user) {
    logError("stripe.checkout.user_not_found", undefined, {
      email: customerEmail,
    });
    return { error: "User not found", email: customerEmail };
  }

  // Handle subscription checkout
  if (session.mode === "subscription" && session.subscription) {
    // Subscription will be handled by subscription.created event
    logInfo("stripe.checkout.subscription_mode", {
      convexUserId: user._id,
    });
    return { handled: "subscription.created will process" };
  }

  // Handle one-time payment (credit pack purchase)
  if (session.mode === "payment" && session.payment_status === "paid") {
    // Fetch line items to get product ID
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
      limit: 1,
    });

    if (lineItems.data.length === 0) {
      logError("stripe.checkout.no_line_items", {
        convexUserId: user._id,
      });
      return { error: "No line items found" };
    }

    const priceId = lineItems.data[0].price?.id;
    if (!priceId) {
      return { error: "No price ID found" };
    }

    // Get product ID from price
    const price = await stripe.prices.retrieve(priceId);
    const productId =
      typeof price.product === "string" ? price.product : price.product.id;

    // Check if this is a known credit pack
    if (!isCreditPack(productId)) {
      logWarn("stripe.checkout.unknown_product", {
        convexUserId: user._id,
      }, { productId, environment: getEnvironmentName() });
      return { error: "Unknown product", productId };
    }

    // Warn if product is from wrong environment
    if (!isValidForCurrentEnvironment(productId)) {
      logWarn("stripe.checkout.wrong_environment", {
        convexUserId: user._id,
      }, {
        productId,
        currentEnv: getEnvironmentName(),
        message: `Received ${isTestMode() ? 'LIVE' : 'TEST'} product in ${getEnvironmentName()} environment`
      });
    }

    const creditPack = getCreditPack(productId);
    if (!creditPack) {
      return { error: "Credit pack config not found" };
    }

    // Allocate credits (ADD to existing balance)
    const balanceBefore = user.currentCycleCreditsAvailable;
    const balanceAfter = balanceBefore + creditPack.credits;

    await ctx.runMutation(api.users.updateUserSubscription, {
      djangoUserId: user.djangoUserId,
      currentCycleCreditsAvailable: balanceAfter,
    });

    // Record in ledger
    await ctx.runMutation(api.stripeBillingDb.insertStripeBillingLedger, {
      userId: user._id,
      amount: creditPack.credits,
      transactionType: "purchase",
      operation: "stripe_credit_pack_purchase",
      description: `One-time credit pack purchased: ${creditPack.name} (+${creditPack.credits} credits)`,
      balanceAfter,
      metadata: JSON.stringify({
        stripeEventId: event.id,
        sessionId: session.id,
        productId,
        creditPackName: creditPack.name,
      }),
    });

    logAudit("stripe.checkout.credit_pack_purchased", {
      convexUserId: user._id,
    }, {
      productId,
      credits: creditPack.credits,
      balanceBefore,
      balanceAfter,
    });

    return {
      handled: "credit_pack_purchase",
      credits: creditPack.credits,
      balanceAfter,
    };
  }

  return { handled: false };
}

/**
 * Handle customer.subscription.created event
 * Allocate initial credits when subscription is created
 */
async function handleSubscriptionCreated(
  ctx: any,
  event: Stripe.Event,
  stripe: Stripe
) {
  const subscription = event.data.object as Stripe.Subscription;

  logInfo("stripe.subscription.created", undefined, {
    subscriptionId: subscription.id,
    customerId: subscription.customer,
    status: subscription.status,
  });

  // Get product ID and interval from subscription items
  const subscriptionItem = subscription.items.data[0];
  if (!subscriptionItem) {
    logError("stripe.subscription.no_items", undefined, {
      subscriptionId: subscription.id,
    });
    return { error: "No subscription items found" };
  }

  const productId = subscriptionItem.price.product as string;
  const interval = subscriptionItem.price.recurring?.interval;

  if (!interval) {
    return { error: "No interval found" };
  }

  // Check if this is a known subscription product
  if (!isSubscriptionProduct(productId)) {
    logWarn("stripe.subscription.unknown_product", undefined, {
      productId,
      environment: getEnvironmentName()
    });
    return { error: "Unknown product", productId };
  }

  // Warn if product is from wrong environment
  if (!isValidForCurrentEnvironment(productId)) {
    logWarn("stripe.subscription.wrong_environment", undefined, {
      productId,
      currentEnv: getEnvironmentName(),
      message: `Received ${isTestMode() ? 'LIVE' : 'TEST'} subscription in ${getEnvironmentName()} environment`
    });
  }

  // Get plan configuration
  const planConfig = getPlanConfig(productId);
  if (!planConfig) {
    return { error: "Plan config not found", productId };
  }

  // Get customer email
  const customer = await stripe.customers.retrieve(
    subscription.customer as string
  );
  const customerEmail =
    "email" in customer ? customer.email : null;

  if (!customerEmail) {
    logError("stripe.subscription.no_customer_email", undefined, {
      customerId: subscription.customer,
    });
    return { error: "No customer email" };
  }

  // Find user by email
  const user = await ctx.runQuery(api.users.findByEmail, {
    email: customerEmail,
  });

  if (!user) {
    logError("stripe.subscription.user_not_found", undefined, {
      email: customerEmail,
    });
    return { error: "User not found", email: customerEmail };
  }

  // IMPORTANT: For yearly plans, we always use monthly credits initially
  // The yearly total is dripped monthly via a cron job
  const credits = planConfig.creditsMonthly;
  const subscriptionTier = normalizeSubscriptionTier(planConfig.planName); // Normalize to lowercase
  const subscriptionInterval = interval === "year" ? "annual" : "monthly";

  // OVERWRITE credits to new plan (no banking)
  const balanceBefore = user.currentCycleCreditsAvailable;
  const balanceAfter = credits; // New plan credits (monthly allocation)

  logInfo("stripe.subscription.allocating_credits", {
    convexUserId: user._id,
  }, {
    productId,
    subscriptionTier,
    subscriptionInterval,
    oldCredits: balanceBefore,
    newCredits: credits,
  });

  // Update user subscription
  const updateData: any = {
    djangoUserId: user.djangoUserId,
    subscriptionTier,
    subscriptionInterval,
    subscriptionStatus: "active",
    currentCycleCreditsAvailable: balanceAfter,
    currentCycleCreditsConsumed: 0,
    stripeCustomerId: subscription.customer as string,
  };

  // For annual subscriptions, initialize lastCreditDripAt to avoid Stripe API calls on first cron run
  if (subscriptionInterval === "annual") {
    updateData.lastCreditDripAt = Date.now();
  }

  await ctx.runMutation(api.users.updateUserSubscription, updateData);

  // Record in ledger
  await ctx.runMutation(api.stripeBillingDb.insertStripeBillingLedger, {
    userId: user._id,
    amount: credits,
    transactionType: "subscription_renewal",
    operation: "stripe_subscription_activation",
    description: `Subscription activated: ${subscriptionTier} (${subscriptionInterval}) - ${credits} credits allocated`,
    balanceAfter,
    metadata: JSON.stringify({
      stripeEventId: event.id,
      subscriptionId: subscription.id,
      productId,
      interval: subscriptionInterval,
      previousCredits: balanceBefore,
    }),
  });

  logAudit("stripe.subscription.created", {
    convexUserId: user._id,
  }, {
    subscriptionId: subscription.id,
    tier: subscriptionTier,
    interval: subscriptionInterval,
    credits,
    balanceBefore,
    balanceAfter,
  });

  return {
    handled: "subscription_created",
    subscriptionId: subscription.id,
    tier: subscriptionTier,
    interval: subscriptionInterval,
    credits,
  };
}

/**
 * Handle customer.subscription.updated event
 * Update credits when plan changes or subscription status changes
 */
async function handleSubscriptionUpdated(
  ctx: any,
  event: Stripe.Event,
  stripe: Stripe
) {
  const subscription = event.data.object as Stripe.Subscription;
  const previousAttributes = event.data.previous_attributes as any;

  logInfo("stripe.subscription.updated", undefined, {
    subscriptionId: subscription.id,
    status: subscription.status,
    previousStatus: previousAttributes?.status,
  });

  // Get customer email
  const customer = await stripe.customers.retrieve(
    subscription.customer as string
  );
  const customerEmail =
    "email" in customer ? customer.email : null;

  if (!customerEmail) {
    return { error: "No customer email" };
  }

  // Find user by email
  const user = await ctx.runQuery(api.users.findByEmail, {
    email: customerEmail,
  });

  if (!user) {
    return { error: "User not found", email: customerEmail };
  }

  // Check if plan changed (upgrade/downgrade)
  // IMPORTANT: Take the LAST item when multiple exist (after upgrades, Stripe temporarily has both old and new items)
  const currentItem = subscription.items.data[subscription.items.data.length - 1];
  const productId = currentItem.price.product as string;
  const interval = currentItem.price.recurring?.interval;

  if (!interval || !isSubscriptionProduct(productId)) {
    return { error: "Invalid subscription product" };
  }

  const planConfig = getPlanConfig(productId);
  if (!planConfig) {
    return { error: "Plan config not found" };
  }

  // Normalize tier to lowercase to handle all case variations (STARTER → starter, Starter → starter)
  const newTier = normalizeSubscriptionTier(planConfig.planName);
  const newInterval = interval === "year" ? "annual" : "monthly";
  const newCredits = planConfig.creditsMonthly;

  // Check if this is a plan change (normalize existing tier for comparison)
  const currentTier = normalizeSubscriptionTier(user.subscriptionTier);
  const isPlanChange =
    currentTier !== newTier ||
    user.subscriptionInterval !== newInterval;

  if (isPlanChange) {
    // OVERWRITE credits to new plan (no banking)
    const balanceBefore = user.currentCycleCreditsAvailable;
    const balanceAfter = newCredits; // New plan monthly credits

    logInfo("stripe.subscription.plan_change", {
      convexUserId: user._id,
    }, {
      oldTier: user.subscriptionTier,
      newTier,
      oldInterval: user.subscriptionInterval,
      newInterval,
      oldCredits: balanceBefore,
      newCredits,
    });

    // Build update data
    const updateData: any = {
      djangoUserId: user.djangoUserId,
      subscriptionTier: newTier,
      subscriptionInterval: newInterval,
      subscriptionStatus: "active",
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: 0,
      stripeCustomerId: subscription.customer as string,
    };

    // For annual subscriptions, reset drip cycle; for monthly, clear it
    if (newInterval === "annual") {
      updateData.lastCreditDripAt = Date.now(); // Reset drip cycle on plan change
    } else {
      updateData.lastCreditDripAt = undefined; // Clear for monthly subscriptions
    }

    // Update user subscription
    await ctx.runMutation(api.users.updateUserSubscription, updateData);

    // Record in ledger
    await ctx.runMutation(api.stripeBillingDb.insertStripeBillingLedger, {
      userId: user._id,
      amount: newCredits,
      transactionType: "subscription_renewal",
      operation: "stripe_subscription_plan_change",
      description: `Plan changed: ${user.subscriptionTier} (${user.subscriptionInterval}) → ${newTier} (${newInterval}) - ${newCredits} credits allocated (old credits: ${balanceBefore} replaced)`,
      balanceAfter,
      metadata: JSON.stringify({
        stripeEventId: event.id,
        subscriptionId: subscription.id,
        oldTier: user.subscriptionTier,
        newTier,
        oldInterval: user.subscriptionInterval,
        newInterval,
        previousCredits: balanceBefore,
      }),
    });

    logAudit("stripe.subscription.plan_changed", {
      convexUserId: user._id,
    }, {
      oldTier: user.subscriptionTier,
      newTier,
      balanceBefore,
      balanceAfter,
    });

    return {
      handled: "plan_change",
      oldTier: user.subscriptionTier,
      newTier,
      credits: newCredits,
    };
  }

  // Check if status changed to cancelled/paused
  if (
    subscription.status === "canceled" ||
    subscription.status === "past_due" ||
    subscription.status === "unpaid"
  ) {
    await ctx.runMutation(api.users.updateUserSubscription, {
      djangoUserId: user.djangoUserId,
      subscriptionStatus:
        subscription.status === "canceled" ? "cancelled" : "expired",
    });

    logAudit("stripe.subscription.status_changed", {
      convexUserId: user._id,
    }, {
      status: subscription.status,
    });

    return { handled: "status_change", status: subscription.status };
  }

  return { handled: "subscription.updated - no action needed" };
}

/**
 * Handle customer.subscription.deleted event
 * Reset user to free tier when subscription is cancelled
 */
async function handleSubscriptionDeleted(
  ctx: any,
  event: Stripe.Event,
  stripe: Stripe
) {
  const subscription = event.data.object as Stripe.Subscription;

  logInfo("stripe.subscription.deleted", undefined, {
    subscriptionId: subscription.id,
    customerId: subscription.customer,
  });

  // Get customer email
  const customer = await stripe.customers.retrieve(
    subscription.customer as string
  );
  const customerEmail =
    "email" in customer ? customer.email : null;

  if (!customerEmail) {
    return { error: "No customer email" };
  }

  // Find user by email
  const user = await ctx.runQuery(api.users.findByEmail, {
    email: customerEmail,
  });

  if (!user) {
    return { error: "User not found", email: customerEmail };
  }

  // Reset to free tier
  await ctx.runMutation(api.users.updateUserSubscription, {
    djangoUserId: user.djangoUserId,
    subscriptionTier: "free",
    subscriptionStatus: "cancelled",
    currentCycleCreditsAvailable: 0,
    currentCycleCreditsConsumed: 0,
  });

  // Record in ledger
  await ctx.runMutation(api.stripeBillingDb.insertStripeBillingLedger, {
    userId: user._id,
    amount: -user.currentCycleCreditsAvailable,
    transactionType: "adjustment",
    operation: "stripe_subscription_cancelled",
    description: `Subscription cancelled - credits reset to 0 (${user.currentCycleCreditsAvailable} credits removed)`,
    balanceAfter: 0,
    metadata: JSON.stringify({
      stripeEventId: event.id,
      subscriptionId: subscription.id,
      previousTier: user.subscriptionTier,
    }),
  });

  logAudit("stripe.subscription.deleted", {
    convexUserId: user._id,
  }, {
    subscriptionId: subscription.id,
  });

  return { handled: "subscription_deleted" };
}

/**
 * Handle invoice.paid event
 * Handle recurring payments and subscription renewals
 * IMPORTANT: Reset consumed credits to 0 on new billing cycle
 */
async function handleInvoicePaid(
  ctx: any,
  event: Stripe.Event,
  stripe: Stripe
) {
  const invoice = event.data.object as any; // Cast to any since expanded fields aren't in type

  logInfo("stripe.invoice.paid", undefined, {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    subscriptionId: invoice.subscription,
  });

  // Only process subscription invoices
  if (!invoice.subscription) {
    logInfo("stripe.invoice.not_subscription", undefined, {
      invoiceId: invoice.id,
    });
    return { handled: "not_subscription_invoice" };
  }

  // Get customer email
  const customer = await stripe.customers.retrieve(invoice.customer as string);
  const customerEmail =
    "email" in customer ? customer.email : null;

  if (!customerEmail) {
    return { error: "No customer email" };
  }

  // Find user by email
  const user = await ctx.runQuery(api.users.findByEmail, {
    email: customerEmail,
  });

  if (!user) {
    return { error: "User not found", email: customerEmail };
  }

  // Get subscription details
  const subscription = await stripe.subscriptions.retrieve(
    invoice.subscription as string
  );

  const subscriptionItem = subscription.items.data[0];
  const productId = subscriptionItem.price.product as string;
  const interval = subscriptionItem.price.recurring?.interval;

  if (!interval || !isSubscriptionProduct(productId)) {
    return { error: "Invalid subscription product" };
  }

  const planConfig = getPlanConfig(productId);
  if (!planConfig) {
    return { error: "Plan config not found" };
  }

  // Monthly credits allocation (same for both monthly and yearly plans)
  const credits = planConfig.creditsMonthly;
  const subscriptionTier = normalizeSubscriptionTier(planConfig.planName); // Normalize to lowercase
  const subscriptionInterval = interval === "year" ? "annual" : "monthly";

  // CRITICAL: Reset consumed credits to 0 for new billing cycle
  const balanceBefore = user.currentCycleCreditsAvailable;
  const balanceAfter = credits;

  logInfo("stripe.invoice.monthly_renewal", {
    convexUserId: user._id,
  }, {
    invoiceId: invoice.id,
    subscriptionTier,
    subscriptionInterval,
    credits,
    consumedLastCycle: user.currentCycleCreditsConsumed,
  });

  // Update user - reset consumed to 0, set new credits
  await ctx.runMutation(api.users.updateUserSubscription, {
    djangoUserId: user.djangoUserId,
    subscriptionTier,
    subscriptionInterval,
    subscriptionStatus: "active",
    currentCycleCreditsAvailable: balanceAfter,
    currentCycleCreditsConsumed: 0, // RESET to 0 for new cycle
    stripeCustomerId: invoice.customer as string,
  });

  // Record in ledger
  await ctx.runMutation(api.stripeBillingDb.insertStripeBillingLedger, {
    userId: user._id,
    amount: credits,
    transactionType: "subscription_renewal",
    operation: "stripe_monthly_renewal",
    description: `Monthly billing cycle renewal: ${subscriptionTier} (${subscriptionInterval}) - ${credits} credits allocated`,
    balanceAfter,
    metadata: JSON.stringify({
      stripeEventId: event.id,
      invoiceId: invoice.id,
      subscriptionId: subscription.id,
      productId,
      interval: subscriptionInterval,
      consumedLastCycle: user.currentCycleCreditsConsumed,
    }),
  });

  logAudit("stripe.invoice.paid", {
    convexUserId: user._id,
  }, {
    invoiceId: invoice.id,
    tier: subscriptionTier,
    credits,
    balanceBefore,
    balanceAfter,
    consumedLastCycle: user.currentCycleCreditsConsumed,
  });

  return {
    handled: "invoice_paid",
    credits,
    balanceAfter,
    resetConsumed: true,
  };
}

/**
 * Handle invoice.payment_failed event
 * Log payment failures for monitoring
 */
async function handlePaymentFailed(
  ctx: any,
  event: Stripe.Event,
  stripe: Stripe
) {
  const invoice = event.data.object as any; // Cast to any since expanded fields aren't in type

  logError("stripe.payment.failed", undefined, {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    subscriptionId: invoice.subscription,
  });

  // Get customer email for logging
  const customer = await stripe.customers.retrieve(invoice.customer as string);
  const customerEmail =
    "email" in customer ? customer.email : null;

  if (customerEmail) {
    const user = await ctx.runQuery(api.users.findByEmail, {
      email: customerEmail,
    });

    if (user) {
      logError("stripe.payment.failed.user", {
        convexUserId: user._id,
      }, {
        invoiceId: invoice.id,
      });
    }
  }

  return { handled: "payment_failed - logged" };
}

/**
 * CORS headers for HTTP actions
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

/**
 * HTTP Action: Create Stripe Checkout Session
 *
 * Creates a Stripe checkout session for subscriptions or one-time credit packs.
 * Mirrors Django's create_stripe_checkout_session functionality.
 *
 * Request body:
 * {
 *   "priceId": "price_xxx",
 *   "mode": "subscription" | "payment",
 *   "email": "user@example.com",
 *   "couponId": "coupon_xxx" (optional)
 * }
 */
export const createCheckoutSession = httpAction(async (ctx, request) => {
  logInfo("stripe.checkout.create", undefined, { url: request.url });

  try {
    // Parse request body
    const body = await request.json();
    const { priceId, mode, email, couponId } = body;

    if (!priceId) {
      return new Response(
        JSON.stringify({ error: "Missing priceId" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        }
      );
    }

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Missing email" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        }
      );
    }

    const checkoutMode = mode || "subscription";

    logInfo("stripe.checkout.params", undefined, {
      priceId,
      mode: checkoutMode,
      email,
      hasCoupon: !!couponId,
    });

    // Get Stripe client
    const stripe = getStripeClient();

    // Fetch price details from Stripe
    const price = await stripe.prices.retrieve(priceId, {
      expand: ["product"],
    });

    if (!price.product || typeof price.product === "string") {
      logError("stripe.checkout.invalid_price", undefined, { priceId });
      return new Response(
        JSON.stringify({ error: "Invalid price configuration" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        }
      );
    }

    const productId = price.product.id;

    // Get user by email
    const user = await ctx.runQuery(api.users.findByEmail, { email });
    if (!user) {
      logError("stripe.checkout.user_not_found", undefined, { email });
      return new Response(
        JSON.stringify({ error: "User not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        }
      );
    }

    // Build success URL with query params (like Django)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.trackings.ai";
    const successUrl = new URL(`${baseUrl}/thank-you-purchase-1`);
    successUrl.searchParams.set("session_id", "{CHECKOUT_SESSION_ID}");
    successUrl.searchParams.set("price", priceId);
    successUrl.searchParams.set("product", productId);
    successUrl.searchParams.set("email", email);

    const cancelUrl = `${baseUrl}/dashboard/billing`;

    // Prepare session parameters
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      allow_promotion_codes: true,
      cancel_url: cancelUrl,
      client_reference_id: user.djangoUserId,
      metadata: {
        convex_user_id: user._id,
        django_user_id: user.djangoUserId,
        product_id: productId,
      },
      mode: checkoutMode as "subscription" | "payment",
      success_url: successUrl.toString(),
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
    };

    // Add customer or customer_email
    if (user.stripeCustomerId) {
      sessionParams.customer = user.stripeCustomerId;
    } else {
      sessionParams.customer_email = email;
    }

    // Add coupon if provided
    if (couponId) {
      sessionParams.discounts = [{ coupon: couponId }];
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create(sessionParams);

    logInfo("stripe.checkout.created", {
      convexUserId: user._id,
    }, {
      sessionId: session.id,
      priceId,
      mode: checkoutMode,
      url: session.url,
    });

    return new Response(
      JSON.stringify({
        url: session.url,
        id: session.id,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error) {
    logError("stripe.checkout.error", undefined, {
      error: error instanceof Error ? error.message : String(error),
    });

    return new Response(
      JSON.stringify({
        error: "Failed to create checkout session",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});

/**
 * HTTP Action: List invoices for a user
 * Fetches invoices from Stripe API for the authenticated user
 */
export const listInvoices = httpAction(async (ctx, request) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const url = new URL(request.url);
    const email = url.searchParams.get("email");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const starting_after = url.searchParams.get("starting_after");

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email is required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get user by email
    const user = await ctx.runQuery(api.users.findByEmail, { email });
    if (!user) {
      return new Response(
        JSON.stringify({ error: "User not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // If no Stripe customer, return empty list
    if (!user.stripeCustomerId) {
      return new Response(
        JSON.stringify({
          invoices: [],
          has_more: false,
          total: 0,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Fetch invoices from Stripe
    const stripe = getStripeClient();
    const params: Stripe.InvoiceListParams = {
      customer: user.stripeCustomerId,
      limit,
    };

    if (starting_after) {
      params.starting_after = starting_after;
    }

    const invoices = await stripe.invoices.list(params);

    // Format invoices for frontend
    const formattedInvoices = invoices.data.map((invoice) => ({
      id: invoice.id,
      number: invoice.number || invoice.id,
      date: invoice.created,
      due_date: invoice.due_date || invoice.created,
      amount_paid: invoice.amount_paid,
      amount_due: invoice.amount_due,
      currency: invoice.currency,
      status: invoice.status,
      pdf_url: invoice.invoice_pdf || "",
      hosted_url: invoice.hosted_invoice_url || "",
      description: invoice.description || "",
      period_start: invoice.period_start,
      period_end: invoice.period_end,
    }));

    logInfo("stripe.invoices.listed", {
      convexUserId: user._id,
    }, {
      count: formattedInvoices.length,
      has_more: invoices.has_more,
    });

    return new Response(
      JSON.stringify({
        invoices: formattedInvoices,
        has_more: invoices.has_more,
        total: formattedInvoices.length,
        next_cursor: invoices.has_more ? invoices.data[invoices.data.length - 1]?.id : undefined,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error) {
    logError("stripe.invoices.error", undefined, {
      error: error instanceof Error ? error.message : String(error),
    });

    return new Response(
      JSON.stringify({
        error: "Failed to fetch invoices",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});

/**
 * HTTP Action: Create customer portal session
 * Generates a link to Stripe customer portal for subscription management
 */
export const createCustomerPortalSession = httpAction(async (ctx, request) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email is required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get user by email
    const user = await ctx.runQuery(api.users.findByEmail, { email });
    if (!user) {
      return new Response(
        JSON.stringify({ error: "User not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // If user doesn't have a Stripe customer ID, try to fetch it from Stripe
    let stripeCustomerId = user.stripeCustomerId;

    if (!stripeCustomerId) {
      logInfo("stripe.portal.missing_customer_id", { convexUserId: user._id }, { email });

      const stripe = getStripeClient();

      // Search for customer by email in Stripe
      try {
        const customers = await stripe.customers.list({
          email: email,
          limit: 1,
        });

        if (customers.data.length > 0) {
          const stripeCustomer = customers.data[0];
          stripeCustomerId = stripeCustomer.id;

          // Update user record with the Stripe customer ID
          await ctx.runMutation(api.users.updateUserSubscription, {
            djangoUserId: user.djangoUserId,
            stripeCustomerId: stripeCustomerId,
          });

          logInfo("stripe.portal.customer_id_populated", { convexUserId: user._id }, {
            stripeCustomerId,
            email,
          });
        } else {
          logError("stripe.portal.no_stripe_customer", { convexUserId: user._id }, { email });
          return new Response(
            JSON.stringify({ error: "No Stripe customer found. Please contact support if you have an active subscription." }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
      } catch (error) {
        logError("stripe.portal.customer_lookup_failed", { convexUserId: user._id }, {
          error: error instanceof Error ? error.message : String(error),
          email,
        });
        return new Response(
          JSON.stringify({ error: "Failed to lookup Stripe customer" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // Create customer portal session
    const stripe = getStripeClient();
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.trackings.ai";
    const returnUrl = `${baseUrl}/dashboard/billing`;

    const session = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: returnUrl,
    });

    logInfo("stripe.portal.created", {
      convexUserId: user._id,
    }, {
      sessionId: session.id,
      url: session.url,
    });

    return new Response(
      JSON.stringify({
        url: session.url,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error) {
    logError("stripe.portal.error", undefined, {
      error: error instanceof Error ? error.message : String(error),
    });

    return new Response(
      JSON.stringify({
        error: "Failed to create customer portal session",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
