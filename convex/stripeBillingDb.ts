/**
 * Stripe Billing Database Functions
 *
 * Helper mutations and queries for managing Stripe events and credit ledger.
 * Provides idempotency checking and comprehensive audit trail for billing operations.
 */

import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Find Stripe event by event ID (for idempotency)
 */
export const findStripeEventById = query({
  args: {
    eventId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("stripeEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .first();
  },
});

/**
 * Insert new Stripe event record
 */
export const insertStripeEvent = mutation({
  args: {
    eventId: v.string(),
    type: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("processed"),
      v.literal("failed")
    ),
    raw: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("stripeEvents", {
      eventId: args.eventId,
      type: args.type,
      status: args.status,
      raw: args.raw,
      receivedAt: now,
    });
  },
});

/**
 * Mark Stripe event as processed
 */
export const markStripeEventProcessed = mutation({
  args: {
    id: v.id("stripeEvents"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "processed",
      processedAt: Date.now(),
    });
  },
});

/**
 * Mark Stripe event as failed
 */
export const markStripeEventError = mutation({
  args: {
    id: v.id("stripeEvents"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "failed",
      error: args.error,
      processedAt: Date.now(),
    });
  },
});

/**
 * Insert credit ledger entry for Stripe billing events
 * Uses existing creditLedger table with subscription-specific metadata
 */
export const insertStripeBillingLedger = mutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    transactionType: v.union(
      v.literal("purchase"),
      v.literal("subscription_renewal"),
      v.literal("subscription_yearly_drip"),
      v.literal("adjustment")
    ),
    operation: v.string(),
    description: v.string(),
    balanceAfter: v.number(),
    metadata: v.optional(v.string()), // JSON with stripeEventId, subscriptionId, etc.
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("creditLedger", {
      userId: args.userId,
      amount: args.amount,
      transactionType: args.transactionType,
      operation: args.operation,
      operationDetails: "stripe_webhook",
      description: args.description,
      balanceAfter: args.balanceAfter,
      metadata: args.metadata,
      createdAt: Date.now(),
    });
  },
});

/**
 * Get recent ledger entries for a user
 */
export const listLedgerForUser = query({
  args: {
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("creditLedger")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(args.limit ?? 20);
  },
});

/**
 * Get unprocessed Stripe events (for debugging/monitoring)
 */
export const listUnprocessedEvents = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("stripeEvents")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .order("desc")
      .take(args.limit ?? 10);
  },
});

/**
 * Get failed Stripe events (for debugging)
 */
export const listFailedEvents = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("stripeEvents")
      .withIndex("by_status", (q) => q.eq("status", "failed"))
      .order("desc")
      .take(args.limit ?? 10);
  },
});
