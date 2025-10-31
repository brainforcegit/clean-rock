/**
 * Diagnostic queries for data quality checks
 */

import { query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Get sample of users marked as annual subscribers
 */
export const sampleAnnualSubscribers = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const users = await ctx.db
      .query("users")
      .filter((q) =>
        q.and(
          q.eq(q.field("subscriptionInterval"), "annual"),
          q.eq(q.field("subscriptionStatus"), "active")
        )
      )
      .take(args.limit || 10);

    return users.map(u => ({
      _id: u._id,
      email: u.email,
      subscriptionTier: u.subscriptionTier,
      subscriptionInterval: u.subscriptionInterval,
      subscriptionStatus: u.subscriptionStatus,
      stripeCustomerId: u.stripeCustomerId || "MISSING",
      createdAt: new Date(u.createdAt).toISOString(),
      lastCreditDripAt: u.lastCreditDripAt ? new Date(u.lastCreditDripAt).toISOString() : null,
    }));
  },
});
