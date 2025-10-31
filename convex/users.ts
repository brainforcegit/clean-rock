import { mutation, query, internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { usersTableFields } from "./schema";
import { logAudit, logError, logInfo, logWarn } from "./utils/logger";
import { internal } from "./_generated/api";

/**
 * Normalize subscription tier to consistent lowercase format.
 * Handles all case variations: "STARTER", "Starter", "starter", "StArTeR" → "starter"
 *
 * @param tier - Subscription tier in any case format
 * @returns Normalized lowercase tier ("starter", "growth", "scale", "enterprise", "free")
 */
export function normalizeSubscriptionTier(tier: string | undefined): string {
  if (!tier) return "free";

  // Convert to lowercase: "STARTER" -> "starter", "Starter" -> "starter"
  const normalized = tier.toLowerCase();

  // Map legacy/alternate names to standard names
  const tierMap: Record<string, string> = {
    "free": "free",
    "starter": "starter",
    "growth": "growth",
    "scale": "scale",
    "enterprise": "enterprise",
    "mid": "growth", // Legacy MID plan (5,500 credits/month) maps to Growth
    "daily": "enterprise", // Legacy DAILY plan maps to enterprise
  };

  return tierMap[normalized] || normalized;
}

// Query user by email
export const findByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
  },
});

// Query user by Convex ID
export const getUserById = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Query user by Django ID - this is the main query for getting current user
export const getUserByDjangoId = query({
  args: { djangoUserId: usersTableFields.djangoUserId },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", args.djangoUserId))
      .first();
  },
});

// Create user - ONLY called on initial signup
export const createUserFromDjango = mutation({
  args: {
    djangoUserId: usersTableFields.djangoUserId,
    email: usersTableFields.email,
  },
  handler: async (ctx, args) => {
    // Check if user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", args.djangoUserId))
      .first();

    if (existingUser) {
      // User already exists, return existing ID
      logInfo("user.create.skip_existing", { convexUserId: existingUser._id, djangoUserId: existingUser.djangoUserId, email: existingUser.email });
      return existingUser._id;
    }

    // Create new user with default values
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      djangoUserId: args.djangoUserId,
      email: args.email,
      subscriptionTier: "free", // Default tier
      subscriptionInterval: "annual", // Default to annual
      subscriptionStatus: "active", // Default status
      currentCycleCreditsAvailable: 0, // No default credits for free tier
      currentCycleCreditsConsumed: 0,
      lifetimeCreditsUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
    logAudit("user.create", { convexUserId: userId, djangoUserId: args.djangoUserId, email: args.email }, {
      defaults: {
        subscriptionTier: "free",
        subscriptionInterval: "annual",
        subscriptionStatus: "active",
      },
    });
    
    return userId;
  },
});

// Update user subscription tier - for testing billing flow
export const updateUserSubscriptionTier = mutation({
  args: {
    djangoUserId: usersTableFields.djangoUserId,
      subscriptionTier: v.string(),
    subscriptionInterval: v.optional(v.union(v.literal("monthly"), v.literal("annual"))),
  },
  handler: async (ctx, args) => {
    // Find user by Django ID (our authentication system)
    const user = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", args.djangoUserId))
      .first();

    if (!user) {
      logError("user.subscription.update.not_found", { djangoUserId: args.djangoUserId });
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Update subscription tier and related fields
    const now = Date.now();
    let creditsForTier = 0; // No default credits for free tier
    
    // Set credits based on tier (matching Django BE V2 products - title case)
    if (args.subscriptionTier === "Starter") {
      creditsForTier = 700; // 700 RankTracker credits
    } else if (args.subscriptionTier === "Growth") {
      creditsForTier = 5500; // 5,500 ALL credits
    } else if (args.subscriptionTier === "Scale") {
      creditsForTier = 30000; // 30,000 ALL credits
    } else if (args.subscriptionTier === "Enterprise") {
      creditsForTier = 150000; // 150,000 ALL credits
    }

    await ctx.db.patch(user._id, {
      subscriptionTier: args.subscriptionTier,
      subscriptionInterval: args.subscriptionInterval,
      subscriptionStatus: "active",
      currentCycleCreditsAvailable: creditsForTier,
      currentCycleCreditsConsumed: 0, // Reset consumed credits
      updatedAt: now,
    });
    logAudit("user.subscription.update", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, {
      newTier: args.subscriptionTier,
      subscriptionInterval: args.subscriptionInterval,
      creditsForTier,
    });
    
    return { success: true, newTier: args.subscriptionTier };
  },
});

// Internal function to check if user has sufficient credits
export const checkUserCredits = internalQuery({
  args: {
    userId: v.id("users"),
    creditsNeeded: v.number(),
  },
  handler: async (ctx, { userId, creditsNeeded }) => {
    const user = await ctx.db.get(userId);
    if (!user) {
      logError("credits.check.user_not_found", { convexUserId: userId });
      return { hasCredits: false, error: "User not found" };
    }

    const availableCredits = user.currentCycleCreditsAvailable;
    logInfo("credits.check", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, {
      availableCredits,
      creditsNeeded,
      hasCredits: availableCredits >= creditsNeeded,
    });
    return {
      hasCredits: availableCredits >= creditsNeeded,
      availableCredits,
      creditsNeeded,
    };
  },
});

// Internal function to deduct credits from user account
export const deductUserCredits = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToDeduct: v.number(),
  },
  handler: async (ctx, { userId, creditsToDeduct }) => {
    const user = await ctx.db.get(userId);
    if (!user) {
      logError("credits.deduct.user_not_found", { convexUserId: userId });
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    if (user.currentCycleCreditsAvailable < creditsToDeduct) {
      logWarn("credits.deduct.insufficient", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, {
        available: user.currentCycleCreditsAvailable,
        requested: creditsToDeduct,
      });
      throw new Error("Insufficient credits");
    }

    const now = Date.now();
    await ctx.db.patch(userId, {
      currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsToDeduct,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsToDeduct,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + creditsToDeduct,
      updatedAt: now,
    });
    logAudit("credits.deduct", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, {
      creditsDeducted: creditsToDeduct,
      remaining: user.currentCycleCreditsAvailable - creditsToDeduct,
    });

    return {
      success: true,
      remainingCredits: user.currentCycleCreditsAvailable - creditsToDeduct,
      creditsDeducted: creditsToDeduct,
    };
  },
});

/**
 * Internal function to deduct credits AND record transaction in credit ledger
 * This is the preferred method for all new credit charges - provides full transparency
 *
 * @param userId - User to deduct credits from
 * @param creditsToDeduct - Number of credits to deduct
 * @param operation - Operation type (e.g., "ai_rank_tracker_scan", "reddit_comment")
 * @param operationDetails - Optional sub-operation details (e.g., "chatgpt_scan", "buyupvotes_comment")
 * @param description - User-friendly description (e.g., "AI Rank Tracker scan: 5 keywords × 6 engines")
 * @param resourceId - Optional ID of related resource (e.g., scan run ID, order ID)
 * @param resourceType - Optional resource type (e.g., "projectScanRun", "upvoteOrder")
 * @param metadata - Optional JSON string with additional context (keywords, URLs, etc.)
 */
export const deductUserCreditsAndRecord = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToDeduct: v.number(),
    operation: v.string(),
    operationDetails: v.optional(v.string()),
    description: v.string(),
    resourceId: v.optional(v.string()),
    resourceType: v.optional(v.string()),
    metadata: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args
  ): Promise<{ success: boolean; remainingCredits: number; creditsDeducted: number }> => {
    // 1. Deduct credits (this includes validation)
    const result = await ctx.runMutation(internal.users.deductUserCredits, {
      userId: args.userId,
      creditsToDeduct: args.creditsToDeduct,
    });

    // 2. Record transaction in credit ledger for transparency
    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.creditsToDeduct, // Negative for charges
      transactionType: "charge" as const,
      operation: args.operation,
      operationDetails: args.operationDetails,
      description: args.description,
      resourceId: args.resourceId,
      resourceType: args.resourceType,
      metadata: args.metadata,
      balanceAfter: result.remainingCredits,
    });

    return result;
  },
});

// Manage credits for user account (localhost dev only)
export const manageCredits = mutation({
  args: {
    userId: v.id("users"),
    currentCycleCreditsAvailable: v.optional(v.number()),
    currentCycleCreditsConsumed: v.optional(v.number()),
  },
  handler: async (ctx, { userId, currentCycleCreditsAvailable, currentCycleCreditsConsumed }) => {
    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const updates: any = {
      updatedAt: Date.now(),
    };

    if (currentCycleCreditsAvailable !== undefined) {
      updates.currentCycleCreditsAvailable = currentCycleCreditsAvailable;
    }

    if (currentCycleCreditsConsumed !== undefined) {
      updates.currentCycleCreditsConsumed = currentCycleCreditsConsumed;
    }

    await ctx.db.patch(userId, updates);

    logAudit("credits.manage_dev", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, {
      updates,
    });

    return {
      success: true,
      currentCycleCreditsAvailable: currentCycleCreditsAvailable ?? user.currentCycleCreditsAvailable,
      currentCycleCreditsConsumed: currentCycleCreditsConsumed ?? user.currentCycleCreditsConsumed,
    };
  },
});

// Update user subscription - for API endpoint use
export const updateUserSubscription = mutation({
  args: {
    djangoUserId: usersTableFields.djangoUserId,
    currentCycleCreditsAvailable: v.optional(usersTableFields.currentCycleCreditsAvailable),
    currentCycleCreditsConsumed: v.optional(usersTableFields.currentCycleCreditsConsumed),
    subscriptionTier: v.optional(usersTableFields.subscriptionTier),
    subscriptionInterval: v.optional(usersTableFields.subscriptionInterval),
    subscriptionStatus: v.optional(usersTableFields.subscriptionStatus),
    stripeCustomerId: v.optional(usersTableFields.stripeCustomerId),
    lastCreditDripAt: v.optional(usersTableFields.lastCreditDripAt),
  },
  handler: async (ctx, args) => {
    // Find user by Django ID
    const user = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", args.djangoUserId))
      .first();

    if (!user) {
      logError("user.subscription.api_update.not_found", { djangoUserId: args.djangoUserId });
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Build update object with only provided fields
    const updateFields: any = {
      updatedAt: Date.now(),
    };

    if (args.currentCycleCreditsAvailable !== undefined) {
      updateFields.currentCycleCreditsAvailable = args.currentCycleCreditsAvailable;
    }
    if (args.currentCycleCreditsConsumed !== undefined) {
      updateFields.currentCycleCreditsConsumed = args.currentCycleCreditsConsumed;
    }
    if (args.subscriptionTier !== undefined) {
      // Normalize tier to uppercase for consistency (supports both "Starter" and "STARTER")
      updateFields.subscriptionTier = normalizeSubscriptionTier(args.subscriptionTier);
    }
    if (args.subscriptionInterval !== undefined) {
      updateFields.subscriptionInterval = args.subscriptionInterval;
    }
    if (args.subscriptionStatus !== undefined) {
      updateFields.subscriptionStatus = args.subscriptionStatus;
    }
    if (args.stripeCustomerId !== undefined) {
      updateFields.stripeCustomerId = args.stripeCustomerId;
    }
    if (args.lastCreditDripAt !== undefined) {
      updateFields.lastCreditDripAt = args.lastCreditDripAt;
    }

    await ctx.db.patch(user._id, updateFields);
    logAudit("user.subscription.api_update", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, updateFields);

    // Return updated user
    return await ctx.db.get(user._id);
  },
});

// Create or update dev user for Conductor workspaces - idempotent
export const ensureDevUser = mutation({
  args: {},
  handler: async (ctx) => {
    const DEV_DJANGO_ID = "1";
    const DEV_EMAIL = "hassanhamza930@gmail.com";

    // Check if dev user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", DEV_DJANGO_ID))
      .first();

    if (existingUser) {
      // User exists, just ensure they have credits
      await ctx.db.patch(existingUser._id, {
        subscriptionTier: "Enterprise",
        subscriptionInterval: "annual",
        subscriptionStatus: "active",
        currentCycleCreditsAvailable: 200000, // 200k credits
        updatedAt: Date.now(),
      });
      logInfo("dev_user.ensure.updated", { convexUserId: existingUser._id });
      return existingUser._id;
    }

    // Create new dev user with enterprise tier
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      djangoUserId: DEV_DJANGO_ID,
      email: DEV_EMAIL,
      subscriptionTier: "Enterprise",
      subscriptionInterval: "annual",
      subscriptionStatus: "active",
      currentCycleCreditsAvailable: 200000, // 200k credits
      currentCycleCreditsConsumed: 0,
      lifetimeCreditsUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
    logAudit("dev_user.create", { convexUserId: userId }, {
      djangoUserId: DEV_DJANGO_ID,
      email: DEV_EMAIL,
      tier: "Enterprise",
      credits: 200000,
    });

    return userId;
  },
});

// Create or update user with Django ID 89 for live mode emulation - idempotent
export const ensureLiveUser89 = mutation({
  args: {},
  handler: async (ctx) => {
    const LIVE_DJANGO_ID = "89";
    const LIVE_EMAIL = "liveuser89@example.com";

    // Check if user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", LIVE_DJANGO_ID))
      .first();

    if (existingUser) {
      // User exists, just ensure they have credits
      await ctx.db.patch(existingUser._id, {
        subscriptionTier: "Enterprise",
        subscriptionInterval: "annual",
        subscriptionStatus: "active",
        currentCycleCreditsAvailable: 200000, // 200k credits for testing
        updatedAt: Date.now(),
      });
      logInfo("live_user_89.ensure.updated", { convexUserId: existingUser._id });
      return existingUser._id;
    }

    // Create new user with enterprise tier for testing
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      djangoUserId: LIVE_DJANGO_ID,
      email: LIVE_EMAIL,
      subscriptionTier: "Enterprise",
      subscriptionInterval: "annual",
      subscriptionStatus: "active",
      currentCycleCreditsAvailable: 200000, // 200k credits for testing
      currentCycleCreditsConsumed: 0,
      lifetimeCreditsUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
    logAudit("live_user_89.create", { convexUserId: userId }, {
      djangoUserId: LIVE_DJANGO_ID,
      email: LIVE_EMAIL,
      tier: "Enterprise",
      credits: 200000,
    });

    return userId;
  },
});
