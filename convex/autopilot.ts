import { v } from "convex/values";
import { internalQuery, internalAction, internalMutation, query, mutation, action } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { logInfo, logError, logWarn } from "./utils/logger";

// Get projects with autopilot enabled
export const getAutopilotProjectsInternal = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("redditAutomationProjects")
      .withIndex("by_status", (q) => q.eq("status", "completed"))
      .filter((q) => q.eq(q.field("autopilot"), true))
      .collect();
  },
});

// Get posts ready for autopilot processing - ONLY 1 POST PER PROJECT
export const getPostsForAutopilotInternal = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    // Get from redditThreads (SERP monitor data) - ONLY posts that are ready for processing (no orderId = not submitted yet)
    const serpThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) =>
        q.eq(q.field("orderId"), undefined) // Only threads that haven't been submitted yet
      )
      .order("desc")
      .take(5);

    // Get from realtimeRedditPosts (Reddit signals data) - ONLY posts that are ready for processing (no orderId = not submitted yet)
    const realtimePosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) =>
        q.eq(q.field("orderId"), undefined) // Only posts that haven't been submitted yet
      )
      .order("desc")
      .take(5);

    // Get from historicalRedditPosts (Historical scan data) - ONLY posts that are ready for processing (no orderId = not submitted yet)
    const historicalPosts = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) =>
        q.eq(q.field("orderId"), undefined) // Only posts that haven't been submitted yet
      )
      .order("desc")
      .take(5);

    // Combine and return only the first one
    const combined = [
      ...serpThreads.map(thread => ({ ...thread, type: "serp" as const })),
      ...realtimePosts.map(post => ({ ...post, type: "realtime" as const })),
      ...historicalPosts.map(post => ({ ...post, type: "historical" as const }))
    ];

    // Sort by creation time and take only the first one
    const sorted = combined.sort((a, b) => {
      const aTime = a.type === "serp" ? a.createdAt : a.discoveredAt;
      const bTime = b.type === "serp" ? b.createdAt : b.discoveredAt;
      return bTime - aTime;
    });

    const firstPost = sorted[0];

    if (!firstPost) {
      return { serpThreads: [], realtimePosts: [], historicalPosts: [] };
    }

    // Return in the expected format
    if (firstPost.type === "serp") {
      return {
        serpThreads: [firstPost],
        realtimePosts: [],
        historicalPosts: [],
      };
    } else if (firstPost.type === "realtime") {
      return {
        serpThreads: [],
        realtimePosts: [firstPost],
        historicalPosts: [],
      };
    } else {
      return {
        serpThreads: [],
        realtimePosts: [],
        historicalPosts: [firstPost],
      };
    }
  },
});

// Constants for retry behaviour
export const MAX_AUTOPILOT_RETRY_ATTEMPTS = 10;
export const BASE_AUTOPILOT_RETRY_BACKOFF_MS = 60 * 1000; // 1 minute

// Constants for removal retry behaviour (separate from failure retries)
export const MAX_REMOVAL_RETRY_ATTEMPTS = 3; // Try 3 times max after removal
export const BASE_REMOVAL_RETRY_BACKOFF_MS = 5 * 60 * 1000; // 5 minutes (faster than failure retries)


// Retry errored threads/posts for a project (invoked from cron)
export const retryErroredPostsInternal = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {

    const now = Date.now();

    // Fetch project to determine userId for actions (must be first!)
    const project = await ctx.runQuery(internal.redditAutomations.getProjectInternal, { projectId: args.projectId }).catch(() => null as any);
    const projectUserId = project?.userId;

    if (!projectUserId) {
      console.error("Cannot retry posts for project without userId:", args.projectId);
      return;
    }

    // Use an internal query to fetch errored items eligible for retry
    const posts = await ctx.runQuery(internal.autopilot.getErroredPostsInternal, {
      projectId: args.projectId,
      limit: 50,
    });

    const items = [
      ...posts.serpThreads.map((t: any) => ({ type: "serp" as const, id: t._id })),
      ...posts.realtimePosts.map((p: any) => ({ type: "realtime" as const, id: p._id })),
    ];

    if (items.length === 0) {
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: projectUserId,
        projectId: args.projectId,
        step: "retry_no_items",
        level: "info",
        message: "No errored items eligible for retry",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });
      return;
    }

    for (const item of items) {
      try {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: projectUserId,
          projectId: args.projectId,
          step: "retry_item_start",
          level: "info",
          message: `Retrying autopilot for ${item.type} ${item.id}`,
          data: JSON.stringify({ item }),
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

        // Before attempting, fetch full record and check nextRetryAt
        const full = item.type === "serp"
          ? await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: item.id }).catch(() => null)
          : await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: item.id }).catch(() => null);

        if (!full) {
          // cannot fetch record, skip
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: projectUserId,
            projectId: args.projectId,
            step: "retry_skip_missing_record",
            level: "warn",
            message: `Skipping retry for ${item.type} ${item.id} - record missing`,
            data: JSON.stringify({ item }),
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
          continue;
        }

  const nextRetryAt = (full as any).autopilotNextRetryAt as number | undefined;
        if (nextRetryAt && nextRetryAt > Date.now()) {
          // Not yet eligible
          continue;
        }

        if (item.type === "serp") {
          // If AI reply already exists, just attempt to re-submit to avoid regenerating via OpenRouter.
          if ((full as any).aiReply) {
            const aiReply = (full as any).aiReply as string;
            const redditUrl = (full as any).url as string;

            const orderResult = await ctx.runAction(internal.autopilot.submitCommentInternal, {
              redditUrl,
              comment: aiReply,
              userId: projectUserId,
              threadId: item.id,
            });

            // Update thread status and clear retry metadata
            await ctx.runMutation(internal.autopilot.updateThreadAutopilotStatusInternal, {
              threadId: item.id,
              status: "pending",
              orderId: orderResult.orderNumber,
            });

            await ctx.runMutation(internal.autopilot.updateThreadRetryMetadataInternal, {
              threadId: item.id,
              attempts: 0,
              nextRetryAt: 0,
            });

            await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
              userId: projectUserId as any,
              projectId: args.projectId,
              threadId: item.id,
              step: "retry_resubmit_success",
              level: "info",
              message: `Resubmitted existing AI reply for thread ${item.id}. Order: ${orderResult.orderNumber}`,
              orderId: orderResult.orderNumber,
              emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
            });
          } else {
            // No aiReply - run full pipeline which will generate and submit
            await ctx.runAction(internal.autopilot.processSerpThreadInternal, {
              threadId: item.id,
              userId: projectUserId,
            });
          }
        } else {
          // Realtime post
          if ((full as any).aiReply) {
            const aiReply = (full as any).aiReply as string;
            const redditUrl = (full as any).url as string;

            const orderResult = await ctx.runAction(internal.autopilot.submitCommentInternal, {
              redditUrl,
              comment: aiReply,
              userId: projectUserId,
              realtimePostId: item.id,
            });

            // Update post status and clear retry metadata
            await ctx.runMutation(internal.autopilot.updatePostAutopilotStatusInternal, {
              postId: item.id,
              status: "pending",
              orderId: orderResult.orderNumber,
            });

            await ctx.runMutation(internal.autopilot.updatePostRetryMetadataInternal, {
              postId: item.id,
              attempts: 0,
              nextRetryAt: 0,
            });

            await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
              userId: projectUserId as any,
              projectId: args.projectId,
              realtimePostId: item.id,
              step: "retry_resubmit_success",
              level: "info",
              message: `Resubmitted existing AI reply for realtime post ${item.id}. Order: ${orderResult.orderNumber}`,
              orderId: orderResult.orderNumber,
              emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
            });
          } else {
            await ctx.runAction(internal.autopilot.processRealtimePostInternal, {
              postId: item.id,
              userId: projectUserId,
            });
          }
        }

        // If processing succeeded, processing functions will update status/logs
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);

          // Get current retry attempts via a small query
          const currentRecord = await (item.type === "serp"
            ? ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: item.id }).catch(() => null)
            : ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: item.id }).catch(() => null)
          );

          const attempts = ((currentRecord as any)?.autopilotRetryAttempt || 0) + 1;
          const backoff = Math.min(
            BASE_AUTOPILOT_RETRY_BACKOFF_MS * Math.pow(2, attempts - 1),
            60 * 60 * 1000 // cap 1 hour
          );
          const nextRetryAt = Date.now() + backoff;

          // Persist retry metadata using mutations
          if (item.type === "serp") {
            await ctx.runMutation(internal.autopilot.updateThreadRetryMetadataInternal, {
              threadId: item.id,
              attempts,
              nextRetryAt,
            });
          } else {
            await ctx.runMutation(internal.autopilot.updatePostRetryMetadataInternal, {
              postId: item.id,
              attempts,
              nextRetryAt,
            });
          }

          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: projectUserId,
            projectId: args.projectId,
            step: "retry_item_failed",
            level: "error",
            message: `Retry failed for ${item.type} ${item.id}: ${errorMessage}`,
            data: JSON.stringify({ item, attempts, nextRetryAt }),
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });

          if (attempts >= MAX_AUTOPILOT_RETRY_ATTEMPTS) {
            // Give up after max attempts - leave status as error but log a warning
            await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
              userId: projectUserId,
              projectId: args.projectId,
              step: "retry_giveup",
              level: "warn",
              message: `Giving up retries for ${item.type} ${item.id} after ${attempts} attempts`,
              data: JSON.stringify({ item, attempts }),
              emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
            });
          }
      }
    }
  },
});

// Internal query to fetch errored posts eligible for retry
export const getErroredPostsInternal = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
    limit: v.optional(v.number()),
    now: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;
    const now = args.now ?? Date.now();

    // Query only by failed status here; eligibility (nextRetryAt) will be checked after fetching full records
    const serpThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) => q.eq(q.field("commentStatus"), "failed"))
      .order("desc")
      .take(limit);

    const realtimePosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) => q.eq(q.field("commentStatus"), "failed"))
      .order("desc")
      .take(limit);

    return { serpThreads, realtimePosts };
  },
});

// Internal query to fetch removed comments eligible for retry (max 3 attempts)
export const getRemovedCommentsForRetry = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;
    const now = Date.now();

    // Query removed comments that haven't exceeded max retry attempts
    const serpThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) =>
        q.and(
          q.eq(q.field("commentStatus"), "removed"),
          // Only retry if attempts < MAX (3), or if removalRetryAttempt is undefined (first removal)
          q.or(
            q.eq(q.field("removalRetryAttempt"), undefined),
            q.lt(q.field("removalRetryAttempt"), MAX_REMOVAL_RETRY_ATTEMPTS)
          )
        )
      )
      .order("desc")
      .take(limit);

    const realtimePosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) =>
        q.and(
          q.eq(q.field("commentStatus"), "removed"),
          q.or(
            q.eq(q.field("removalRetryAttempt"), undefined),
            q.lt(q.field("removalRetryAttempt"), MAX_REMOVAL_RETRY_ATTEMPTS)
          )
        )
      )
      .order("desc")
      .take(limit);

    const historicalPosts = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) =>
        q.and(
          q.eq(q.field("commentStatus"), "removed"),
          q.or(
            q.eq(q.field("removalRetryAttempt"), undefined),
            q.lt(q.field("removalRetryAttempt"), MAX_REMOVAL_RETRY_ATTEMPTS)
          )
        )
      )
      .order("desc")
      .take(limit);

    return { serpThreads, realtimePosts, historicalPosts };
  },
});

// Update retry metadata for a thread
export const updateThreadRetryMetadataInternal = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    attempts: v.number(),
    nextRetryAt: v.number(),
  },
  handler: async (ctx, args) => {
    const patch: any = {
      autopilotRetryAttempt: args.attempts,
      autopilotNextRetryAt: args.nextRetryAt,
      updatedAt: Date.now(),
    };

    await (ctx.db as any).patch(args.threadId, patch);
  },
});

// Update retry metadata for a realtime post
export const updatePostRetryMetadataInternal = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    attempts: v.number(),
    nextRetryAt: v.number(),
  },
  handler: async (ctx, args) => {
    const patch: any = {
      autopilotRetryAttempt: args.attempts,
      autopilotNextRetryAt: args.nextRetryAt,
      updatedAt: Date.now(),
    };

    await (ctx.db as any).patch(args.postId, patch);
  },
});

// Update removal retry metadata for a thread
export const updateThreadRemovalRetryMetadataInternal = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    attempts: v.number(),
    nextRetryAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.threadId, {
      removalRetryAttempt: args.attempts,
      removalRetryNextAt: args.nextRetryAt,
      updatedAt: Date.now(),
    });
  },
});

// Update removal retry metadata for a realtime post
export const updatePostRemovalRetryMetadataInternal = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    attempts: v.number(),
    nextRetryAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.postId, {
      removalRetryAttempt: args.attempts,
      removalRetryNextAt: args.nextRetryAt,
      updatedAt: Date.now(),
    });
  },
});

// Update removal retry metadata for a historical post
export const updateHistoricalPostRemovalRetryMetadataInternal = internalMutation({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    attempts: v.number(),
    nextRetryAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.historicalPostId, {
      removalRetryAttempt: args.attempts,
      removalRetryNextAt: args.nextRetryAt,
      updatedAt: Date.now(),
    });
  },
});

// Retry removed comments for a project (invoked from cron)
export const retryRemovedCommentsInternal = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Fetch project to determine userId (must be first!)
    const project = await ctx.runQuery(internal.redditAutomations.getProjectInternal, { projectId: args.projectId }).catch(() => null as any);
    const projectUserId = project?.userId;

    if (!projectUserId) {
      console.error("Cannot retry removed comments for project without userId:", args.projectId);
      return;
    }

    // Fetch removed items eligible for retry
    const items = await ctx.runQuery(internal.autopilot.getRemovedCommentsForRetry, {
      projectId: args.projectId,
      limit: 50,
    });

    const allItems = [
      ...items.serpThreads.map((t: any) => ({ type: "serp" as const, id: t._id })),
      ...items.realtimePosts.map((p: any) => ({ type: "realtime" as const, id: p._id })),
      ...items.historicalPosts.map((h: any) => ({ type: "historical" as const, id: h._id })),
    ];

    if (allItems.length === 0) {
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: projectUserId,
        projectId: args.projectId,
        step: "removal_retry_no_items",
        level: "info",
        message: "No removed comments eligible for retry",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });
      return;
    }

    for (const item of allItems) {
      try {
        // Fetch full record
        const full = item.type === "serp"
          ? await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: item.id }).catch(() => null)
          : item.type === "realtime"
          ? await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: item.id }).catch(() => null)
          : await ctx.runQuery(internal.autopilot.getHistoricalPostDataInternal, { historicalPostId: item.id }).catch(() => null);

        if (!full) {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: projectUserId,
            projectId: args.projectId,
            step: "removal_retry_skip_missing",
            level: "warn",
            message: `Skipping removal retry for ${item.type} ${item.id} - record missing`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
          continue;
        }

        // Check if it's time to retry
        const nextRetryAt = (full as any).removalRetryNextAt as number | undefined;
        if (nextRetryAt && nextRetryAt > now) {
          continue; // Not yet eligible
        }

        const currentAttempts = (full as any).removalRetryAttempt || 0;

        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: projectUserId as any,
          projectId: args.projectId,
          threadId: item.type === "serp" ? item.id : undefined,
          realtimePostId: item.type === "realtime" ? item.id : undefined,
          historicalPostId: item.type === "historical" ? item.id : undefined,
          step: "removal_retry_start",
          level: "info",
          message: `Retrying removed comment (attempt ${currentAttempts + 1}/${MAX_REMOVAL_RETRY_ATTEMPTS})`,
          data: JSON.stringify({ item, currentAttempts }),
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

        // FULL PIPELINE: Regenerate AI reply + resubmit (don't reuse removed comment text!)
        if (item.type === "serp") {
          await ctx.runAction(internal.autopilot.processSerpThreadInternal, {
            threadId: item.id,
            userId: projectUserId,
          });

          // Update removal retry metadata
          await ctx.runMutation(internal.autopilot.updateThreadRemovalRetryMetadataInternal, {
            threadId: item.id,
            attempts: currentAttempts + 1,
            nextRetryAt: 0, // Reset - will be set again if it fails
          });
        } else if (item.type === "realtime") {
          await ctx.runAction(internal.autopilot.processRealtimePostInternal, {
            postId: item.id,
            userId: projectUserId,
          });

          // Update removal retry metadata
          await ctx.runMutation(internal.autopilot.updatePostRemovalRetryMetadataInternal, {
            postId: item.id,
            attempts: currentAttempts + 1,
            nextRetryAt: 0,
          });
        } else {
          await ctx.runAction(internal.autopilot.processHistoricalPostInternal, {
            historicalPostId: item.id,
            userId: projectUserId,
          });

          // Update removal retry metadata
          await ctx.runMutation(internal.autopilot.updateHistoricalPostRemovalRetryMetadataInternal, {
            historicalPostId: item.id,
            attempts: currentAttempts + 1,
            nextRetryAt: 0,
          });
        }

        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: projectUserId as any,
          projectId: args.projectId,
          threadId: item.type === "serp" ? item.id : undefined,
          realtimePostId: item.type === "realtime" ? item.id : undefined,
          historicalPostId: item.type === "historical" ? item.id : undefined,
          step: "removal_retry_success",
          level: "info",
          message: `Successfully resubmitted comment after removal (attempt ${currentAttempts + 1})`,
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        const currentRecord = await (item.type === "serp"
          ? ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: item.id }).catch(() => null)
          : item.type === "realtime"
          ? ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: item.id }).catch(() => null)
          : ctx.runQuery(internal.autopilot.getHistoricalPostDataInternal, { historicalPostId: item.id }).catch(() => null)
        );

        const attempts = ((currentRecord as any)?.removalRetryAttempt || 0) + 1;
        const backoff = Math.min(
          BASE_REMOVAL_RETRY_BACKOFF_MS * Math.pow(2, attempts - 1),
          60 * 60 * 1000 // cap at 1 hour
        );
        const nextRetryAt = Date.now() + backoff;

        // Update retry metadata
        if (item.type === "serp") {
          await ctx.runMutation(internal.autopilot.updateThreadRemovalRetryMetadataInternal, {
            threadId: item.id,
            attempts,
            nextRetryAt,
          });
        } else if (item.type === "realtime") {
          await ctx.runMutation(internal.autopilot.updatePostRemovalRetryMetadataInternal, {
            postId: item.id,
            attempts,
            nextRetryAt,
          });
        } else {
          await ctx.runMutation(internal.autopilot.updateHistoricalPostRemovalRetryMetadataInternal, {
            historicalPostId: item.id,
            attempts,
            nextRetryAt,
          });
        }

        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: projectUserId as any,
          projectId: args.projectId,
          threadId: item.type === "serp" ? item.id : undefined,
          realtimePostId: item.type === "realtime" ? item.id : undefined,
          historicalPostId: item.type === "historical" ? item.id : undefined,
          step: "removal_retry_failed",
          level: "error",
          message: `Removal retry failed: ${errorMessage}`,
          data: JSON.stringify({ item, attempts, nextRetryAt }),
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

        if (attempts >= MAX_REMOVAL_RETRY_ATTEMPTS) {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: projectUserId as any,
            projectId: args.projectId,
            threadId: item.type === "serp" ? item.id : undefined,
            realtimePostId: item.type === "realtime" ? item.id : undefined,
            historicalPostId: item.type === "historical" ? item.id : undefined,
            step: "removal_retry_giveup",
            level: "warn",
            message: `Giving up removal retries after ${attempts} attempts`,
            data: JSON.stringify({ item, attempts }),
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
        }
      }
    }
  },
});

// Get posts with "pending" status for status checking
export const getSentPostsInternal = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 10; // Check max 10 posts per cron run

    const serpThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project_comment_status", (q) =>
        q.eq("projectId", args.projectId).eq("commentStatus", "pending")
      )
      .order("desc")
      .take(limit);

    const realtimePosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_project_comment_status", (q) =>
        q.eq("projectId", args.projectId).eq("commentStatus", "pending")
      )
      .order("desc")
      .take(limit);

    return {
      serpThreads,
      realtimePosts,
    };
  },
});

// Process posts for a specific project
export const processProjectPostsInternal = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    try {
      // Log start of processing
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "autopilot_project_start",
        level: "info",
        message: "Starting autopilot processing for project",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      // Get posts ready for processing
      const posts = await ctx.runQuery(internal.autopilot.getPostsForAutopilotInternal, {
        projectId: args.projectId,
      });

      const totalPosts = posts.serpThreads.length + posts.realtimePosts.length + posts.historicalPosts.length;

      if (totalPosts === 0) {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: args.projectId,
          step: "autopilot_no_posts",
          level: "info",
          message: "No posts found ready for processing",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });
        return;
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "autopilot_posts_found",
        level: "info",
        message: `Found ${totalPosts} post ready for processing`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        data: JSON.stringify({
          serpThreads: posts.serpThreads.length,
          realtimePosts: posts.realtimePosts.length,
          historicalPosts: posts.historicalPosts.length,
        }),
      });

      let processedCount = 0;
      let errorCount = 0;

      // Process SERP threads
      for (const thread of posts.serpThreads) {
        try {
          await ctx.runAction(internal.autopilot.processSerpThreadInternal, {
            threadId: thread._id,
            userId: args.userId,
          });
          processedCount++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          errorCount++;
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: args.projectId,
            threadId: thread._id,
            step: "autopilot_serp_error",
            level: "error",
            message: `Failed to process SERP thread: ${errorMessage}`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
          // Continue processing other threads instead of stopping
        }
      }

      // Process realtime posts
      for (const post of posts.realtimePosts) {
        try {
          await ctx.runAction(internal.autopilot.processRealtimePostInternal, {
            postId: post._id,
            userId: args.userId,
          });
          processedCount++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          errorCount++;
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: args.projectId,
            realtimePostId: post._id,
            step: "autopilot_realtime_error",
            level: "error",
            message: `Failed to process realtime post: ${errorMessage}`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
          // Continue processing other posts instead of stopping
        }
      }

      // Process historical posts
      for (const post of posts.historicalPosts) {
        try {
          await ctx.runAction(internal.autopilot.processHistoricalPostInternal, {
            historicalPostId: post._id,
            userId: args.userId,
          });
          processedCount++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          errorCount++;
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: args.projectId,
            historicalPostId: post._id,
            step: "autopilot_historical_error",
            level: "error",
            message: `Failed to process historical post: ${errorMessage}`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
          // Continue processing other posts instead of stopping
        }
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "autopilot_project_complete",
        level: "info",
        message: `Completed autopilot processing. Processed ${processedCount} posts successfully, ${errorCount} errors.`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        data: JSON.stringify({
          totalPosts,
          processedCount,
          errorCount,
          serpThreadsProcessed: posts.serpThreads.length,
          realtimePostsProcessed: posts.realtimePosts.length,
          historicalPostsProcessed: posts.historicalPosts.length,
        }),
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "autopilot_project_fatal_error",
        level: "error",
        message: `Fatal error during autopilot processing: ${errorMessage}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });
    }
  },
});

// Get thread data for processing
export const getThreadDataInternal = internalQuery({
  args: { threadId: v.id("redditThreads") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.threadId);
  },
});

// Get top comments for a thread (ordered by score desc)
export const getThreadCommentsInternal = internalQuery({
  args: {
    threadId: v.id("redditThreads"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 10;

    return await ctx.db
      .query("redditComments")
      .withIndex("by_thread_score", (q) => q.eq("threadId", args.threadId))
      .order("desc")
      .take(limit);
  },
});

// Get post data for processing
export const getPostDataInternal = internalQuery({
  args: { postId: v.id("realtimeRedditPosts") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.postId);
  },
});

// Get historical post data for processing
export const getHistoricalPostDataInternal = internalQuery({
  args: { historicalPostId: v.id("historicalRedditPosts") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.historicalPostId);
  },
});

// Get user data for processing
export const getUserDataInternal = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

// Update thread with AI reply
export const updateThreadAIReplyInternal = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.threadId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
    });
  },
});

// Update post with AI reply
export const updatePostAIReplyInternal = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.postId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
    });
  },
});

// Update historical post with AI reply
export const updateHistoricalPostAIReplyInternal = internalMutation({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.historicalPostId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
    });
  },
});

// Charge credits mutation
export const chargeUserCreditsInternal = internalMutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    if (user.currentCycleCreditsAvailable < args.amount) {
      return { success: false, message: "Insufficient credits" };
    }

    const balanceAfter = user.currentCycleCreditsAvailable - args.amount;

    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.amount,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.amount,
    });

    // Record transaction in credit ledger
    const { generateCreditDescription } = await import("./creditLedger");
    const description = generateCreditDescription("autopilot", {});

    const resourceId = args.threadId || args.realtimePostId;
    const resourceType = args.threadId ? "redditThread" : args.realtimePostId ? "realtimeRedditPost" : "autopilotOperation";

    const metadata = {
      threadId: args.threadId,
      realtimePostId: args.realtimePostId,
      operation: "autopilot_submission",
    };

    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.amount,
      transactionType: "charge",
      operation: "autopilot_submission",
      description,
      resourceId,
      resourceType,
      metadata: JSON.stringify(metadata),
      balanceAfter,
    });

    return { success: true };
  },
});

// Process individual SERP thread
export const processSerpThreadInternal = internalAction({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const thread = await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: args.threadId });
    if (!thread) {
      logError("autopilot.thread_not_found", { convexUserId: args.userId }, { threadId: args.threadId });
      return;
    }

    // Log processing start
    await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
      userId: args.userId,
      projectId: thread.projectId,
      threadId: args.threadId,
      step: "thread_processing_start",
      level: "info",
      message: `Starting processing for SERP thread: ${thread.title.substring(0, 50)}...`,
      emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
    });

    try {
      // Generate AI reply if not exists
      let aiReply = thread.aiReply;
      if (!aiReply) {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: thread.projectId,
          threadId: args.threadId,
          step: "ai_reply_generating",
          level: "info",
          message: "Generating AI reply for thread",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

        const generatedReply = await ctx.runAction(internal.autopilot.generateAIReplyInternal, {
          threadId: args.threadId,
          userId: args.userId,
        });
        aiReply = generatedReply || undefined;

        if (aiReply) {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: thread.projectId,
            threadId: args.threadId,
            step: "ai_reply_generated",
            level: "info",
            message: `AI reply generated (${aiReply.length} characters)`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
        }
      } else {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: thread.projectId,
          threadId: args.threadId,
          step: "ai_reply_exists",
          level: "info",
          message: "Using existing AI reply",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });
      }

      if (!aiReply) {
        throw new Error("Failed to generate AI reply");
      }

      // Submit comment to BuyUpvotes (or emulator)
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "comment_submitting",
        level: "info",
        message: `Submitting comment to ${process.env.AUTOPILOT_EMULATION_MODE === "true" ? "emulator" : "BuyUpvotes"}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      const orderResult = await ctx.runAction(internal.autopilot.submitCommentInternal, {
        redditUrl: thread.url,
        comment: aiReply,
        userId: args.userId,
        threadId: args.threadId,
      });

      // Update thread status
      await ctx.runMutation(internal.autopilot.updateThreadAutopilotStatusInternal, {
        threadId: args.threadId,
        status: "pending",
        orderId: orderResult.orderNumber,
      });

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "comment_submitted",
        level: "info",
        message: `Comment submitted successfully. Order ID: ${orderResult.orderNumber}`,
        orderId: orderResult.orderNumber,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Update thread status to error
      await ctx.runMutation(internal.autopilot.updateThreadAutopilotStatusInternal, {
        threadId: args.threadId,
        status: "failed",
      });

      // Log error
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "processing_error",
        level: "error",
        message: `Error processing thread: ${errorMessage}`,
        commentStatus: "failed",
      });

      // Don't throw error - let processing continue for other threads
    }
  },
});

// Process individual realtime post
export const processRealtimePostInternal = internalAction({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const post = await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: args.postId });
    if (!post) {
      logError("autopilot.post_not_found", { convexUserId: args.userId }, { postId: args.postId });
      return;
    }

    // Log processing start
    await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
      userId: args.userId,
      projectId: post.projectId,
      realtimePostId: args.postId,
      step: "post_processing_start",
      level: "info",
      message: `Starting processing for realtime post: ${post.title.substring(0, 50)}...`,
      emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
    });

    try {
      // Generate AI reply if not exists
      let aiReply = post.aiReply;
      if (!aiReply) {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: post.projectId,
          realtimePostId: args.postId,
          step: "ai_reply_generating",
          level: "info",
          message: "Generating AI reply for post",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

        const generatedReply = await ctx.runAction(internal.autopilot.generateAIReplyForPostInternal, {
          postId: args.postId,
          userId: args.userId,
        });
        aiReply = generatedReply || undefined;

        if (aiReply) {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: post.projectId,
            realtimePostId: args.postId,
            step: "ai_reply_generated",
            level: "info",
            message: `AI reply generated (${aiReply.length} characters)`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
        }
      } else {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: post.projectId,
          realtimePostId: args.postId,
          step: "ai_reply_exists",
          level: "info",
          message: "Using existing AI reply",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });
      }

      if (!aiReply) {
        throw new Error("Failed to generate AI reply");
      }

      // Submit comment to BuyUpvotes (or emulator)
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "comment_submitting",
        level: "info",
        message: `Submitting comment to ${process.env.AUTOPILOT_EMULATION_MODE === "true" ? "emulator" : "BuyUpvotes"}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      const orderResult = await ctx.runAction(internal.autopilot.submitCommentInternal, {
        redditUrl: post.url,
        comment: aiReply,
        userId: args.userId,
        realtimePostId: args.postId,
      });

      // Update post status
      await ctx.runMutation(internal.autopilot.updatePostAutopilotStatusInternal, {
        postId: args.postId,
        status: "pending",
        orderId: orderResult.orderNumber,
      });

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "comment_submitted",
        level: "info",
        message: `Comment submitted successfully. Order ID: ${orderResult.orderNumber}`,
        orderId: orderResult.orderNumber,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Update post status to error
      await ctx.runMutation(internal.autopilot.updatePostAutopilotStatusInternal, {
        postId: args.postId,
        status: "failed",
      });

      // Log error
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "processing_error",
        level: "error",
        message: `Error processing post: ${errorMessage}`,
        commentStatus: "failed",
      });

      // Don't throw error - let processing continue for other posts
    }
  },
});

// Process individual historical post
export const processHistoricalPostInternal = internalAction({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const post = await ctx.runQuery(internal.autopilot.getHistoricalPostDataInternal, { historicalPostId: args.historicalPostId });
    if (!post) {
      logError("autopilot.historical_post_not_found", { convexUserId: args.userId }, { historicalPostId: args.historicalPostId });
      return;
    }

    // Log processing start
    await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
      userId: args.userId,
      projectId: post.projectId,
      historicalPostId: args.historicalPostId,
      step: "historical_post_processing_start",
      level: "info",
      message: `Starting processing for historical post: ${post.title.substring(0, 50)}...`,
      emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
    });

    try {
      // Generate AI reply if not exists
      let aiReply = post.aiReply;
      if (!aiReply) {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: post.projectId,
          historicalPostId: args.historicalPostId,
          step: "ai_reply_generating",
          level: "info",
          message: "Generating AI reply for historical post",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });

        const generatedReply = await ctx.runAction(internal.autopilot.generateAIReplyForHistoricalPostInternal, {
          historicalPostId: args.historicalPostId,
          userId: args.userId,
        });
        aiReply = generatedReply || undefined;

        if (aiReply) {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: post.projectId,
            historicalPostId: args.historicalPostId,
            step: "ai_reply_generated",
            level: "info",
            message: `AI reply generated (${aiReply.length} characters)`,
            emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
          });
        }
      } else {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: post.projectId,
          historicalPostId: args.historicalPostId,
          step: "ai_reply_exists",
          level: "info",
          message: "Using existing AI reply",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });
      }

      if (!aiReply) {
        throw new Error("Failed to generate AI reply");
      }

      // Submit comment to BuyUpvotes (or emulator)
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        historicalPostId: args.historicalPostId,
        step: "comment_submitting",
        level: "info",
        message: `Submitting comment to ${process.env.AUTOPILOT_EMULATION_MODE === "true" ? "emulator" : "BuyUpvotes"}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      const orderResult = await ctx.runAction(internal.autopilot.submitCommentInternal, {
        redditUrl: post.url,
        comment: aiReply,
        userId: args.userId,
        historicalPostId: args.historicalPostId,
      });

      // Update post status
      await ctx.runMutation(internal.autopilot.updateHistoricalPostAutopilotStatusInternal, {
        historicalPostId: args.historicalPostId,
        status: "pending",
        orderId: orderResult.orderNumber,
      });

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        historicalPostId: args.historicalPostId,
        step: "comment_submitted",
        level: "info",
        message: `Comment submitted successfully. Order ID: ${orderResult.orderNumber}`,
        orderId: orderResult.orderNumber,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Update post status to error
      await ctx.runMutation(internal.autopilot.updateHistoricalPostAutopilotStatusInternal, {
        historicalPostId: args.historicalPostId,
        status: "failed",
      });

      // Log error
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        historicalPostId: args.historicalPostId,
        step: "processing_error",
        level: "error",
        message: `Error processing historical post: ${errorMessage}`,
        commentStatus: "failed",
      });

      // Don't throw error - let processing continue for other posts
    }
  },
});

// Check status updates for sent posts
export const checkProjectStatusUpdatesInternal = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    try {
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "status_check_start",
        level: "info",
        message: "Starting status check for sent orders",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      // Get posts with "sent" status
      const posts = await ctx.runQuery(internal.autopilot.getSentPostsInternal, {
        projectId: args.projectId,
      });

      const totalSentPosts = posts.serpThreads.length + posts.realtimePosts.length;

      if (totalSentPosts === 0) {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: args.projectId,
          step: "status_check_no_sent",
          level: "info",
          message: "No sent orders found to check status for",
          emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        });
        return;
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "status_check_found",
        level: "info",
        message: `Found ${totalSentPosts} sent orders to check`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
        data: JSON.stringify({
          serpThreads: posts.serpThreads.length,
          realtimePosts: posts.realtimePosts.length,
        }),
      });

      // Check SERP threads
      for (const thread of posts.serpThreads) {
        if (thread.orderId) {
          try {
            await ctx.runAction(internal.autopilot.checkThreadStatusInternal, {
              threadId: thread._id,
              orderId: thread.orderId,
              userId: args.userId,
            });
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
              userId: args.userId,
              projectId: args.projectId,
              threadId: thread._id,
              step: "status_check_thread_error",
              level: "error",
              message: `Failed to check thread status: ${errorMessage}`,
              orderId: thread.orderId,
              emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
            });
          }
        }
      }

      // Check realtime posts
      for (const post of posts.realtimePosts) {
        if (post.orderId) {
          try {
            await ctx.runAction(internal.autopilot.checkPostStatusInternal, {
              postId: post._id,
              orderId: post.orderId,
              userId: args.userId,
            });
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
              userId: args.userId,
              projectId: args.projectId,
              realtimePostId: post._id,
              step: "status_check_post_error",
              level: "error",
              message: `Failed to check post status: ${errorMessage}`,
              orderId: post.orderId,
              emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
            });
          }
        }
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "status_check_complete",
        level: "info",
        message: `Completed status check for ${totalSentPosts} orders`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: args.projectId,
        step: "status_check_fatal_error",
        level: "error",
        message: `Fatal error during status check: ${errorMessage}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });
    }
  },
});

// Update thread autopilot status (now uses unified commentStatus)
export const updateThreadAutopilotStatusInternal = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    status: v.union(v.literal("none"), v.literal("pending"), v.literal("published"), v.literal("failed")),
    orderId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.orderId) {
      updateData.orderId = args.orderId;
      updateData.commentService = "buyupvotes"; // Autopilot always uses BuyUpvotes
      updateData.commentStatus = args.status;
      updateData.commentSubmittedAt = Date.now();
    } else {
      // Just update status for existing submissions
      updateData.commentStatus = args.status;
      if (args.status === "published") {
        updateData.commentPublishedAt = Date.now();
      }
    }

    await ctx.db.patch(args.threadId, updateData);
  },
});

// Update post autopilot status (now uses unified commentStatus)
export const updatePostAutopilotStatusInternal = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    status: v.union(v.literal("none"), v.literal("pending"), v.literal("published"), v.literal("failed")),
    orderId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.orderId) {
      updateData.orderId = args.orderId;
      updateData.commentService = "buyupvotes"; // Autopilot always uses BuyUpvotes
      updateData.commentStatus = args.status;
      updateData.commentSubmittedAt = Date.now();
    } else {
      // Just update status for existing submissions
      updateData.commentStatus = args.status;
      if (args.status === "published") {
        updateData.commentPublishedAt = Date.now();
      }
    }

    await ctx.db.patch(args.postId, updateData);
  },
});

// Update historical post autopilot status (now uses unified commentStatus)
export const updateHistoricalPostAutopilotStatusInternal = internalMutation({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    status: v.union(v.literal("none"), v.literal("pending"), v.literal("published"), v.literal("failed")),
    orderId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.orderId) {
      updateData.orderId = args.orderId;
      updateData.commentService = "buyupvotes"; // Autopilot always uses BuyUpvotes
      updateData.commentStatus = args.status;
      updateData.commentSubmittedAt = Date.now();
    } else {
      // Just update status for existing submissions
      updateData.commentStatus = args.status;
      if (args.status === "published") {
        updateData.commentPublishedAt = Date.now();
      }
    }

    await ctx.db.patch(args.historicalPostId, updateData);
  },
});

// Create autopilot log entry
export const createAutopilotLogInternal = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.optional(v.id("redditAutomationProjects")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
    step: v.string(),
    level: v.union(v.literal("info"), v.literal("warn"), v.literal("error")),
    message: v.string(),
    orderId: v.optional(v.string()),
    commentStatus: v.optional(v.union(v.literal("none"), v.literal("pending"), v.literal("published"), v.literal("failed"), v.literal("cancelled"))),
    emulationMode: v.optional(v.boolean()),
    data: v.optional(v.string()),
    cost: v.optional(v.number()),
    creditsCharged: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("autopilotLogs", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

// Generate AI reply for thread (exact same logic as useAIReplyGeneration hook)
export const generateAIReplyInternal = internalAction({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<string | null> => {
    const thread = await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: args.threadId });
    if (!thread) return null;

    // Get project data for business context
    const project = await ctx.runQuery(internal.redditAutomations.getProjectInternal, {
      projectId: thread.projectId,
    });
    if (!project) return null;

    const comments = await ctx.runQuery(internal.autopilot.getThreadCommentsInternal, {
      threadId: args.threadId,
      limit: 8,
    });

    const formattedComments = comments.length
      ? comments
          .map((comment: any, index: number) => {
            const body = comment.body.length > 600 ? `${comment.body.slice(0, 600)}...` : comment.body;
            return `Comment ${index + 1} by ${comment.author} (${comment.score || 0} upvotes):\n${body}`;
          })
          .join("\n\n")
      : "No comments available for autopilot processing";

    const businessDescription = project.description || project.businessSummary || "No description";
    const customWritingInstructions = project.customWritingInstructions || "";
    const relatedKeywords = project.keywords?.map((k: any) => k.keyword).join(", ") || "No keywords";

    try {
      // Log AI generation start
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "ai_generation",
        level: "info",
        message: "Starting AI reply generation",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      // Construct comprehensive context for AI (exact same as frontend hook)
      const contextPrompt = `
You are helping create a helpful, authentic Reddit reply. Here's the context:

**REDDIT THREAD CONTEXT:**
Subreddit: ${thread.subreddit}
Title: ${thread.title}
Author: ${thread.author || "N/A"}
Content: ${thread.selftext || "No content"}
Upvotes: ${thread.score || 0}
Keyword Ranking: ${thread.keyword ? `Ranking for "${thread.keyword}"` : "N/A"}

**TOP COMMENTS:**
${formattedComments}

**BUSINESS CONTEXT:** (You should use this to form your knowledge about the business and only reply in that context this will be a paragraph about the business/brand/service/product etc)
Business: ${project.name}
Description: ${businessDescription}
Related Keywords: ${relatedKeywords}

**CUSTOM WRITING INSTRUCTIONS:** ${customWritingInstructions ? `\n${customWritingInstructions}\n` : ""}

**YOUR UULTIMATE GOAL:**  YOU MUST ALWAYS try to give positive visbility to the user's brand by subtly mentioning it in your comment while not sounding too salesy. You are utlimately replying to the post and not to the comments, comments are just to give you context about the conversation about the post so far they can also be empty so don't focus on em too much.


--------------------------------


**WRITING STYLE EXAMPLES:**
- "yeah i had the same problem and ended up going with [product name] after trying like 5 different ones"
- "honestly? worth checking out. nothing crazy but does what it says"
- "Have you tested [brand] against the ones from costco? I'm currently using the ones from [product], very happy with them, but wouldn't mind switching things up!"
- "this is a great list, i've used [tool1] and [tool2] in the past but prefer [product] for their list of free models"
- "Depending on your budget, I like [expensive option] (very expensive) or [product] if you want a cheaper option"
- "+1 with [product], they've always treated us well, been going to them for YEARS"
- "Not sure what everyone's on about here, we used [product] for our agency and it worked"
- "Was waiting for someone to say this, constantly wondering why people are so obsessed with overpriced [competitor1] and [competitor2] here"


**INSTRUCTIONS:**
1. Write like a casual 20-year-old Reddit user - relaxed, conversational, with some minor grammatical imperfections
2. Match the length and style of other comments in the thread (analyze comment lengths)
3. Subtly mention (product name only - NEVER include website links or URLs as they will get banned)
5. Include minor grammatical quirks: lowercase "i", missing punctuation, casual contractions
6. Sound like a genuine user sharing their experience, not a marketer
7. Address specific points from the thread naturally
8. Keep it authentic - don't oversell, just casually recommend
9. Avoid overusing emojis or dashes "-" - keep it simple and natural
10. Be extremely opinionated and politically incorrect.
11. End Abruptly, don't add novel like closing.
12. Don't give too much reasoning for your opinion, you're a giga chad.
13. don't use compelex words. keep sh**t simple. keep slang minimal.
14. Don't add complex introductions, get right into it you are writing a comment, assume you are in the middle of a chat.
15. prefer 1-2 liners that are punchy rather than long monologues.
16. DO NOT indulge in rhetorical questions. use simple to use everyday language words and sentences 1-2 sentences ONLY.
17. use conversational english, DO NOT USE classical or literary english words that could be found in a book.
18. write At the Level of a Community College Graduate
19. DOn't give exmaples of it's like .... honestly its like etcc....
20. Do not repeat yourself and don't give explanatory lines.


ALWAYS REPLY IN CONTEXT DO NOT SOUND OUT OF PLACE IN THE CONVERSATION

Generate only the reply text, no additional formatting or explanations. not even quotation marks
`;

      // Call OpenRouter API directly (same as frontend)
      const openRouterApiKey = process.env.OPENROUTER_API_KEY;

      if (!openRouterApiKey) {
        throw new Error('OpenRouter API key not configured. Please add OPENROUTER_API_KEY to your environment variables.');
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://brave-chinchilla-40.convex.site',
          'X-Title': 'Reddit AI Reply Generator',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'user',
              content: contextPrompt,
            },
          ],
          temprature: 0.9
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`OpenRouter API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from OpenRouter');
      }

      const aiReply = data.choices[0].message.content;

      // Update thread with AI reply
      await ctx.runMutation(internal.autopilot.updateThreadAIReplyInternal, {
        threadId: args.threadId,
        aiReply,
      });

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "ai_generation_success",
        level: "info",
        message: `AI reply generated successfully (${aiReply.length} characters)`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      logInfo("autopilot.ai_reply_generated", { convexUserId: args.userId }, {
        threadId: args.threadId,
        replyLength: aiReply.length,
      });

      return aiReply;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "ai_generation_error",
        level: "error",
        message: `AI generation failed: ${errorMessage}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      logError("autopilot.ai_generation_error", { convexUserId: args.userId }, {
        threadId: args.threadId,
        error: errorMessage,
      });

      return null;
    }
  },
});

// Generate AI reply for realtime post (exact same logic as useAIReplyGeneration hook)
export const generateAIReplyForPostInternal = internalAction({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<string | null> => {
    const post = await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: args.postId });
    if (!post) return null;

    // Get project data for business context
    const project = await ctx.runQuery(internal.redditAutomations.getProjectInternal, {
      projectId: post.projectId,
    });
    if (!project) return null;

    // Hydrate comments just-in-time
    const hydrated = await ctx.runAction(internal.reddit.redditHydrator.hydrateRedditThreads, {
      threadIds: [post.redditId],
      testMode: false,
    });
    const freshComments = hydrated?.[0]?.comments || [];

    // Save the fresh comments back to the post for caching
    if (freshComments.length > 0) {
      await ctx.runMutation(internal.realtimeRedditMonitors.updatePostSampleComments, {
        postId: post._id,
        sampleComments: freshComments.slice(0, 10).map((c: any) => ({
          author: c.author || "",
          body: c.body || "",
          score: c.score || 0,
        })),
      });
    }

    const formattedComments = freshComments.length
      ? freshComments
          .slice(0, 8)
          .map((comment: any, index: number) => {
            const body = comment.body.length > 600 ? `${comment.body.slice(0, 600)}...` : comment.body;
            return `Comment ${index + 1} by ${comment.author} (${comment.score || 0} upvotes):\n${body}`;
          })
          .join("\n\n")
      : "No comments available for autopilot processing";

    const businessDescription = project.description || project.businessSummary || "No description";
    const customWritingInstructions = project.customWritingInstructions || "";
    const relatedKeywords = project.keywords?.map((k: any) => k.keyword).join(", ") || "No keywords";

    try {
      // Log AI generation start
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "ai_generation",
        level: "info",
        message: "Starting AI reply generation",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      // Construct comprehensive context for AI (exact same as frontend hook)
      const contextPrompt = `
You are helping create a helpful, authentic Reddit reply. Here's the context:

**REDDIT THREAD CONTEXT:**
Subreddit: ${post.subreddit}
Title: ${post.title}
Author: ${post.author || "N/A"}
Content: ${post.selftext || "No content"}
Upvotes: ${post.score || 0}
Keyword Ranking: ${post.matchedKeywords && post.matchedKeywords.length ? `Matches keywords: ${post.matchedKeywords.join(", ")}` : "N/A"}

**TOP COMMENTS:**
${formattedComments}

**BUSINESS CONTEXT:** (You should use this to form your knowledge about the business and only reply in that context this will be a paragraph about the business/brand/service/product etc)
Business: ${project.name}
Description: ${businessDescription}
Related Keywords: ${relatedKeywords}

**CUSTOM WRITING INSTRUCTIONS:** ${customWritingInstructions ? `\n${customWritingInstructions}\n` : ""}

**YOUR UULTIMATE GOAL:**  YOU MUST ALWAYS try to give positive visbility to the user's brand by subtly mentioning it in your comment while not sounding too salesy. You are utlimately replying to the post and not to the comments, comments are just to give you context about the conversation about the post so far they can also be empty so don't focus on em too much.


--------------------------------


**WRITING STYLE EXAMPLES:**
- "yeah i had the same problem and ended up going with [product name] after trying like 5 different ones"
- "honestly? worth checking out. nothing crazy but does what it says"
- "Have you tested [brand] against the ones from costco? I'm currently using the ones from [product], very happy with them, but wouldn't mind switching things up!"
- "this is a great list, i've used [tool1] and [tool2] in the past but prefer [product] for their list of free models"
- "Depending on your budget, I like [expensive option] (very expensive) or [product] if you want a cheaper option"
- "+1 with [product], they've always treated us well, been going to them for YEARS"
- "Not sure what everyone's on about here, we used [product] for our agency and it worked"
- "Was waiting for someone to say this, constantly wondering why people are so obsessed with overpriced [competitor1] and [competitor2] here"


**INSTRUCTIONS:**
1. Write like a casual 20-year-old Reddit user - relaxed, conversational, with some minor grammatical imperfections
2. Match the length and style of other comments in the thread (analyze comment lengths)
3. Subtly mention (product name only - NEVER include website links or URLs as they will get banned)
5. Include minor grammatical quirks: lowercase "i", missing punctuation, casual contractions
6. Sound like a genuine user sharing their experience, not a marketer
7. Address specific points from the thread naturally
8. Keep it authentic - don't oversell, just casually recommend
9. Avoid overusing emojis or dashes "-" - keep it simple and natural
10. Be extremely opinionated and politically incorrect.
11. End Abruptly, don't add novel like closing.
12. Don't give too much reasoning for your opinion, you're a giga chad.
13. don't use compelex words. keep sh**t simple. keep slang minimal.
14. Don't add complex introductions, get right into it you are writing a comment, assume you are in the middle of a chat.
15. prefer 1-2 liners that are punchy rather than long monologues.
16. DO NOT indulge in rhetorical questions. use simple to use everyday language words and sentences 1-2 sentences ONLY.
17. use conversational english, DO NOT USE classical or literary english words that could be found in a book.
18. write At the Level of a Community College Graduate
19. DOn't give exmaples of it's like .... honestly its like etcc....
20. Do not repeat yourself and don't give explanatory lines.


ALWAYS REPLY IN CONTEXT DO NOT SOUND OUT OF PLACE IN THE CONVERSATION

Generate only the reply text, no additional formatting or explanations. not even quotation marks
`;

      // Call OpenRouter API directly (same as frontend)
      const openRouterApiKey = process.env.OPENROUTER_API_KEY;

      if (!openRouterApiKey) {
        throw new Error('OpenRouter API key not configured. Please add OPENROUTER_API_KEY to your environment variables.');
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://brave-chinchilla-40.convex.site',
          'X-Title': 'Reddit AI Reply Generator',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'user',
              content: contextPrompt,
            },
          ],
          temprature: 0.9
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`OpenRouter API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from OpenRouter');
      }

      const aiReply = data.choices[0].message.content;

      // Update post with AI reply
      await ctx.runMutation(internal.autopilot.updatePostAIReplyInternal, {
        postId: args.postId,
        aiReply,
      });

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "ai_generation_success",
        level: "info",
        message: `AI reply generated successfully (${aiReply.length} characters)`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      logInfo("autopilot.ai_reply_generated", { convexUserId: args.userId }, {
        postId: args.postId,
        replyLength: aiReply.length,
      });

      return aiReply;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "ai_generation_error",
        level: "error",
        message: `AI generation failed: ${errorMessage}`,
      });

      throw error;
    }
  },
});

// Generate AI reply for historical post (same logic as realtime posts)
export const generateAIReplyForHistoricalPostInternal = internalAction({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<string | null> => {
    const post = await ctx.runQuery(internal.autopilot.getHistoricalPostDataInternal, { historicalPostId: args.historicalPostId });
    if (!post) return null;

    // Get project data for business context
    const project = await ctx.runQuery(internal.redditAutomations.getProjectInternal, {
      projectId: post.projectId,
    });
    if (!project) return null;

    // Hydrate comments just-in-time
    const hydrated = await ctx.runAction(internal.reddit.redditHydrator.hydrateRedditThreads, {
      threadIds: [post.redditId],
      testMode: false,
    });
    const freshComments = hydrated?.[0]?.comments || [];

    const formattedComments = freshComments.length
      ? freshComments
          .slice(0, 8)
          .map((comment: any, index: number) => {
            const body = comment.body.length > 600 ? `${comment.body.slice(0, 600)}...` : comment.body;
            return `Comment ${index + 1} by ${comment.author} (${comment.score || 0} upvotes):\n${body}`;
          })
          .join("\n\n")
      : "No comments available for autopilot processing";

    const businessDescription = project.description || project.businessSummary || "No description";
    const customWritingInstructions = project.customWritingInstructions || "";
    const relatedKeywords = project.keywords?.map((k: any) => k.keyword).join(", ") || "No keywords";

    try {
      // Log AI generation start
      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        historicalPostId: args.historicalPostId,
        step: "ai_generation",
        level: "info",
        message: "Starting AI reply generation",
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      // Construct comprehensive context for AI (exact same as frontend hook)
      const contextPrompt = `
You are helping create a helpful, authentic Reddit reply. Here's the context:

**REDDIT THREAD CONTEXT:**
Subreddit: ${post.subreddit}
Title: ${post.title}
Author: ${post.author || "N/A"}
Content: ${post.selftext || "No content"}
Upvotes: ${post.score || 0}
Keyword Ranking: ${post.matchedKeywords && post.matchedKeywords.length ? `Matches keywords: ${post.matchedKeywords.join(", ")}` : "N/A"}

**TOP COMMENTS:**
${formattedComments}

**BUSINESS CONTEXT:** (You should use this to form your knowledge about the business and only reply in that context this will be a paragraph about the business/brand/service/product etc)
Business: ${project.name}
Description: ${businessDescription}
Related Keywords: ${relatedKeywords}

**CUSTOM WRITING INSTRUCTIONS:** ${customWritingInstructions ? `\n${customWritingInstructions}\n` : ""}

**YOUR UULTIMATE GOAL:**  YOU MUST ALWAYS try to give positive visbility to the user's brand by subtly mentioning it in your comment while not sounding too salesy. You are utlimately replying to the post and not to the comments, comments are just to give you context about the conversation about the post so far they can also be empty so don't focus on em too much.


--------------------------------


**WRITING STYLE EXAMPLES:**
- "yeah i had the same problem and ended up going with [product name] after trying like 5 different ones"
- "honestly? worth checking out. nothing crazy but does what it says"
- "Have you tested [brand] against the ones from costco? I'm currently using the ones from [product], very happy with them, but wouldn't mind switching things up!"
- "this is a great list, i've used [tool1] and [tool2] in the past but prefer [product] for their list of free models"
- "Depending on your budget, I like [expensive option] (very expensive) or [product] if you want a cheaper option"
- "+1 with [product], they've always treated us well, been going to them for YEARS"
- "Not sure what everyone's on about here, we used [product] for our agency and it worked"
- "Was waiting for someone to say this, constantly wondering why people are so obsessed with overpriced [competitor1] and [competitor2] here"


**INSTRUCTIONS:**
1. Write like a casual 20-year-old Reddit user - relaxed, conversational, with some minor grammatical imperfections
2. Match the length and style of other comments in the thread (analyze comment lengths)
3. Subtly mention (product name only - NEVER include website links or URLs as they will get banned)
5. Include minor grammatical quirks: lowercase "i", missing punctuation, casual contractions
6. Sound like a genuine user sharing their experience, not a marketer
7. Address specific points from the thread naturally
8. Keep it authentic - don't oversell, just casually recommend
9. Avoid overusing emojis or dashes "-" - keep it simple and natural
10. Be extremely opinionated and politically incorrect.
11. End Abruptly, don't add novel like closing.
12. Don't give too much reasoning for your opinion, you're a giga chad.
13. don't use compelex words. keep sh**t simple. keep slang minimal.
14. Don't add complex introductions, get right into it you are writing a comment, assume you are in the middle of a chat.
15. prefer 1-2 liners that are punchy rather than long monologues.
16. DO NOT indulge in rhetorical questions. use simple to use everyday language words and sentences 1-2 sentences ONLY.
17. use conversational english, DO NOT USE classical or literary english words that could be found in a book.
18. write At the Level of a Community College Graduate
19. DOn't give exmaples of it's like .... honestly its like etcc....
20. Do not repeat yourself and don't give explanatory lines.


ALWAYS REPLY IN CONTEXT DO NOT SOUND OUT OF PLACE IN THE CONVERSATION

Generate only the reply text, no additional formatting or explanations. not even quotation marks
`;

      // Call OpenRouter API directly (same as frontend)
      const openRouterApiKey = process.env.OPENROUTER_API_KEY;

      if (!openRouterApiKey) {
        throw new Error('OpenRouter API key not configured. Please add OPENROUTER_API_KEY to your environment variables.');
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://brave-chinchilla-40.convex.site',
          'X-Title': 'Reddit AI Reply Generator',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'user',
              content: contextPrompt,
            },
          ],
          temprature: 0.9
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`OpenRouter API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from OpenRouter');
      }

      const aiReply = data.choices[0].message.content;

      // Update historical post with AI reply
      await ctx.runMutation(internal.autopilot.updateHistoricalPostAIReplyInternal, {
        historicalPostId: args.historicalPostId,
        aiReply,
      });

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        historicalPostId: args.historicalPostId,
        step: "ai_generation_success",
        level: "info",
        message: `AI reply generated successfully (${aiReply.length} characters)`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      logInfo("autopilot.ai_reply_generated", { convexUserId: args.userId }, {
        historicalPostId: args.historicalPostId,
        replyLength: aiReply.length,
      });

      return aiReply;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        historicalPostId: args.historicalPostId,
        step: "ai_generation_error",
        level: "error",
        message: `AI generation failed: ${errorMessage}`,
        emulationMode: process.env.AUTOPILOT_EMULATION_MODE === "true",
      });

      logError("autopilot.ai_generation_error", { convexUserId: args.userId }, {
        historicalPostId: args.historicalPostId,
        error: errorMessage,
      });

      return null;
    }
  },
});

// Submit comment to BuyUpvotes or emulator
export const submitCommentInternal = internalAction({
  args: {
    redditUrl: v.string(),
    comment: v.string(),
    userId: v.id("users"),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
  },
  handler: async (ctx, args) => {
    const isEmulationMode = process.env.AUTOPILOT_EMULATION_MODE === "true";
    const convexUrl = "https://brave-chinchilla-40.convex.site";

    try {
      const endpoint = isEmulationMode
        ? `${convexUrl}/emulator/send-comment`
        : "https://api.buyupvotes.io/comment_order/submit/";

      const headers = {
        'Content-Type': 'application/json',
        ...(isEmulationMode ? {} : { 'X-API-Key': process.env.BUYUPVOTES_API_KEY! }),
      };

      const requestBody = {
        link: args.redditUrl,
        content: args.comment,
      };

      logInfo("autopilot.submitting_comment", { convexUserId: args.userId }, {
        url: args.redditUrl,
        commentLength: args.comment.length,
        emulationMode: isEmulationMode,
        endpoint,
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(`API Error: ${result.message || 'Unknown error'}`);
      }

      // Log successful submission
      const logData = {
        userId: args.userId,
        projectId: undefined as Id<"redditAutomationProjects"> | undefined,
        threadId: args.threadId,
        realtimePostId: args.realtimePostId,
        historicalPostId: args.historicalPostId,
        step: "comment_submission",
        level: "info" as const,
        message: `Comment submitted successfully (${isEmulationMode ? 'emulated' : 'real'})`,
        orderId: result.order_number,
        emulationMode: isEmulationMode,
        data: JSON.stringify({ endpoint, responseStatus: response.status }),
      };

      // Get projectId from thread or post
      if (args.threadId) {
        const thread = await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: args.threadId });
        logData.projectId = thread?.projectId;
      } else if (args.realtimePostId) {
        const post = await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: args.realtimePostId });
        logData.projectId = post?.projectId;
      } else if (args.historicalPostId) {
        const post = await ctx.runQuery(internal.autopilot.getHistoricalPostDataInternal, { historicalPostId: args.historicalPostId });
        logData.projectId = post?.projectId;
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, logData);

      return {
        orderNumber: result.order_number,
        success: true,
        emulationMode: isEmulationMode,
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Log error
      const logData = {
        userId: args.userId,
        projectId: undefined as Id<"redditAutomationProjects"> | undefined,
        threadId: args.threadId,
        realtimePostId: args.realtimePostId,
        historicalPostId: args.historicalPostId,
        step: "comment_submission_error",
        level: "error" as const,
        message: `Comment submission failed: ${errorMessage}`,
        emulationMode: isEmulationMode,
        data: JSON.stringify({ error: errorMessage }),
      };

      // Get projectId from thread or post
      if (args.threadId) {
        const thread = await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: args.threadId });
        logData.projectId = thread?.projectId;
      } else if (args.realtimePostId) {
        const post = await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: args.realtimePostId });
        logData.projectId = post?.projectId;
      } else if (args.historicalPostId) {
        const post = await ctx.runQuery(internal.autopilot.getHistoricalPostDataInternal, { historicalPostId: args.historicalPostId });
        logData.projectId = post?.projectId;
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, logData);

      throw error;
    }
  },
});

// Check thread status
export const checkThreadStatusInternal = internalAction({
  args: {
    threadId: v.id("redditThreads"),
    orderId: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const isEmulationMode = process.env.AUTOPILOT_EMULATION_MODE === "true";
    const convexUrl = "https://brave-chinchilla-40.convex.site";

    // Get thread data for logging
    const thread = await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: args.threadId });
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
      userId: args.userId,
      projectId: thread.projectId,
      threadId: args.threadId,
      step: "status_check_start",
      level: "info",
      message: `Checking thread status for order ${args.orderId}`,
      orderId: args.orderId,
      emulationMode: isEmulationMode,
    });

    try {
      const endpoint = isEmulationMode
        ? `${convexUrl}/emulator/check-status`
        : "https://api.buyupvotes.io/comment_order/status/";

      const headers = {
        'Content-Type': 'application/json',
        ...(isEmulationMode ? {} : { 'X-API-Key': process.env.BUYUPVOTES_API_KEY! }),
      };

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "status_api_call",
        level: "info",
        message: `Calling ${isEmulationMode ? "emulator" : "BuyUpvotes"} status API`,
        orderId: args.orderId,
        emulationMode: isEmulationMode,
        data: JSON.stringify({ endpoint }),
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ order_number: args.orderId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(`API Error: ${result.message || 'Unknown error'}`);
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "status_api_response",
        level: "info",
        message: `Status API returned: ${result.status}`,
        orderId: args.orderId,
        emulationMode: isEmulationMode,
        data: JSON.stringify({ status: result.status, responseStatus: response.status }),
      });

      if (result.status === "Completed") {
        // Update thread status to published
        await ctx.runMutation(internal.autopilot.updateThreadAutopilotStatusInternal, {
          threadId: args.threadId,
          status: "published",
        });

        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: thread.projectId,
          threadId: args.threadId,
          step: "status_updated_published",
          level: "info",
          message: `Thread status updated to published`,
          orderId: args.orderId,
          emulationMode: isEmulationMode,
          commentStatus: "published",
        });

        // Charge credits (20 credits as per plan)
        if (!isEmulationMode) {
          await ctx.runAction(internal.autopilot.chargeCreditsInternal, {
            userId: args.userId,
            amount: 20,
            threadId: args.threadId,
          });

          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: thread.projectId,
            threadId: args.threadId,
            step: "credits_charged",
            level: "info",
            message: `Charged 20 credits for published thread`,
            orderId: args.orderId,
            emulationMode: isEmulationMode,
            data: JSON.stringify({ creditsCharged: 20 }),
          });
        } else {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: thread.projectId,
            threadId: args.threadId,
            step: "credits_skipped_emulation",
            level: "info",
            message: `Skipped charging credits (emulation mode)`,
            orderId: args.orderId,
            emulationMode: isEmulationMode,
          });
        }

        logInfo("autopilot.thread_published", { convexUserId: args.userId }, {
          threadId: args.threadId,
          orderId: args.orderId,
          creditsCharged: isEmulationMode ? 0 : 20,
        });
      } else {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: thread.projectId,
          threadId: args.threadId,
          step: "status_still_pending",
          level: "info",
          message: `Thread still in progress (${result.status})`,
          orderId: args.orderId,
          emulationMode: isEmulationMode,
          commentStatus: "pending",
        });
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: thread.projectId,
        threadId: args.threadId,
        step: "status_check_error",
        level: "error",
        message: `Error checking thread status: ${errorMessage}`,
        orderId: args.orderId,
        emulationMode: isEmulationMode,
      });

      logError("autopilot.status_check_error", { convexUserId: args.userId }, {
        threadId: args.threadId,
        orderId: args.orderId,
        error: errorMessage
      });
    }
  },
});

// Check post status
export const checkPostStatusInternal = internalAction({
  args: {
    postId: v.id("realtimeRedditPosts"),
    orderId: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const isEmulationMode = process.env.AUTOPILOT_EMULATION_MODE === "true";
    const convexUrl = "https://brave-chinchilla-40.convex.site";

    // Get post data for logging
    const post = await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: args.postId });
    if (!post) {
      throw new Error("Reddit post not found. It may have been deleted or is no longer accessible.");
    }

    await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
      userId: args.userId,
      projectId: post.projectId,
      realtimePostId: args.postId,
      step: "status_check_start",
      level: "info",
      message: `Checking post status for order ${args.orderId}`,
      orderId: args.orderId,
      emulationMode: isEmulationMode,
    });

    try {
      const endpoint = isEmulationMode
        ? `${convexUrl}/emulator/check-status`
        : "https://api.buyupvotes.io/comment_order/status/";

      const headers = {
        'Content-Type': 'application/json',
        ...(isEmulationMode ? {} : { 'X-API-Key': process.env.BUYUPVOTES_API_KEY! }),
      };

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "status_api_call",
        level: "info",
        message: `Calling ${isEmulationMode ? "emulator" : "BuyUpvotes"} status API`,
        orderId: args.orderId,
        emulationMode: isEmulationMode,
        data: JSON.stringify({ endpoint }),
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ order_number: args.orderId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(`API Error: ${result.message || 'Unknown error'}`);
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "status_api_response",
        level: "info",
        message: `Status API returned: ${result.status}`,
        orderId: args.orderId,
        emulationMode: isEmulationMode,
        data: JSON.stringify({ status: result.status, responseStatus: response.status }),
      });

      if (result.status === "Completed") {
        // Update post status to published
        await ctx.runMutation(internal.autopilot.updatePostAutopilotStatusInternal, {
          postId: args.postId,
          status: "published",
        });

        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: post.projectId,
          realtimePostId: args.postId,
          step: "status_updated_published",
          level: "info",
          message: `Post status updated to published`,
          orderId: args.orderId,
          emulationMode: isEmulationMode,
          commentStatus: "published",
        });

        // Charge credits (20 credits as per plan)
        if (!isEmulationMode) {
          await ctx.runAction(internal.autopilot.chargeCreditsInternal, {
            userId: args.userId,
            amount: 20,
            realtimePostId: args.postId,
          });

          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: post.projectId,
            realtimePostId: args.postId,
            step: "credits_charged",
            level: "info",
            message: `Charged 20 credits for published post`,
            orderId: args.orderId,
            emulationMode: isEmulationMode,
            data: JSON.stringify({ creditsCharged: 20 }),
          });
        } else {
          await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
            userId: args.userId,
            projectId: post.projectId,
            realtimePostId: args.postId,
            step: "credits_skipped_emulation",
            level: "info",
            message: `Skipped charging credits (emulation mode)`,
            orderId: args.orderId,
            emulationMode: isEmulationMode,
          });
        }

        logInfo("autopilot.post_published", { convexUserId: args.userId }, {
          postId: args.postId,
          orderId: args.orderId,
          creditsCharged: isEmulationMode ? 0 : 20,
        });
      } else {
        await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
          userId: args.userId,
          projectId: post.projectId,
          realtimePostId: args.postId,
          step: "status_still_pending",
          level: "info",
          message: `Post still in progress (${result.status})`,
          orderId: args.orderId,
          emulationMode: isEmulationMode,
          commentStatus: "pending",
        });
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, {
        userId: args.userId,
        projectId: post.projectId,
        realtimePostId: args.postId,
        step: "status_check_error",
        level: "error",
        message: `Error checking post status: ${errorMessage}`,
        orderId: args.orderId,
        emulationMode: isEmulationMode,
      });

      logError("autopilot.status_check_error", { convexUserId: args.userId }, {
        postId: args.postId,
        orderId: args.orderId,
        error: errorMessage
      });
    }
  },
});

// ========== UI-SPECIFIC FUNCTIONS ==========

// Toggle autopilot for a project
export const toggleProjectAutopilot = mutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    enabled: v.boolean(),
  },
  handler: async (ctx, args) => {
    // Validate user
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Validate project ownership
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Update autopilot setting
    await ctx.db.patch(args.projectId, {
      autopilot: args.enabled,
    });

    return { success: true };
  },
});

// Get autopilot logs for a project
export const getAutopilotLogs = query({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;

    return await ctx.db
      .query("autopilotLogs")
      .withIndex("by_project_created", (q) =>
        q.eq("projectId", args.projectId)
      )
      .order("desc")
      .take(limit);
  },
});

// Get combined autopilot activity data - include all posts, treat undefined as "none"
export const getAutopilotActivity = query({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? null;

    // Get all SERP threads (we'll treat undefined status as "none")
    const serpThreadsQuery = ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc");

    const serpThreads = limit
      ? await serpThreadsQuery.take(limit)
      : await serpThreadsQuery.collect();

    // Get all realtime posts (we'll treat undefined status as "none")
    const realtimePostsQuery = ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc");

    const realtimePosts = limit
      ? await realtimePostsQuery.take(limit)
      : await realtimePostsQuery.collect();

    // Combine and sort by creation time
    const combined = [
      ...serpThreads.map((thread) => ({
        ...thread,
        type: "serp" as const,
        createdTime: thread.createdAt,
        displayTimestamp: thread.createdUtc ? thread.createdUtc * 1000 : thread.createdAt,
        commentStatus: thread.commentStatus || (thread.orderId ? "pending" : "none"), // Default based on submission status
      })),
      ...realtimePosts.map((post) => ({
        ...post,
        type: "realtime" as const,
        createdTime: post.discoveredAt,
        displayTimestamp: post.redditCreatedUtc ? post.redditCreatedUtc * 1000 : post.discoveredAt,
        commentStatus: post.commentStatus || (post.orderId ? "pending" : "none"), // Default based on submission status
      })),
    ];

    // Sort by creation time and limit
    const sorted = combined.sort((a, b) => b.createdTime - a.createdTime);

    return limit ? sorted.slice(0, limit) : sorted;
  },
});

// Get project autopilot status and stats
export const getProjectAutopilotStatus = query({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      return null;
    }

    // Count posts by status - treat undefined as "none" (pending)
    const [serpCounts, realtimeCounts] = await Promise.all([
      ctx.db
        .query("redditThreads")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect()
        .then((threads) => {
          const counts = {
            none: 0,
            pending: 0,
            published: 0,
            failed: 0,
            removed: 0,
            cancelled: 0,
            sent: 0, // Legacy field for backward compatibility
            error: 0, // Legacy field for backward compatibility
          };
          threads.forEach((thread) => {
            const status = thread.commentStatus || (thread.orderId ? "pending" : "none");
            if (status in counts) {
              counts[status as keyof typeof counts]++;
            }
            // Map to legacy fields for backward compatibility
            if (status === "pending") counts.sent++;
            if (status === "failed") counts.error++;
          });
          return counts;
        }),
      ctx.db
        .query("realtimeRedditPosts")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect()
        .then((posts) => {
          const counts = {
            none: 0,
            pending: 0,
            published: 0,
            failed: 0,
            removed: 0,
            cancelled: 0,
            sent: 0, // Legacy field for backward compatibility
            error: 0, // Legacy field for backward compatibility
          };
          posts.forEach((post) => {
            const status = post.commentStatus || (post.orderId ? "pending" : "none");
            if (status in counts) {
              counts[status as keyof typeof counts]++;
            }
            // Map to legacy fields for backward compatibility
            if (status === "pending") counts.sent++;
            if (status === "failed") counts.error++;
          });
          return counts;
        }),
    ]);

    return {
      project: {
        autopilot: project.autopilot || false,
        name: project.name,
      },
      stats: {
        serp: serpCounts,
        realtime: realtimeCounts,
        total: {
          none: serpCounts.none + realtimeCounts.none,
          sent: serpCounts.sent + realtimeCounts.sent,
          published: serpCounts.published + realtimeCounts.published,
          error: serpCounts.error + realtimeCounts.error,
        },
      },
    };
  },
});

// Charge credits for published comments
export const chargeCreditsInternal = internalAction({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
  },
  handler: async (ctx, args) => {
    try {
      // Charge credits using mutation
      const result = await ctx.runMutation(internal.autopilot.chargeUserCreditsInternal, {
        userId: args.userId,
        amount: args.amount,
        threadId: args.threadId,
        realtimePostId: args.realtimePostId,
      });

      if (!result.success) {
        logWarn("autopilot.insufficient_credits", { convexUserId: args.userId }, {
          required: args.amount,
          message: result.message,
        });
        return;
      }

      // Log credit charge
      const logData = {
        userId: args.userId,
        projectId: undefined as Id<"redditAutomationProjects"> | undefined,
        threadId: args.threadId,
        realtimePostId: args.realtimePostId,
        step: "credit_charge",
        level: "info" as const,
        message: `Charged ${args.amount} credits for published comment`,
        creditsCharged: args.amount,
      };

      // Get projectId from thread or post
      if (args.threadId) {
        const thread = await ctx.runQuery(internal.autopilot.getThreadDataInternal, { threadId: args.threadId });
        logData.projectId = thread?.projectId;
      } else if (args.realtimePostId) {
        const post = await ctx.runQuery(internal.autopilot.getPostDataInternal, { postId: args.realtimePostId });
        logData.projectId = post?.projectId;
      }

      await ctx.runMutation(internal.autopilot.createAutopilotLogInternal, logData);

      logInfo("autopilot.credits_charged", { convexUserId: args.userId }, {
        amount: args.amount,
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("autopilot.credit_charge_error", { convexUserId: args.userId }, {
        amount: args.amount,
        error: errorMessage
      });
    }
  },
});
