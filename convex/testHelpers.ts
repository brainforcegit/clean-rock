/**
 * Test helpers for manual testing
 * DO NOT USE IN PRODUCTION
 */

import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { normalizeSubscriptionTier } from "./users";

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

/**
 * Simulate credit pack purchase for testing
 */
export const simulateCreditPackPurchase = mutation({
  args: {
    userId: v.id("users"),
    credits: v.number(),
    packName: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    const now = Date.now();
    const balanceBefore = user.currentCycleCreditsAvailable;
    const balanceAfter = balanceBefore + args.credits;

    // Add credits to balance
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      updatedAt: now,
    });

    // Record in ledger
    await ctx.db.insert("creditLedger", {
      userId: args.userId,
      amount: args.credits,
      transactionType: "purchase",
      operation: "test_credit_pack_purchase",
      operationDetails: "test_helper",
      description: `TEST: Credit pack purchased: ${args.packName} (+${args.credits} credits)`,
      balanceAfter,
      metadata: JSON.stringify({
        packName: args.packName,
        test: true,
      }),
      createdAt: now,
    });

    return {
      success: true,
      packName: args.packName,
      credits: args.credits,
      balanceBefore,
      balanceAfter,
    };
  },
});

/**
 * Clear lastCreditDripAt to simulate migration scenario
 * This tests the Stripe calculation logic for users without drip timestamps
 */
export const clearLastCreditDripAt = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    const now = Date.now();
    await ctx.db.patch(args.userId, {
      lastCreditDripAt: undefined,
      updatedAt: now,
    });

    return {
      success: true,
      userId: args.userId,
      previousLastCreditDripAt: user.lastCreditDripAt,
      stripeCustomerId: user.stripeCustomerId,
    };
  },
});

/**
 * Test normalization function with all case variations
 */
export const testNormalization = query({
  args: {},
  handler: async () => {
    const testCases = [
      "STARTER",
      "Starter",
      "starter",
      "StArTeR",
      "GROWTH",
      "Growth",
      "growth",
      "SCALE",
      "Scale",
      "scale",
      "ENTERPRISE",
      "Enterprise",
      "enterprise",
      "FREE",
      "Free",
      "free",
      "MID", // Legacy
      "mid",
    ];

    const results = testCases.map((input) => ({
      input,
      output: normalizeSubscriptionTier(input),
    }));

    return {
      testCases: results,
      allNormalized: results.every((r) =>
        ["starter", "growth", "scale", "enterprise", "free"].includes(r.output)
      ),
    };
  },
});
