import { internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { logInfo, logWarn } from "./utils/logger";

/**
 * One-time migration to backfill commentStatus from legacy autopilotStatus and isReplied fields
 *
 * This migration handles:
 * 1. Threads/posts with autopilotStatus set (autopilot submissions)
 * 2. Threads/posts with isReplied=true but no autopilotStatus (manual submissions)
 * 3. Sets appropriate commentStatus based on legacy data
 */

// Backfill redditThreads (SERP threads)
export const backfillRedditThreadsCommentStatus = internalMutation({
  args: {},
  handler: async (ctx) => {
    const threads = await ctx.db.query("redditThreads").collect();
    let migratedCount = 0;
    let skippedCount = 0;

    for (const thread of threads) {
      // Skip if already has commentStatus
      if (thread.commentStatus) {
        skippedCount++;
        continue;
      }

      // Determine commentStatus based on legacy fields
      let commentStatus: "pending" | "published" | "failed" | "cancelled" | undefined;

      // Check autopilotStatus first (autopilot submissions)
      const autopilotStatus = (thread as any).autopilotStatus;
      if (autopilotStatus === "sent") {
        commentStatus = "pending";
      } else if (autopilotStatus === "published") {
        commentStatus = "published";
      } else if (autopilotStatus === "error") {
        commentStatus = "failed";
      }

      // If no autopilotStatus, check isReplied (manual submissions before status tracking)
      if (!commentStatus && thread.isReplied) {
        commentStatus = "published";
      }

      // Skip if no status to set (not replied, no autopilot status)
      if (!commentStatus) {
        skippedCount++;
        continue;
      }

      // Update the thread with the determined status
      if (commentStatus) {
        await ctx.db.patch(thread._id, {
          commentStatus,
          // Set timestamps if available
          commentSubmittedAt: thread.repliedAt || thread.updatedAt || thread.createdAt,
          commentPublishedAt: commentStatus === "published" ? (thread.repliedAt || thread.updatedAt) : undefined,
        });
        migratedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log(`Migration complete for redditThreads: ${migratedCount} migrated, ${skippedCount} skipped`);
    return { migratedCount, skippedCount, tableName: "redditThreads" };
  },
});

// Backfill realtimeRedditPosts
export const backfillRealtimePostsCommentStatus = internalMutation({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db.query("realtimeRedditPosts").collect();
    let migratedCount = 0;
    let skippedCount = 0;

    for (const post of posts) {
      // Skip if already has commentStatus
      if (post.commentStatus) {
        skippedCount++;
        continue;
      }

      // Determine commentStatus based on legacy fields
      let commentStatus: "pending" | "published" | "failed" | "cancelled" | undefined;

      // Check autopilotStatus first (autopilot submissions)
      const autopilotStatus = (post as any).autopilotStatus;
      if (autopilotStatus === "sent") {
        commentStatus = "pending";
      } else if (autopilotStatus === "published") {
        commentStatus = "published";
      } else if (autopilotStatus === "error") {
        commentStatus = "failed";
      }

      // If no autopilotStatus, check isReplied (manual submissions before status tracking)
      if (!commentStatus && post.isReplied) {
        commentStatus = "published";
      }

      // Skip if no status to set (not replied, no autopilot status)
      if (!commentStatus) {
        skippedCount++;
        continue;
      }

      // Update the post with the determined status
      if (commentStatus) {
        await ctx.db.patch(post._id, {
          commentStatus,
          // Set timestamps if available
          commentSubmittedAt: post.repliedAt || post.updatedAt || post.discoveredAt,
          commentPublishedAt: commentStatus === "published" ? (post.repliedAt || post.updatedAt) : undefined,
        });
        migratedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log(`Migration complete for realtimeRedditPosts: ${migratedCount} migrated, ${skippedCount} skipped`);
    return { migratedCount, skippedCount, tableName: "realtimeRedditPosts" };
  },
});

// Backfill diyRedditThreads
export const backfillDiyThreadsCommentStatus = internalMutation({
  args: {},
  handler: async (ctx) => {
    const threads = await ctx.db.query("diyRedditThreads").collect();
    let migratedCount = 0;
    let skippedCount = 0;

    for (const thread of threads) {
      // Skip if already has commentStatus
      if (thread.commentStatus) {
        skippedCount++;
        continue;
      }

      // Determine commentStatus based on legacy fields
      let commentStatus: "pending" | "published" | "failed" | "cancelled" | undefined;

      // Check autopilotStatus first (autopilot submissions)
      const autopilotStatus = (thread as any).autopilotStatus;
      if (autopilotStatus === "sent") {
        commentStatus = "pending";
      } else if (autopilotStatus === "published") {
        commentStatus = "published";
      } else if (autopilotStatus === "error") {
        commentStatus = "failed";
      }

      // If no autopilotStatus, check isReplied (manual submissions before status tracking)
      if (!commentStatus && thread.isReplied) {
        commentStatus = "published";
      }

      // Skip if no status to set (not replied, no autopilot status)
      if (!commentStatus) {
        skippedCount++;
        continue;
      }

      // Update the thread with the determined status
      if (commentStatus) {
        await ctx.db.patch(thread._id, {
          commentStatus,
          // Set timestamps if available
          commentSubmittedAt: thread.repliedAt || thread.updatedAt || thread.createdAt,
          commentPublishedAt: commentStatus === "published" ? (thread.repliedAt || thread.updatedAt) : undefined,
        });
        migratedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log(`Migration complete for diyRedditThreads: ${migratedCount} migrated, ${skippedCount} skipped`);
    return { migratedCount, skippedCount, tableName: "diyRedditThreads" };
  },
});

// Run all migrations at once
export const backfillAllCommentStatus = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ success: boolean; results: any[]; totalMigrated: number; totalSkipped: number }> => {
    const results: any[] = [];

    // Migrate redditThreads
    const threadsResult: any = await ctx.runMutation(
      internal.migrations.backfillRedditThreadsCommentStatus,
      {}
    );
    results.push(threadsResult);

    // Migrate realtimeRedditPosts
    const postsResult: any = await ctx.runMutation(
      internal.migrations.backfillRealtimePostsCommentStatus,
      {}
    );
    results.push(postsResult);

    // Migrate diyRedditThreads
    const diyResult: any = await ctx.runMutation(
      internal.migrations.backfillDiyThreadsCommentStatus,
      {}
    );
    results.push(diyResult);

    return {
      success: true,
      results,
      totalMigrated: results.reduce((sum, r) => sum + r.migratedCount, 0),
      totalSkipped: results.reduce((sum, r) => sum + r.skippedCount, 0),
    };
  },
});

// Reset incorrectly removed comments back to published
// This fixes comments that were marked as removed before the fallback logic was added
export const resetIncorrectlyRemovedComments = internalMutation({
  args: {},
  handler: async (ctx) => {
    let resetCount = 0;

    // Reset redditThreads - any comment with "removed" status but has commentPublishedAt
    const removedThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .collect();

    for (const thread of removedThreads) {
      if (thread.commentPublishedAt) {
        await ctx.db.patch(thread._id, {
          commentStatus: "published",
          lastStatusCheck: undefined, // Force re-check
        });
        resetCount++;
      }
    }

    // Reset realtimeRedditPosts
    const removedPosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .collect();

    for (const post of removedPosts) {
      if (post.commentPublishedAt) {
        await ctx.db.patch(post._id, {
          commentStatus: "published",
          lastStatusCheck: undefined,
        });
        resetCount++;
      }
    }

    // Reset diyRedditThreads
    const removedDiy = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .collect();

    for (const diy of removedDiy) {
      if (diy.commentPublishedAt) {
        await ctx.db.patch(diy._id, {
          commentStatus: "published",
          lastStatusCheck: undefined,
        });
        resetCount++;
      }
    }

    // Reset commentReplies
    const removedReplies = await ctx.db
      .query("commentReplies")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .collect();

    for (const reply of removedReplies) {
      if (reply.commentPublishedAt) {
        await ctx.db.patch(reply._id, {
          commentStatus: "published",
          lastStatusCheck: undefined,
        });
        resetCount++;
      }
    }

    console.log(`[Migration] Reset ${resetCount} incorrectly removed comments back to published`);
    return { resetCount };
  },
});

/**
 * Clear lastCreditDripAt for all annual subscribers (one-time migration)
 *
 * Why: We previously set lastCreditDripAt to calculated dates without actually
 * crediting users, creating broken state. This resets everyone so the new
 * Stripe-driven logic can properly backfill missed drips.
 */
export const clearLastCreditDripForAnnualSubscribers = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Find all active annual subscribers
    const users = await ctx.db
      .query("users")
      .filter((q) =>
        q.and(
          q.eq(q.field("subscriptionInterval"), "annual"),
          q.eq(q.field("subscriptionStatus"), "active")
        )
      )
      .collect();

    logInfo("migration.clear_drip.start", undefined, { totalUsers: users.length });

    let cleared = 0;
    let skipped = 0;

    for (const user of users) {
      if (user.lastCreditDripAt) {
        await ctx.db.patch(user._id, {
          lastCreditDripAt: undefined,
          updatedAt: Date.now(),
        });
        cleared++;
      } else {
        skipped++;
      }
    }

    logInfo("migration.clear_drip.complete", undefined, {
      totalUsers: users.length,
      cleared,
      skipped,
    });

    return {
      success: true,
      totalUsers: users.length,
      cleared,
      skipped,
      message: `Cleared lastCreditDripAt for ${cleared} users, ${skipped} already null`,
    };
  },
});

/**
 * Get count of annual subscribers with/without lastCreditDripAt
 */
export const getAnnualSubscriberStats = internalQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db
      .query("users")
      .filter((q) =>
        q.and(
          q.eq(q.field("subscriptionInterval"), "annual"),
          q.eq(q.field("subscriptionStatus"), "active")
        )
      )
      .collect();

    const withDripDate = users.filter(u => u.lastCreditDripAt).length;
    const withoutDripDate = users.filter(u => !u.lastCreditDripAt).length;
    const withStripeCustomerId = users.filter(u => u.stripeCustomerId).length;
    const withoutStripeCustomerId = users.filter(u => !u.stripeCustomerId).length;

    return {
      total: users.length,
      withDripDate,
      withoutDripDate,
      withStripeCustomerId,
      withoutStripeCustomerId,
    };
  },
});