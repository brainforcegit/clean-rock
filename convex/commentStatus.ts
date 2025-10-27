import { v } from "convex/values";
import { action, internalMutation, internalQuery, internalAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { logInfo, logError } from "./utils/logger";

// Status mapping helpers
function mapCrowdReplyStatus(crowdReplyStatus: string): "pending" | "published" | "removed" | "failed" | "cancelled" {
  const statusMap: Record<string, "pending" | "published" | "removed" | "failed" | "cancelled"> = {
    // Pending states
    "assigned": "pending",
    "assignment-pending": "pending",
    "submitted": "pending",
    "awaiting-approval": "pending",
    "views-screenshot-pending": "pending",

    // Published
    "published": "published",

    // Removed states
    "user-deleted": "removed",
    "automoderation-removed": "removed",
    "mod-removed": "removed",
    "main-comment-removed-deleted": "removed",

    // Failed states
    "thread-archived-locked": "failed",

    // Cancelled
    "cancelled": "cancelled",
  };

  return statusMap[crowdReplyStatus] || "pending";
}

function mapBuyUpvotesStatus(buyUpvotesStatus: string): "pending" | "published" | "removed" | "failed" | "cancelled" {
  const statusMap: Record<string, "pending" | "published" | "removed" | "failed" | "cancelled"> = {
    "In progress": "pending",
    "Completed": "published",
  };

  return statusMap[buyUpvotesStatus] || "pending";
}

// Check status for a single comment by orderId and service (internal action)
export const checkCommentStatus = internalAction({
  args: {
    orderId: v.string(),
    commentService: v.union(v.literal("buyupvotes"), v.literal("crowdreply")),
  },
  handler: async (ctx, args) => {
    try {
      if (args.commentService === "crowdreply") {
        // Call CrowdReply API
        const apiKey = process.env.CROWDREPLY_API_KEY;
        if (!apiKey) {
          throw new Error("CrowdReply API key not configured");
        }

        const response = await fetch(`https://crowdreply.io/api/tasks/${args.orderId}`, {
          method: "GET",
          headers: {
            "x-api-key": apiKey,
          },
        });

        if (!response.ok) {
          throw new Error(`CrowdReply API error: ${response.status}`);
        }

        const data = await response.json();
        const mappedStatus = mapCrowdReplyStatus(data.status);

        return {
          success: true,
          status: mappedStatus,
          rawStatus: data.status,
          fullResponse: data, // Store full CrowdReply response for rank/score data
        };
      } else {
        // Call BuyUpvotes API
        const apiKey = process.env.BUYUPVOTES_API_KEY;
        if (!apiKey) {
          throw new Error("BuyUpvotes API key not configured");
        }

        const response = await fetch("https://api.buyupvotes.io/comment_order/status/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": apiKey,
          },
          body: JSON.stringify({
            order_number: args.orderId,
          }),
        });

        if (!response.ok) {
          throw new Error(`BuyUpvotes API error: ${response.status}`);
        }

        const data = await response.json();
        const mappedStatus = mapBuyUpvotesStatus(data.status);

        return {
          success: true,
          status: mappedStatus,
          rawStatus: data.status,
        };
      }
    } catch (error) {
      console.error("Error checking comment status:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
});

// Get all pending comments across all tables
export const getPendingComments = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const fifteenMinutesAgo = now - 15 * 60 * 1000;

    // Query redditThreads
    const pendingThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "pending"))
      .filter((q) =>
        q.or(
          q.eq(q.field("lastStatusCheck"), undefined),
          q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
        )
      )
      .collect();

    // Query realtimeRedditPosts
    const pendingPosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "pending"))
      .filter((q) =>
        q.or(
          q.eq(q.field("lastStatusCheck"), undefined),
          q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
        )
      )
      .collect();

    // Query diyRedditThreads
    const pendingDiyThreads = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "pending"))
      .filter((q) =>
        q.or(
          q.eq(q.field("lastStatusCheck"), undefined),
          q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
        )
      )
      .collect();

    // Query historicalRedditPosts
    const pendingHistoricalPosts = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "pending"))
      .filter((q) =>
        q.or(
          q.eq(q.field("lastStatusCheck"), undefined),
          q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
        )
      )
      .collect();

    return [
      ...pendingThreads.map(t => ({ id: t._id, orderId: t.orderId, commentService: t.commentService, table: "redditThreads" as const })),
      ...pendingPosts.map(p => ({ id: p._id, orderId: p.orderId, commentService: p.commentService, table: "realtimeRedditPosts" as const })),
      ...pendingDiyThreads.map(d => ({ id: d._id, orderId: d.orderId, commentService: d.commentService, table: "diyRedditThreads" as const })),
      ...pendingHistoricalPosts.map(h => ({ id: h._id, orderId: h.orderId, commentService: h.commentService, table: "historicalRedditPosts" as const })),
    ].filter(item => item.orderId && item.commentService);
  },
});

// Update comment status in database
export const updateCommentStatus = internalMutation({
  args: {
    table: v.union(v.literal("redditThreads"), v.literal("realtimeRedditPosts"), v.literal("diyRedditThreads"), v.literal("historicalRedditPosts")),
    id: v.string(),
    status: v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled")),
    crowdReplyTaskData: v.optional(v.any()), // Full CrowdReply API response
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const updateData: any = {
      commentStatus: args.status,
      lastStatusCheck: now,
      updatedAt: now,
    };

    // If status changed to published, record the publication time AND mark as replied
    if (args.status === "published") {
      updateData.commentPublishedAt = now;
      updateData.isReplied = true;
      updateData.repliedAt = now;

      // Store full CrowdReply response for rank/score data (only if provided)
      if (args.crowdReplyTaskData) {
        updateData.crowdReplyTaskData = args.crowdReplyTaskData;

        // Extract Reddit comment ID from CrowdReply response (if available)
        if (args.crowdReplyTaskData.comment?.id) {
          updateData.redditCommentId = args.crowdReplyTaskData.comment.id;
        }
      }
    }

    if (args.table === "redditThreads") {
      await ctx.db.patch(args.id as Id<"redditThreads">, updateData);
    } else if (args.table === "realtimeRedditPosts") {
      await ctx.db.patch(args.id as Id<"realtimeRedditPosts">, updateData);
    } else if (args.table === "diyRedditThreads") {
      await ctx.db.patch(args.id as Id<"diyRedditThreads">, updateData);
    } else if (args.table === "historicalRedditPosts") {
      await ctx.db.patch(args.id as Id<"historicalRedditPosts">, updateData);
    }
  },
});

// Background polling job (called by cron every 5 minutes)
export const pollPendingComments = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.comment_status.start");

      // Get all pending comments
      const pendingComments = await ctx.runQuery(internal.commentStatus.getPendingComments);

      logInfo("cron.comment_status.pending_found", undefined, {
        count: pendingComments.length
      });

      if (pendingComments.length === 0) {
        logInfo("cron.comment_status.no_pending");
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      // Check each comment's status
      for (const comment of pendingComments) {
        try {
          const statusResult = await ctx.runAction(internal.commentStatus.checkCommentStatus, {
            orderId: comment.orderId!,
            commentService: comment.commentService as "buyupvotes" | "crowdreply",
          });

          if (statusResult.success && statusResult.status) {
            // Update the status in the database
            await ctx.runMutation(internal.commentStatus.updateCommentStatus, {
              table: comment.table,
              id: comment.id,
              status: statusResult.status,
              crowdReplyTaskData: statusResult.fullResponse, // Store full CrowdReply response
            });

            logInfo("cron.comment_status.updated", undefined, {
              table: comment.table,
              id: comment.id,
              service: comment.commentService,
              rawStatus: statusResult.rawStatus,
              mappedStatus: statusResult.status,
            });
            successCount++;
          } else {
            logError("cron.comment_status.check_failed", undefined, {
              table: comment.table,
              id: comment.id,
              error: statusResult.error,
            });
            errorCount++;
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          logError("cron.comment_status.processing_error", undefined, {
            table: comment.table,
            id: comment.id,
            error: errorMessage,
          });
          errorCount++;
        }
      }

      logInfo("cron.comment_status.complete", undefined, {
        total: pendingComments.length,
        success: successCount,
        errors: errorCount,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.comment_status.fatal", undefined, { error: errorMessage });
    }
  },
});

// Manual status check for a specific comment (user-triggered)
export const manualCheckCommentStatus = action({
  args: {
    table: v.union(v.literal("redditThreads"), v.literal("realtimeRedditPosts"), v.literal("diyRedditThreads"), v.literal("historicalRedditPosts")),
    id: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<{ success: boolean; status?: string; rawStatus?: string; error?: string }> => {
    // Validate user exists
    const user = await ctx.runQuery(internal.commentStatus.validateUser, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get the comment details
    const comment = await ctx.runQuery(internal.commentStatus.getCommentDetails, {
      table: args.table,
      id: args.id,
    });

    if (!comment) {
      throw new Error("Comment not found");
    }

    // Verify ownership
    if (comment.userId !== args.userId) {
      throw new Error("Not authorized to check this comment");
    }

    // Check if it has orderId and service
    if (!comment.orderId || !comment.commentService) {
      throw new Error("Comment does not have tracking information");
    }

    // Check the status
    const statusResult = await ctx.runAction(internal.commentStatus.checkCommentStatus, {
      orderId: comment.orderId,
      commentService: comment.commentService as "buyupvotes" | "crowdreply",
    });

    if (!statusResult.success) {
      throw new Error(statusResult.error || "Failed to check status");
    }

    // Update the status
    await ctx.runMutation(internal.commentStatus.updateCommentStatus, {
      table: args.table,
      id: args.id,
      status: statusResult.status!,
      crowdReplyTaskData: statusResult.fullResponse, // Store full CrowdReply response
    });

    return {
      success: true,
      status: statusResult.status,
      rawStatus: statusResult.rawStatus,
    };
  },
});

// Helper queries
export const validateUser = internalQuery({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const getCommentDetails = internalQuery({
  args: {
    table: v.union(v.literal("redditThreads"), v.literal("realtimeRedditPosts"), v.literal("diyRedditThreads"), v.literal("historicalRedditPosts")),
    id: v.string(),
  },
  handler: async (ctx, args) => {
    if (args.table === "redditThreads") {
      return await ctx.db.get(args.id as Id<"redditThreads">);
    } else if (args.table === "realtimeRedditPosts") {
      return await ctx.db.get(args.id as Id<"realtimeRedditPosts">);
    } else if (args.table === "diyRedditThreads") {
      return await ctx.db.get(args.id as Id<"diyRedditThreads">);
    } else if (args.table === "historicalRedditPosts") {
      return await ctx.db.get(args.id as Id<"historicalRedditPosts">);
    }
    return null;
  },
});
// Temporary function to hydrate a specific thread with CrowdReply data
export const hydrateThreadWithCrowdReplyData = internalMutation({
  args: {
    orderId: v.string(),
    crowdReplyData: v.any(),
  },
  handler: async (ctx, args) => {
    // Find thread by orderId in all three tables (no index, filter manually)
    const threads = await ctx.db.query("redditThreads").collect();
    const thread = threads.find(t => t.orderId === args.orderId);

    if (thread) {
      await ctx.db.patch(thread._id, {
        commentStatus: "published",
        isReplied: true,
        repliedAt: Date.now(),
        commentPublishedAt: Date.now(),
        crowdReplyTaskData: args.crowdReplyData,
        updatedAt: Date.now(),
      });
      return { success: true, table: "redditThreads", id: thread._id };
    }

    const posts = await ctx.db.query("realtimeRedditPosts").collect();
    const post = posts.find(p => p.orderId === args.orderId);

    if (post) {
      await ctx.db.patch(post._id, {
        commentStatus: "published",
        isReplied: true,
        repliedAt: Date.now(),
        commentPublishedAt: Date.now(),
        crowdReplyTaskData: args.crowdReplyData,
        updatedAt: Date.now(),
      });
      return { success: true, table: "realtimeRedditPosts", id: post._id };
    }

    const diyThreads = await ctx.db.query("diyRedditThreads").collect();
    const diyThread = diyThreads.find(d => d.orderId === args.orderId);

    if (diyThread) {
      await ctx.db.patch(diyThread._id, {
        commentStatus: "published",
        isReplied: true,
        repliedAt: Date.now(),
        commentPublishedAt: Date.now(),
        crowdReplyTaskData: args.crowdReplyData,
        updatedAt: Date.now(),
      });
      return { success: true, table: "diyRedditThreads", id: diyThread._id };
    }

    return { success: false, error: "Thread not found with orderId: " + args.orderId };
  },
});

// ==================== COMMENT REPLY STATUS POLLING ====================

// Get pending comment replies that need status checking
export const getPendingCommentReplies = internalQuery({
  handler: async (ctx) => {
    const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000;

    return await ctx.db
      .query("commentReplies")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "pending"))
      .filter((q) =>
        q.or(
          q.eq(q.field("lastStatusCheck"), undefined),
          q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
        )
      )
      .collect();
  },
});

// Poll pending comment replies for status updates
export const pollPendingCommentReplies = internalAction({
  handler: async (ctx) => {
    console.log("[Comment Reply Polling] Starting status check for pending comment replies...");

    try {
      const pendingReplies = await ctx.runQuery(internal.commentStatus.getPendingCommentReplies);

      console.log(`[Comment Reply Polling] Found ${pendingReplies.length} pending comment replies to check`);

      for (const reply of pendingReplies) {
        try {
          if (reply.commentService === "crowdreply") {
            await checkCrowdReplyCommentStatus(ctx, reply);
          } else if (reply.commentService === "buyupvotes") {
            await checkBuyUpvotesCommentStatus(ctx, reply);
          }
        } catch (error) {
          console.error(`[Comment Reply Polling] Error checking status for reply ${reply._id}:`, error);
        }
      }

      console.log("[Comment Reply Polling] Completed status check");
    } catch (error) {
      console.error("[Comment Reply Polling] Fatal error during polling:", error);
    }
  },
});

// Check CrowdReply comment reply status
async function checkCrowdReplyCommentStatus(ctx: any, reply: any) {
  try {
    const apiKey = process.env.CROWDREPLY_API_KEY;
    if (!apiKey) {
      console.error("[CrowdReply Comment Reply] API key not configured");
      return;
    }

    const response = await fetch(`https://crowdreply.io/api/tasks/${reply.orderId}`, {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
      },
    });

    if (!response.ok) {
      console.error(`[CrowdReply Comment Reply] API error for reply ${reply._id}: ${response.status}`);
      return;
    }

    const taskData = await response.json();
    const crowdReplyStatus = taskData.status;
    const mappedStatus = mapCrowdReplyStatus(crowdReplyStatus);

    if (mappedStatus !== reply.commentStatus) {
      await ctx.runMutation(internal.commentStatus.updateCommentReplyStatus, {
        commentReplyId: reply._id,
        commentStatus: mappedStatus,
        crowdReplyData: taskData,
      });

      console.log(`[CrowdReply Comment Reply] Updated reply ${reply._id}: ${reply.commentStatus} → ${mappedStatus}`);
    } else {
      await ctx.runMutation(internal.commentStatus.updateCommentReplyLastCheck, {
        commentReplyId: reply._id,
      });
    }
  } catch (error) {
    console.error(`[CrowdReply Comment Reply] Error checking reply ${reply._id}:`, error);
  }
}

// Check BuyUpvotes comment reply status
async function checkBuyUpvotesCommentStatus(ctx: any, reply: any) {
  try {
    const apiKey = process.env.BUYUPVOTES_API_KEY;
    if (!apiKey) {
      console.error("[BuyUpvotes Comment Reply] API key not configured");
      return;
    }

    const response = await fetch("https://api.buyupvotes.io/comment_order/status/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify({
        order_number: reply.orderId,
      }),
    });

    if (!response.ok) {
      console.error(`[BuyUpvotes Comment Reply] API error for reply ${reply._id}: ${response.status}`);
      return;
    }

    const orderData = await response.json();
    const buyUpvotesStatus = orderData.status;
    const mappedStatus = mapBuyUpvotesStatus(buyUpvotesStatus);

    if (mappedStatus !== reply.commentStatus) {
      await ctx.runMutation(internal.commentStatus.updateCommentReplyStatus, {
        commentReplyId: reply._id,
        commentStatus: mappedStatus,
        crowdReplyData: undefined,
      });

      console.log(`[BuyUpvotes Comment Reply] Updated reply ${reply._id}: ${reply.commentStatus} → ${mappedStatus}`);
    } else {
      await ctx.runMutation(internal.commentStatus.updateCommentReplyLastCheck, {
        commentReplyId: reply._id,
      });
    }
  } catch (error) {
    console.error(`[BuyUpvotes Comment Reply] Error checking reply ${reply._id}:`, error);
  }
}

// Update comment reply status
export const updateCommentReplyStatus = internalMutation({
  args: {
    commentReplyId: v.id("commentReplies"),
    commentStatus: v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled")),
    crowdReplyData: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const reply = await ctx.db.get(args.commentReplyId);
    if (!reply) {
      console.error(`[Comment Reply Status] Reply ${args.commentReplyId} not found`);
      return { success: false };
    }

    const updateData: any = {
      commentStatus: args.commentStatus,
      commentPublishedAt: args.commentStatus === "published" ? Date.now() : reply.commentPublishedAt,
      lastStatusCheck: Date.now(),
      crowdReplyTaskData: args.crowdReplyData,
      updatedAt: Date.now(),
    };

    // Extract Reddit comment ID from CrowdReply response (if available)
    if (args.crowdReplyData?.comment?.id) {
      updateData.redditCommentId = args.crowdReplyData.comment.id;
    }

    await ctx.db.patch(args.commentReplyId, updateData);

    return { success: true };
  },
});

// Update comment reply last check time
export const updateCommentReplyLastCheck = internalMutation({
  args: {
    commentReplyId: v.id("commentReplies"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.commentReplyId, {
      lastStatusCheck: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Manual check comment reply status
export const manualCheckCommentReplyStatus = action({
  args: {
    commentReplyId: v.id("commentReplies"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const reply = await ctx.runQuery(internal.commentStatus.getCommentReplyById, {
      commentReplyId: args.commentReplyId,
      userId: args.userId,
    });

    if (!reply) {
      throw new Error("Comment reply not found or not authorized");
    }

    if (!reply.orderId || !reply.commentService) {
      throw new Error("Comment reply has not been submitted yet");
    }

    if (reply.commentService === "crowdreply") {
      await checkCrowdReplyCommentStatus(ctx, reply);
    } else if (reply.commentService === "buyupvotes") {
      await checkBuyUpvotesCommentStatus(ctx, reply);
    }

    return { success: true, message: "Status check initiated" };
  },
});

// Get comment reply by ID with user validation
export const getCommentReplyById = internalQuery({
  args: {
    commentReplyId: v.id("commentReplies"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const reply = await ctx.db.get(args.commentReplyId);
    if (!reply || reply.userId !== args.userId) {
      return null;
    }
    return reply;
  },
});
