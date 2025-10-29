/**
 * Test helpers for manual testing
 * DO NOT USE IN PRODUCTION
 */

import { mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Manually set lastCreditDripAt for testing yearly drip
 */
export const setLastCreditDripAt = mutation({
  args: {
    userId: v.id("users"),
    daysAgo: v.number(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const daysAgoMs = args.daysAgo * 24 * 60 * 60 * 1000;
    const timestamp = now - daysAgoMs;

    await ctx.db.patch(args.userId, {
      lastCreditDripAt: timestamp,
      updatedAt: now,
    });

    return {
      success: true,
      lastCreditDripAt: timestamp,
      daysAgo: args.daysAgo,
    };
  },
});
