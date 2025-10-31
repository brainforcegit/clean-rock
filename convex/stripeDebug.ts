/**
 * Stripe Debug Utilities
 */

import { action } from "./_generated/server";
import { v } from "convex/values";
import Stripe from "stripe";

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
 * Get subscription details from Stripe by customer ID
 */
export const getCustomerSubscriptions = action({
  args: {
    customerId: v.string(),
  },
  handler: async (ctx, args) => {
    const stripe = getStripeClient();

    // Get customer details
    const customerResponse = await stripe.customers.retrieve(args.customerId);

    if (customerResponse.deleted) {
      return {
        error: "Customer has been deleted",
        customerId: args.customerId,
      };
    }

    const customer = customerResponse as Stripe.Customer;

    // Get all subscriptions for this customer
    const subscriptions = await stripe.subscriptions.list({
      customer: args.customerId,
      limit: 10,
    });

    // Get detailed subscription info
    const subscriptionDetails = subscriptions.data.map(sub => {
      const subAny = sub as any;
      return {
        id: sub.id,
        status: sub.status,
        created: sub.created,
        createdDate: new Date(sub.created * 1000).toISOString(),
        currentPeriodStart: subAny.current_period_start ? new Date(subAny.current_period_start * 1000).toISOString() : null,
        currentPeriodEnd: subAny.current_period_end ? new Date(subAny.current_period_end * 1000).toISOString() : null,
        canceledAt: subAny.canceled_at ? new Date(subAny.canceled_at * 1000).toISOString() : null,
        cancelAtPeriodEnd: subAny.cancel_at_period_end,
        interval: sub.items.data[0]?.plan.interval,
        intervalCount: sub.items.data[0]?.plan.interval_count,
        productId: sub.items.data[0]?.price.product,
        priceId: sub.items.data[0]?.price.id,
        amount: sub.items.data[0]?.price.unit_amount,
        currency: sub.items.data[0]?.price.currency,
      };
    });

    return {
      customer: {
        id: customer.id,
        email: customer.email || null,
        created: customer.created,
        createdDate: new Date(customer.created * 1000).toISOString(),
      },
      subscriptions: subscriptionDetails,
    };
  },
});

/**
 * Get subscription by email
 */
export const getSubscriptionByEmail = action({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const stripe = getStripeClient();

    // Find customer by email
    const customers = await stripe.customers.list({
      email: args.email,
      limit: 1,
    });

    if (customers.data.length === 0) {
      return {
        error: "No customer found with this email in Stripe",
        email: args.email,
      };
    }

    const customer = customers.data[0];

    // Get subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: customer.id,
      limit: 10,
    });

    const subscriptionDetails = subscriptions.data.map(sub => {
      const subAny = sub as any;
      return {
        id: sub.id,
        status: sub.status,
        created: sub.created,
        createdDate: new Date(sub.created * 1000).toISOString(),
        createdTimestamp: sub.created * 1000,
        currentPeriodStart: subAny.current_period_start ? new Date(subAny.current_period_start * 1000).toISOString() : null,
        currentPeriodEnd: subAny.current_period_end ? new Date(subAny.current_period_end * 1000).toISOString() : null,
        canceledAt: subAny.canceled_at ? new Date(subAny.canceled_at * 1000).toISOString() : null,
        cancelAtPeriodEnd: subAny.cancel_at_period_end,
        interval: sub.items.data[0]?.plan.interval,
        intervalCount: sub.items.data[0]?.plan.interval_count,
        productId: sub.items.data[0]?.price.product as string,
        priceId: sub.items.data[0]?.price.id,
        amount: sub.items.data[0]?.price.unit_amount,
        currency: sub.items.data[0]?.price.currency,
        metadata: sub.metadata,
      };
    });

    return {
      customer: {
        id: customer.id,
        email: customer.email,
        created: customer.created,
        createdDate: new Date(customer.created * 1000).toISOString(),
        metadata: customer.metadata,
      },
      subscriptions: subscriptionDetails,
      totalSubscriptions: subscriptions.data.length,
    };
  },
});
