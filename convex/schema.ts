import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Reusable field definitions for consistent schema structure
export const commonFields = {
  status: v.union(
    v.literal("pending"),
    v.literal("running"),
    v.literal("completed"),
    v.literal("failed"),
  ), // Operation state: pending/running/completed/failed
};

// User account management - stores user profiles and billing information
export const usersTableFields = {
  djangoUserId: v.string(), // Reference to Django backend user ID for auth
  email: v.string(), // User email cached from Django for quick access
  currentCycleCreditsAvailable: v.number(), // Remaining credits for current billing period
  currentCycleCreditsConsumed: v.number(), // Credits used this billing period
  lifetimeCreditsUsed: v.optional(v.number()), // Total credits used across all time
  subscriptionTier: v.optional(v.string()), // User's plan: any string from Django BE
  subscriptionInterval: v.optional(
    v.union(v.literal("monthly"), v.literal("annual")),
  ), // User's billing interval: monthly/annual
  subscriptionStatus: v.optional(
    v.union(v.literal("active"), v.literal("cancelled"), v.literal("expired")),
  ), // Subscription state
  stripeCustomerId: v.optional(v.string()), // Stripe customer ID for payment processing
  lastCreditDripAt: v.optional(v.number()), // Last time monthly credits were dripped for annual subscriptions
  createdAt: v.number(), // Account creation timestamp
  updatedAt: v.number(), // Last modification timestamp
};

// Credit Ledger — Comprehensive credit transaction tracking for user transparency and debugging
export const creditLedgerTableFields = {
  userId: v.id("users"), // User who performed the transaction
  // Transaction details
  amount: v.number(), // Credits amount (negative for charges, positive for additions/refunds)
  transactionType: v.union(
    v.literal("charge"), // Credit deduction for a service
    v.literal("refund"), // Credit refund for failed/cancelled operations
    v.literal("purchase"), // Credit purchase/top-up
    v.literal("subscription_renewal"), // Credits added via subscription renewal
    v.literal("subscription_yearly_drip"), // Monthly credit drip for annual subscriptions
    v.literal("bonus"), // Bonus credits (promotions, etc.)
    v.literal("adjustment"), // Manual adjustment by admin
  ), // Type of transaction
  // Operation context
  operation: v.string(), // High-level operation (e.g., "feature_name", "api_call")
  operationDetails: v.optional(v.string()), // Sub-operation details
  description: v.string(), // User-friendly description
  // Resource linkage (for detailed tracking)
  resourceId: v.optional(v.string()), // ID of related resource (flexible string to support various ID types)
  resourceType: v.optional(v.string()), // Type of resource (e.g., "note", "task", "export")
  // Additional context
  metadata: v.optional(v.string()), // JSON string with additional context
  // Balance tracking
  balanceAfter: v.number(), // User's credit balance after this transaction (for reconciliation)
  // Timestamps
  createdAt: v.number(), // When transaction occurred
};

// Stripe Events — Webhook event tracking for idempotency and debugging
export const stripeEventsTableFields = {
  eventId: v.string(), // Stripe event ID (unique identifier from Stripe)
  type: v.string(), // Event type (e.g., "checkout.session.completed", "customer.subscription.created")
  status: v.union(
    v.literal("pending"), // Event received but not yet processed
    v.literal("processed"), // Event successfully processed
    v.literal("failed"), // Event processing failed
  ), // Processing status
  receivedAt: v.number(), // When webhook was received
  processedAt: v.optional(v.number()), // When processing completed
  error: v.optional(v.string()), // Error message if processing failed
  raw: v.optional(v.string()), // Full Stripe event data as JSON string for debugging
};

export default defineSchema({
  users: defineTable(usersTableFields)
    .index("by_email", ["email"])
    .index("by_django_user_id", ["djangoUserId"]),

  creditLedger: defineTable(creditLedgerTableFields)
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]) // For chronological user transaction history
    .index("by_operation", ["operation"]) // For filtering by operation type
    .index("by_transaction_type", ["transactionType"]) // For filtering by transaction type
    .index("by_resource", ["resourceType", "resourceId"]) // For finding transactions related to specific resources
    .index("by_user_operation", ["userId", "operation"]) // For user-specific operation queries
    .index("by_created", ["createdAt"]), // For global chronological queries

  stripeEvents: defineTable(stripeEventsTableFields)
    .index("by_event_id", ["eventId"]) // For idempotency checks (unique Stripe event ID)
    .index("by_type", ["type"]) // For filtering by event type
    .index("by_status", ["status"]) // For finding pending/failed events
    .index("by_received_at", ["receivedAt"]) // For chronological event tracking
    .index("by_type_status", ["type", "status"]), // For finding specific event types by status
});
