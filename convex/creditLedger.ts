import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { creditLedgerTableFields } from "./schema";
import { Doc, Id } from "./_generated/dataModel";

/**
 * Internal mutation to record a credit transaction in the ledger
 * Called by credit deduction/addition functions to maintain transaction history
 */
export const recordCreditTransactionInternal = internalMutation({
  args: {
    userId: v.id("users"),
    amount: v.number(), // Negative for charges, positive for additions
    transactionType: creditLedgerTableFields.transactionType,
    operation: v.string(),
    operationDetails: v.optional(v.string()),
    description: v.string(),
    resourceId: v.optional(v.string()),
    resourceType: v.optional(v.string()),
    metadata: v.optional(v.string()),
    balanceAfter: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("creditLedger", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

/**
 * Helper function to generate user-friendly descriptions for credit transactions
 * @param operation - The operation type (e.g., "ai_rank_tracker_scan")
 * @param details - Optional details about the operation
 * @returns User-friendly description string
 */
export function generateCreditDescription(
  operation: string,
  details?: {
    keywordCount?: number;
    engineCount?: number;
    quantity?: number;
    serviceName?: string;
    threadUrl?: string;
    subreddit?: string;
    postTitle?: string;
    commentText?: string;
    monitorName?: string;
    scanName?: string;
  }
): string {
  switch (operation) {
    case "ai_rank_tracker_scan":
      return `AI Rank Tracker scan: ${details?.keywordCount || 0} keywords × ${details?.engineCount || 0} engines`;

    case "keyword_research":
      return `Keyword Research: ${details?.keywordCount || 0} keywords analyzed`;

    case "reddit_realtime_monitor":
      return `Reddit Realtime Monitor: "${details?.monitorName || "Monitor"}" found new post`;

    case "reddit_comment":
      if (details?.serviceName === "buyupvotes") {
        return `Reddit comment via BuyUpvotes${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;
      } else if (details?.serviceName === "crowdreply") {
        return `Reddit comment via CrowdReply${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;
      }
      return `Reddit comment${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;

    case "reddit_reply":
      if (details?.serviceName === "buyupvotes") {
        return `Reddit reply via BuyUpvotes${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;
      } else if (details?.serviceName === "crowdreply") {
        return `Reddit reply via CrowdReply${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;
      }
      return `Reddit reply${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;

    case "reddit_post":
      return `Reddit post via CrowdReply${details?.subreddit ? ` in r/${details.subreddit}` : ""}${details?.postTitle ? `: "${details.postTitle}"` : ""}`;

    case "upvote_order":
      return `${details?.quantity || 0} upvotes via BuyUpvotes${details?.subreddit ? ` in r/${details.subreddit}` : ""}`;

    case "historical_reddit_search":
      return `Historical Reddit Search: "${details?.scanName || "Search"}"`;

    case "reddit_automation_setup":
      return `Reddit Automation project setup`;

    case "subscription_renewal":
      return `Subscription renewal: Credits added`;

    case "purchase":
      return `Credit purchase: ${Math.abs(details?.quantity || 0)} credits added`;

    case "refund":
      return `Refund: ${details?.serviceName || "Service"} operation`;

    case "bonus":
      return `Bonus credits awarded`;

    case "adjustment":
      return `Manual credit adjustment by admin`;

    default:
      return `${operation.replace(/_/g, " ")}`;
  }
}

/**
 * Query to fetch user's credit history with filters and pagination
 */
export const getCreditHistory = query({
  args: {
    userId: v.id("users"),
    // Filters
    transactionType: v.optional(creditLedgerTableFields.transactionType),
    operation: v.optional(v.string()),
    // Pagination
    limit: v.optional(v.number()), // Default: 50
    cursor: v.optional(v.number()), // createdAt timestamp for pagination
  },
  handler: async (ctx, args) => {
    const { userId, transactionType, operation, limit = 50, cursor } = args;

    // Build query
    let query = ctx.db
      .query("creditLedger")
      .withIndex("by_user_created", (q) => q.eq("userId", userId));

    // Apply cursor for pagination (older than cursor)
    if (cursor) {
      query = query.filter((q) => q.lt(q.field("createdAt"), cursor));
    }

    // Fetch transactions
    let transactions = await query
      .order("desc") // Most recent first
      .take(limit + 1); // Fetch one extra to check if there's more

    // Apply filters in memory (Convex doesn't support complex index queries)
    if (transactionType) {
      transactions = transactions.filter((t) => t.transactionType === transactionType);
    }
    if (operation) {
      transactions = transactions.filter((t) => t.operation === operation);
    }

    // Check if there are more results
    const hasMore = transactions.length > limit;
    const results = hasMore ? transactions.slice(0, limit) : transactions;

    // Get next cursor (oldest transaction's createdAt)
    const nextCursor = results.length > 0 ? results[results.length - 1].createdAt : undefined;

    return {
      transactions: results,
      hasMore,
      nextCursor,
    };
  },
});

/**
 * Query to get summary statistics for user's credit usage
 */
export const getCreditSummary = query({
  args: {
    userId: v.id("users"),
    // Time range filters
    startDate: v.optional(v.number()), // Start timestamp
    endDate: v.optional(v.number()), // End timestamp
  },
  handler: async (ctx, args) => {
    const { userId, startDate, endDate } = args;

    // Fetch all transactions for user
    let query = ctx.db
      .query("creditLedger")
      .withIndex("by_user_created", (q) => q.eq("userId", userId));

    const allTransactions = await query.collect();

    // Apply time filters
    let filteredTransactions = allTransactions;
    if (startDate) {
      filteredTransactions = filteredTransactions.filter((t) => t.createdAt >= startDate);
    }
    if (endDate) {
      filteredTransactions = filteredTransactions.filter((t) => t.createdAt <= endDate);
    }

    // Calculate summary statistics
    const totalCharges = filteredTransactions
      .filter((t) => t.transactionType === "charge")
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    const totalRefunds = filteredTransactions
      .filter((t) => t.transactionType === "refund")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalPurchases = filteredTransactions
      .filter((t) => t.transactionType === "purchase" || t.transactionType === "subscription_renewal")
      .reduce((sum, t) => sum + t.amount, 0);

    // Group by operation
    const byOperation: Record<string, { count: number; total: number }> = {};
    filteredTransactions
      .filter((t) => t.transactionType === "charge")
      .forEach((t) => {
        const op = t.operation;
        if (!byOperation[op]) {
          byOperation[op] = { count: 0, total: 0 };
        }
        byOperation[op].count++;
        byOperation[op].total += Math.abs(t.amount);
      });

    // Sort operations by total credits
    const topOperations = Object.entries(byOperation)
      .map(([operation, stats]) => ({ operation, ...stats }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10); // Top 10

    return {
      totalCharges,
      totalRefunds,
      totalPurchases,
      netUsage: totalCharges - totalRefunds,
      topOperations,
      transactionCount: filteredTransactions.length,
    };
  },
});

/**
 * Query to get available operation types for filtering
 */
export const getOperationTypes = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const transactions = await ctx.db
      .query("creditLedger")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Get unique operations
    const operations = new Set(transactions.map((t) => t.operation));
    return Array.from(operations).sort();
  },
});
