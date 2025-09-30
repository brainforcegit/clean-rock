import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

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

      // Only migrate if has orderId (meaning it was submitted to a service)
      if (!thread.orderId) {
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

      // If no autopilotStatus, check isReplied (manual submissions)
      if (!commentStatus && thread.isReplied) {
        // If manually marked as replied and has orderId, assume published
        commentStatus = "published";
      }

      // If we determined a status, update the thread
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

      // Only migrate if has orderId (meaning it was submitted to a service)
      if (!post.orderId) {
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

      // If no autopilotStatus, check isReplied (manual submissions)
      if (!commentStatus && post.isReplied) {
        // If manually marked as replied and has orderId, assume published
        commentStatus = "published";
      }

      // If we determined a status, update the post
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

      // Only migrate if has orderId (meaning it was submitted to a service)
      if (!thread.orderId) {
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

      // If no autopilotStatus, check isReplied (manual submissions)
      if (!commentStatus && thread.isReplied) {
        // If manually marked as replied and has orderId, assume published
        commentStatus = "published";
      }

      // If we determined a status, update the thread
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