/**
 * Stripe Billing Queries
 *
 * Provides pricing and plan data for the billing UI.
 * Fetches live pricing from Stripe API and combines with plan configuration.
 */

import { action, query, mutation, internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import Stripe from "stripe";
import { SUBSCRIPTION_PRODUCTS, PlanConfig, getPlanConfig, getActiveSubscriptionProducts } from "./stripeConfig";
import { api, internal } from "./_generated/api";
import { logAudit, logInfo, logError } from "./utils/logger";
import { normalizeSubscriptionTier } from "./users";

/**
 * Initialize Stripe client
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
 * Calculate when the last drip should have occurred based on subscription creation
 *
 * For yearly subscriptions with monthly drips:
 * - Day 0: Initial credit (subscription creation)
 * - Day 30: 1st drip
 * - Day 60: 2nd drip
 * - Day 90: 3rd drip
 *
 * @param subscriptionCreatedAt - When the Stripe subscription was created (ms)
 * @param now - Current timestamp (ms)
 * @returns When the last drip should have occurred (ms)
 */
function calculateLastDripDate(subscriptionCreatedAt: number, now: number): number {
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const daysSinceCreation = (now - subscriptionCreatedAt) / (24 * 60 * 60 * 1000);
  const completedCycles = Math.floor(daysSinceCreation / 30);

  if (completedCycles === 0) {
    // Less than 30 days old, return creation date (initial credit only)
    return subscriptionCreatedAt;
  }

  // Calculate when the last drip should have occurred
  return subscriptionCreatedAt + (completedCycles * THIRTY_DAYS_MS);
}

interface PricingPlan {
  price_id: string;
  price_nickname: string | null;
  amount: number; // Price in cents
  currency: string;
  interval: "month" | "year";
  product_id: string;
  product_name: string;
  display_name: string;
  description: string;
  features: string[];
}

/**
 * Hardcoded plan features (from Django)
 */
const PLAN_FEATURES: Record<string, { features: string[]; monthlyFeatures?: string[]; yearlyFeatures?: string[] }> = {
  "Starter": {
    features: [
      "700 credits/month",
      "AI Rank Tracker",
      "Keyword Explorer",
      "Competitor Analysis",
      "Citation Builder",
      "Content Optimizer",
    ],
  },
  "Growth": {
    features: [
      "5,500 credits/month",
      "Everything in Starter",
      "Advanced Analytics",
      "Priority Support",
      "API Access",
    ],
  },
  "Scale": {
    features: [
      "30,000 credits/month",
      "Everything in Growth",
      "White-label Reports",
      "Dedicated Account Manager",
      "Custom Integrations",
    ],
  },
  "Enterprise": {
    features: [
      "150,000 credits/month",
      "Everything in Scale",
      "Unlimited Team Members",
      "24/7 Priority Support",
      "Custom SLAs",
    ],
  },
};

/**
 * Get available pricing plans by fetching from Stripe
 * This action runs on the server and fetches live Stripe data
 */
export const getAvailablePlans = action({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args): Promise<{
    current_plan: {
      price_id: string | null;
      price_nickname: string | null;
      amount: number;
      currency: string;
      interval: string;
      status: string;
    };
    plan_change_url: string | null;
    checkout_urls: PricingPlan[];
  }> => {
    const stripe = getStripeClient();

    // Get user by email
    const user = await ctx.runQuery(api.users.findByEmail, { email: args.email });
    if (!user) {
      throw new Error("User not found");
    }

    // Get current plan from user
    const currentPlan = {
      price_id: null,
      price_nickname: user.subscriptionTier || "Free",
      amount: 0,
      currency: "usd",
      interval: user.subscriptionInterval || "monthly",
      status: user.subscriptionStatus || "FREE",
    };

    // Fetch all prices from Stripe for our products (environment-specific only)
    const allPrices: Stripe.Price[] = [];
    const activeProducts = getActiveSubscriptionProducts();

    for (const productId of Object.keys(activeProducts)) {
      try {
        const prices = await stripe.prices.list({
          product: productId,
          active: true,
          expand: ["data.product"],
        });
        allPrices.push(...prices.data);
      } catch (error) {
        console.error(`Failed to fetch prices for product ${productId}:`, error);
      }
    }

    // Build checkout URLs for each price
    const baseUrl = process.env.NEXT_PUBLIC_CONVEX_URL || "https://brave-chinchilla-40.convex.site";
    const checkoutEndpoint = `${baseUrl}/stripe/createCheckoutSession`;

    const checkoutUrls: PricingPlan[] = allPrices
      .filter(price => {
        // Only include recurring prices
        return price.type === "recurring" && price.recurring;
      })
      .map(price => {
        const product = price.product as Stripe.Product;
        const planConfig = SUBSCRIPTION_PRODUCTS[product.id];

        if (!planConfig) {
          return null;
        }

        const interval = price.recurring!.interval as "month" | "year";
        const features = PLAN_FEATURES[planConfig.planName]?.features || [];

        return {
          price_id: price.id,
          price_nickname: price.nickname,
          amount: price.unit_amount || 0,
          currency: price.currency,
          interval,
          product_id: product.id,
          product_name: planConfig.planName,
          display_name: planConfig.displayName,
          description: planConfig.description,
          features,
        };
      })
      .filter((plan): plan is PricingPlan => plan !== null);

    return {
      current_plan: currentPlan,
      plan_change_url: null, // Not implemented yet
      checkout_urls: checkoutUrls,
    };
  },
});

/**
 * Internal query: Get all active annual subscribers
 */
export const getAnnualSubscribers = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("users")
      .filter((q) =>
        q.and(
          q.eq(q.field("subscriptionInterval"), "annual"),
          q.eq(q.field("subscriptionStatus"), "active")
        )
      )
      .collect();
  },
});

/**
 * Internal mutation: Update lastCreditDripAt after Stripe calculation
 */
export const updateLastCreditDripAt = internalMutation({
  args: {
    userId: v.id("users"),
    lastCreditDripAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      lastCreditDripAt: args.lastCreditDripAt,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Internal mutation: Update stripeCustomerId when fetched from Stripe
 */
export const updateStripeCustomerId = internalMutation({
  args: {
    userId: v.id("users"),
    stripeCustomerId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      stripeCustomerId: args.stripeCustomerId,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Internal mutation: Credit yearly drip to user
 */
export const creditYearlyDrip = internalMutation({
  args: {
    userId: v.id("users"),
    tierName: v.string(),
    monthlyCredits: v.number(),
    daysSinceLastDrip: v.number(),
    consumedLastCycle: v.number(),
    lastDripAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    const now = Date.now();
    const balanceBefore = user.currentCycleCreditsAvailable;
    const balanceAfter = args.monthlyCredits; // RESET to monthly credits (not add)

    // Update user credits - CRITICAL: Reset consumed to 0 for new cycle
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: 0, // Reset consumed credits for new monthly cycle
      lastCreditDripAt: now,
      updatedAt: now,
    });

    // Record ledger entry
    await ctx.db.insert("creditLedger", {
      userId: args.userId,
      amount: args.monthlyCredits,
      transactionType: "subscription_yearly_drip",
      operation: "subscription_yearly_drip",
      operationDetails: "cron_monthly_drip",
      description: `Monthly credit reset: ${args.tierName} Annual (${args.monthlyCredits} credits allocated, previous balance: ${balanceBefore})`,
      balanceAfter,
      metadata: JSON.stringify({
        tier: args.tierName,
        interval: "annual",
        lastDripAt: args.lastDripAt,
        daysElapsed: Math.floor(args.daysSinceLastDrip),
        consumedLastCycle: args.consumedLastCycle,
        balanceBefore,
      }),
      createdAt: now,
    });

    logAudit("yearly_drip.credited", { convexUserId: args.userId }, {
      tier: args.tierName,
      credits: args.monthlyCredits,
      balanceAfter,
      daysSinceLastDrip: Math.floor(args.daysSinceLastDrip),
    });

    return { balanceAfter };
  },
});

/**
 * Process yearly subscription credit drip
 * Runs daily via cron to drip monthly credits to annual subscribers
 *
 * Annual subscribers get their monthly credit allotment incrementally:
 * - Initial credits on subscription
 * - Monthly drip every 30 days thereafter
 *
 * @returns {processed, credited, skipped} - Processing statistics
 */
export const processYearlyCreditDrip = action({
  args: {},
  handler: async (ctx): Promise<{ processed: number; credited: number; skipped: number }> => {
    const now = Date.now();
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

    // Find all active annual subscribers
    const users = await ctx.runQuery(internal.stripeBilling.getAnnualSubscribers, {});

    logInfo("yearly_drip.users_found", undefined, { count: users.length });

    let processed = 0;
    let credited = 0;
    let skipped = 0;

    for (const user of users) {
      processed++;

      try {
        // ALWAYS query Stripe - it's our source of truth
        const stripe = getStripeClient();

        // Get or fetch Stripe customer ID
        let customerId = user.stripeCustomerId;
        if (!customerId) {
          if (!user.email) {
            logError("yearly_drip.no_email", { convexUserId: user._id }, {
              tier: user.subscriptionTier,
            });
            skipped++;
            continue;
          }

          const customers = await stripe.customers.list({
            email: user.email,
            limit: 1,
          });

          if (customers.data.length === 0) {
            logError("yearly_drip.no_stripe_customer_found", { convexUserId: user._id }, {
              tier: user.subscriptionTier,
              email: user.email,
            });
            skipped++;
            continue;
          }

          customerId = customers.data[0].id;

          // Save for future lookups
          await ctx.runMutation(internal.stripeBilling.updateStripeCustomerId, {
            userId: user._id,
            stripeCustomerId: customerId,
          });

          logInfo("yearly_drip.customer_id_fetched", { convexUserId: user._id }, {
            tier: user.subscriptionTier,
            stripeCustomerId: customerId,
          });
        }

        // Get active subscription
        const subscriptions = await stripe.subscriptions.list({
          customer: customerId,
          status: "active",
          limit: 1,
        });

        if (subscriptions.data.length === 0) {
          logError("yearly_drip.no_active_subscription", { convexUserId: user._id }, {
            tier: user.subscriptionTier,
          });
          skipped++;
          continue;
        }

        const subscription = subscriptions.data[0];
        const subscriptionCreatedAt = subscription.created * 1000;

        // Calculate theoretical drip date from Stripe (source of truth)
        const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
        const daysSinceCreation = (now - subscriptionCreatedAt) / (24 * 60 * 60 * 1000);
        const completedCycles = Math.floor(daysSinceCreation / 30);

        // If less than 30 days old, skip
        if (completedCycles === 0) {
          logInfo("yearly_drip.too_new", { convexUserId: user._id }, {
            tier: user.subscriptionTier,
            daysSinceCreation: Math.floor(daysSinceCreation),
            subscriptionCreatedAt: new Date(subscriptionCreatedAt).toISOString(),
          });
          skipped++;
          continue;
        }

        // Calculate theoretical last drip date (based on completed cycles)
        const theoreticalLastDripAt = subscriptionCreatedAt + (completedCycles * THIRTY_DAYS_MS);

        // Check if we need to drip
        const lastDripAt = user.lastCreditDripAt || 0;

        if (lastDripAt >= theoreticalLastDripAt) {
          // Already dripped for this cycle
          logInfo("yearly_drip.already_dripped", { convexUserId: user._id }, {
            tier: user.subscriptionTier,
            lastDripAt: new Date(lastDripAt).toISOString(),
            theoreticalLastDripAt: new Date(theoreticalLastDripAt).toISOString(),
            completedCycles,
          });
          skipped++;
          continue;
        }

        // Need to drip! Get credit amount
        const rawTierName = user.subscriptionTier || "";
        const tierName = normalizeSubscriptionTier(rawTierName);

        const TIER_CREDITS: Record<string, number> = {
          "starter": 700,
          "growth": 5500,
          "scale": 30000,
          "enterprise": 150000,
        };

        const monthlyCredits = TIER_CREDITS[tierName];

        if (!monthlyCredits) {
          logError("yearly_drip.invalid_tier", { convexUserId: user._id }, {
            rawTier: rawTierName,
            normalizedTier: tierName,
          });
          skipped++;
          continue;
        }

        // Credit the user (RESETS credits, doesn't ADD)
        await ctx.runMutation(internal.stripeBilling.creditYearlyDrip, {
          userId: user._id,
          tierName,
          monthlyCredits,
          daysSinceLastDrip: daysSinceCreation,
          consumedLastCycle: user.currentCycleCreditsConsumed || 0,
          lastDripAt: user.lastCreditDripAt,
        });

        // Update lastCreditDripAt to theoretical date (audit trail)
        await ctx.runMutation(internal.stripeBilling.updateLastCreditDripAt, {
          userId: user._id,
          lastCreditDripAt: theoreticalLastDripAt,
        });

        logInfo("yearly_drip.credited", { convexUserId: user._id }, {
          tier: tierName,
          monthlyCredits,
          completedCycles,
          subscriptionCreatedAt: new Date(subscriptionCreatedAt).toISOString(),
          theoreticalLastDripAt: new Date(theoreticalLastDripAt).toISOString(),
        });

        credited++;

      } catch (error) {
        logError("yearly_drip.error", { convexUserId: user._id }, {
          error: String(error),
          tier: user.subscriptionTier,
        });
        skipped++;
      }
    }

    return { processed, credited, skipped };
  },
});
