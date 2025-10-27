import { v } from "convex/values";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { logError, logInfo } from "./utils/logger";
import { Doc, Id } from "./_generated/dataModel";

type NormalizedStatus =
  | "pending"
  | "published"
  | "removed"
  | "failed"
  | "cancelled"
  | "views_pending";

const terminalStatuses: NormalizedStatus[] = [
  "published",
  "removed",
  "failed",
  "cancelled",
];

type CheckCrowdReplyStatusSuccess = {
  success: true;
  status: NormalizedStatus;
  rawStatus?: string;
  publishedUrl?: string;
  publishedAt?: number;
  fullResponse?: unknown;
};

type CheckCrowdReplyStatusFailure = {
  success: false;
  error: string;
};

type CheckCrowdReplyStatusResult =
  | CheckCrowdReplyStatusSuccess
  | CheckCrowdReplyStatusFailure;

const mapCrowdReplyPostStatus = (status: string | undefined): NormalizedStatus => {
  const normalized = status?.toLowerCase() ?? "pending";

  const statusMap: Record<string, NormalizedStatus> = {
    assigned: "pending",
    "assignment-pending": "pending",
    submitted: "pending",
    "awaiting-approval": "pending",
    pending: "pending",
    published: "published",
    "views-screenshot-pending": "views_pending",
    "mod-removed": "removed",
    "automoderation-removed": "removed",
    "user-deleted": "removed",
    "main-comment-removed-deleted": "removed",
    cancelled: "cancelled",
    "thread-archived-locked": "failed",
  };

  return statusMap[normalized] ?? "pending";
};

export const checkCrowdReplyPostStatus = internalAction({
  args: {
    taskId: v.string(),
  },
  handler: async (ctx, args): Promise<CheckCrowdReplyStatusResult> => {
    try {
      const apiKey = process.env.CROWDREPLY_API_KEY;
      if (!apiKey) {
        throw new Error("CrowdReply API key not configured");
      }

      const response = await fetch(`https://crowdreply.io/api/tasks/${args.taskId}`, {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`CrowdReply API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      const status = mapCrowdReplyPostStatus(data.status);

      let publishedUrl: string | undefined;
      const submission = Array.isArray(data.taskSubmission) ? data.taskSubmission[0] : undefined;
      if (submission?.submissionUrl) {
        publishedUrl = submission.submissionUrl;
      } else if (data.latestPostDetails?.permalink) {
        const permalink: string = data.latestPostDetails.permalink;
        publishedUrl = permalink.startsWith("http")
          ? permalink
          : `https://www.reddit.com${permalink}`;
      }

      const publishedAt =
        typeof data.publishedAt === "string" ? Date.parse(data.publishedAt) : undefined;

      const success: CheckCrowdReplyStatusSuccess = {
        success: true,
        status,
        rawStatus: data.status as string | undefined,
        publishedUrl,
        publishedAt: Number.isFinite(publishedAt) ? publishedAt : undefined,
        fullResponse: data,
      };
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("crowd_reply.post_status.check_failed", undefined, {
        taskId: args.taskId,
        error: errorMessage,
      });

      const failure: CheckCrowdReplyStatusFailure = {
        success: false,
        error: errorMessage,
      };
      return failure;
    }
  },
});

export const getPendingCrowdReplyPostTasks = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const fiveMinutesAgo = now - 5 * 60 * 1000;
    const pollStatuses: NormalizedStatus[] = ["pending", "views_pending"];
    const tasks: Array<{
      id: Id<"crowdReplyPostTasks">;
      orderId: string;
      projectId: Id<"redditAutomationProjects">;
    }> = [];

    for (const status of pollStatuses) {
      const results = await ctx.db
        .query("crowdReplyPostTasks")
        .withIndex("by_status", (q) => q.eq("status", status))
        .filter((q) =>
          q.or(
            q.eq(q.field("lastStatusCheck"), undefined),
            q.lt(q.field("lastStatusCheck"), fiveMinutesAgo),
          ),
        )
        .collect();

      for (const task of results) {
        if (!task.orderId) continue;
        tasks.push({
          id: task._id,
          orderId: task.orderId,
          projectId: task.projectId,
        });
      }
    }

    return tasks;
  },
});

export const updateCrowdReplyPostTaskStatus = internalMutation({
  args: {
    taskId: v.id("crowdReplyPostTasks"),
    status: v.union(
      v.literal("pending"),
      v.literal("published"),
      v.literal("removed"),
      v.literal("failed"),
      v.literal("cancelled"),
      v.literal("views_pending"),
    ),
    rawStatus: v.optional(v.string()),
    publishedUrl: v.optional(v.string()),
    publishedAt: v.optional(v.number()),
    crowdReplyTaskData: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const update: Record<string, unknown> = {
      status: args.status,
      statusRaw: args.rawStatus,
      lastStatusCheck: Date.now(),
      updatedAt: Date.now(),
    };

    if (args.publishedUrl) {
      update.publishedUrl = args.publishedUrl;
    }

    if (args.publishedAt) {
      update.publishedAt = args.publishedAt;
    }

    if (args.crowdReplyTaskData) {
      update.crowdReplyTaskData = args.crowdReplyTaskData;
    }

    await ctx.db.patch(args.taskId, update);
  },
});

export const pollPendingCrowdReplyPostTasks = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.crowd_reply_post_status.start");
      const tasks = await ctx.runQuery(
        internal.crowdReplyPostStatus.getPendingCrowdReplyPostTasks,
        {},
      );

      logInfo("cron.crowd_reply_post_status.pending_found", undefined, {
        count: tasks.length,
      });

      if (tasks.length === 0) {
        logInfo("cron.crowd_reply_post_status.no_pending");
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      for (const task of tasks) {
        try {
          const statusResult = await ctx.runAction(
            internal.crowdReplyPostStatus.checkCrowdReplyPostStatus,
            { taskId: task.orderId },
          );

          if (!statusResult.success || !statusResult.status) {
            errorCount++;
            continue;
          }

          await ctx.runMutation(
            internal.crowdReplyPostStatus.updateCrowdReplyPostTaskStatus,
            {
              taskId: task.id,
              status: statusResult.status,
              rawStatus: statusResult.rawStatus,
              publishedUrl: statusResult.publishedUrl,
              publishedAt: statusResult.publishedAt,
              crowdReplyTaskData: statusResult.fullResponse,
            },
          );
          if (statusResult.publishedUrl) {
            await ctx.runMutation(
              internal.diyRedditThreads.ensureDiyThreadForPostTask,
              { postTaskId: task.id },
            );
          }

          successCount++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          logError("cron.crowd_reply_post_status.processing_error", undefined, {
            taskId: task.id,
            error: errorMessage,
          });
          errorCount++;
        }
      }

      logInfo("cron.crowd_reply_post_status.complete", undefined, {
        total: tasks.length,
        success: successCount,
        errors: errorCount,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.crowd_reply_post_status.fatal", undefined, {
        error: errorMessage,
      });
    }
  },
});

export const getCrowdReplyPostTask = internalQuery({
  args: {
    taskId: v.id("crowdReplyPostTasks"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.taskId);
  },
});

export const manualCheckCrowdReplyPostStatus = action({
  args: {
    taskId: v.id("crowdReplyPostTasks"),
    userId: v.id("users"),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{
    success: true;
    status: NormalizedStatus;
    rawStatus?: string;
    publishedUrl?: string;
    publishedAt?: number;
  }> => {
    const user = await ctx.runQuery(internal.commentStatus.validateUser, {
      userId: args.userId,
    });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const task: Doc<"crowdReplyPostTasks"> | null = await ctx.runQuery(
      internal.crowdReplyPostStatus.getCrowdReplyPostTask,
      {
        taskId: args.taskId,
      },
    );

    if (!task) {
      throw new Error("Post task not found");
    }

    if (task.userId !== args.userId) {
      throw new Error("Not authorized to access this post task");
    }

    if (!task.orderId) {
      throw new Error("No CrowdReply order ID found for this task");
    }

    const statusResult = await ctx.runAction(
      internal.crowdReplyPostStatus.checkCrowdReplyPostStatus,
      { taskId: task.orderId },
    ) as CheckCrowdReplyStatusResult;

    if (!statusResult.success) {
      throw new Error(statusResult.error ?? "Failed to fetch post status");
    }

    if (!statusResult.status) {
      throw new Error("Failed to fetch post status");
    }

    await ctx.runMutation(internal.crowdReplyPostStatus.updateCrowdReplyPostTaskStatus, {
      taskId: task._id,
      status: statusResult.status,
      rawStatus: statusResult.rawStatus,
      publishedUrl: statusResult.publishedUrl,
      publishedAt: statusResult.publishedAt,
      crowdReplyTaskData: statusResult.fullResponse,
    });

    if (statusResult.publishedUrl) {
      await ctx.runMutation(internal.diyRedditThreads.ensureDiyThreadForPostTask, {
        postTaskId: task._id,
      });
    }

    return {
      success: true,
      status: statusResult.status,
      rawStatus: statusResult.rawStatus,
      publishedUrl: statusResult.publishedUrl,
      publishedAt: statusResult.publishedAt,
    };
  },
});

export const shouldStopPolling = (status: NormalizedStatus) => {
  return terminalStatuses.includes(status);
};

// Create upvote order when post is published
export const createUpvoteOrderForPost = internalMutation({
  args: {
    taskId: v.id("crowdReplyPostTasks"),
    publishedUrl: v.string(),
  },
  handler: async (ctx, args): Promise<{ success: boolean; upvoteOrderId?: Id<"upvoteOrders">; reason?: string }> => {
    const task = await ctx.db.get(args.taskId);
    if (!task) {
      throw new Error("Post task not found");
    }

    if (!task.upvoteConfig) {
      // No upvote configuration, skipping upvote order creation
      return { success: false, reason: "No upvote configuration" };
    }

    if (!task.publishedUrl) {
      // Post not yet published
      return { success: false, reason: "Post not published" };
    }

    // BuyUpvotes speed mapping
    const speedMap: Record<string, number> = {
      "minute": 300,
      "2_minutes": 180,
      "6_minutes": 60,
      "day": 12,
    };

    const speed = speedMap[task.upvoteConfig.intervalUnit] ?? 180;

    try {
      // Generate a placeholder order ID (will be replaced when actually submitted to BuyUpvotes)
      const placeholderOrderId = `scheduled_${Date.now()}_${Math.random().toString(36).substring(7)}`;

      const upvoteOrderId = await ctx.runMutation(internal.upvoteOrders.createUpvoteOrder, {
        userId: task.userId,
        projectId: task.projectId,
        targetType: "diy_post", // Using diy_post for CrowdReply published posts
        dataType: "diy_posts",
        crowdReplyPostTaskId: args.taskId,
        redditCommentUrl: args.publishedUrl,
        redditCommentId: "", // Will be filled by BuyUpvotes API
        orderId: placeholderOrderId, // Placeholder until triggered
        quantity: task.upvoteConfig.quantity,
        speed,
        creditsCharged: task.upvoteConfig.quantity * 10, // 10 credits per upvote
        status: "pending" as const,
      });

      // Update the post task to track the upvote order
      await ctx.db.patch(args.taskId, {
        upvoteOrderId,
      });

      logInfo("crowd_reply.upvote_order.created", { convexUserId: task.userId }, {
        taskId: args.taskId,
        upvoteOrderId,
        quantity: task.upvoteConfig.quantity,
        publishedUrl: args.publishedUrl,
      });

      return { success: true, upvoteOrderId };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("crowd_reply.upvote_order.creation_failed", { convexUserId: task.userId }, {
        taskId: args.taskId,
        error: errorMessage,
      });
      
      throw new Error(`Failed to create upvote order: ${errorMessage}`);
    }
  },
});
