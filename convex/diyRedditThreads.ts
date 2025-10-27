import { v } from "convex/values";
import { mutation, query, action, internalAction, internalQuery, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { diyRedditThreadsTableFields } from "./schema";
import {
  isThreadBodyUnavailable,
  isThreadCommentableIgnoringSubreddit,
} from "./reddit/threadAccessGuards";
import type { Doc, Id } from "./_generated/dataModel";

// Add a new DIY Reddit thread
export const addDiyThread = mutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    url: diyRedditThreadsTableFields.url,
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Validate project exists and belongs to user
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found. It may have been deleted.");
    }
    if (project.userId !== args.userId) {
      throw new Error("You don't have permission to access this project.");
    }

    // Check if URL already exists for this project
    const existing = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) => q.eq(q.field("url"), args.url))
      .first();

    if (existing) {
      // If the thread exists but is archived by user, unarchive it
      if (existing.isArchivedByUser) {
        await ctx.db.patch(existing._id, {
          isArchivedByUser: false,
          archivedByUserAt: undefined,
          updatedAt: Date.now(),
        });
        return existing._id;
      }

      // Check if thread is locked, archived, removed, or quarantined
      if (existing.isArchived) {
        throw new Error("This Reddit thread is archived and no longer accepts comments. Please choose a different thread.");
      }
      if (existing.isLocked) {
        throw new Error("This Reddit thread is locked and no longer accepts comments. Please choose a different thread.");
      }
      if (existing.isRemoved) {
        throw new Error("This Reddit thread has been removed by moderators. Please choose a different thread.");
      }
      if (existing.isQuarantined) {
        throw new Error("This Reddit thread is quarantined. Please choose a different thread.");
      }

      // Check if thread content has been deleted/removed
      const selftext = existing.selftext?.trim().toLowerCase();
      if (selftext === "[removed]" || selftext === "[deleted]") {
        throw new Error("This Reddit thread's content has been removed or deleted. Please choose a different thread.");
      }

      // If thread is still being loaded, let user know
      if (!existing.isHydrated) {
        throw new Error("This thread is still being loaded. Please wait a few seconds and try again.");
      }

      // Check if subreddit is restricted or requires special permissions
      if (existing.subredditType) {
        const normalized = existing.subredditType.toLowerCase();
        if (normalized === "restricted") {
          throw new Error("Cannot access this thread: Subreddit requires posting permissions");
        } else if (normalized === "private") {
          throw new Error("Cannot access this thread: Subreddit is private");
        } else if (normalized === "gold_only" || normalized === "gold_restricted") {
          throw new Error("Cannot access this thread: Subreddit requires Reddit Premium");
        } else if (normalized === "employees_only") {
          throw new Error("Cannot access this thread: Subreddit is employees only");
        }
      }

      // Thread exists and should be visible - ask user to refresh
      throw new Error("This thread has already been added to your project. Please refresh the page to see it.");
    }

    // Create DIY thread record
    const threadId = await ctx.db.insert("diyRedditThreads", {
      userId: args.userId,
      projectId: args.projectId,
      url: args.url,
      isHydrated: false,
      createdAt: Date.now(),
    });

    // Schedule hydration (fetch Reddit data)
    await ctx.scheduler.runAfter(
      1000, // 1 second delay
      internal.diyRedditThreads.hydrateDiyThread,
      {
        threadId: threadId,
      }
    );

    return threadId;
  },
});

// Get DIY threads for a project
export const getDiyThreads = query({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Validate project exists and belongs to user
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found. It may have been deleted.");
    }
    if (project.userId !== args.userId) {
      throw new Error("You don't have permission to access this project.");
    }

    // Get DIY threads for this project
    const threads = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_project_created", (q) =>
        q.eq("projectId", args.projectId)
      )
      .order("desc")
      .collect();

    return threads.filter(isThreadCommentableIgnoringSubreddit);
  },
});

// Save AI reply for DIY thread
export const saveDiyAIReply = mutation({
  args: {
    userId: v.id("users"),
    dataType: v.optional(v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"))),
    threadId: v.optional(v.id("diyRedditThreads")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Support both old and new parameter names
    const threadId = args.diyThreadId || args.threadId;
    if (!threadId) {
      throw new Error("Thread ID is required");
    }

    // Get thread and validate ownership
    const thread = await ctx.db.get(threadId);
    if (!thread) {
      throw new Error("Thread not found. It may have been deleted.");
    }
    if (thread.userId !== args.userId) {
      throw new Error("You don't have permission to access this thread.");
    }

    // Update thread with AI reply
    await ctx.db.patch(threadId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Mark DIY thread as replied
export const markDiyAsReplied = mutation({
  args: {
    threadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get thread and validate ownership
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Thread not found. It may have been deleted.");
    }
    if (thread.userId !== args.userId) {
      throw new Error("You don't have permission to access this thread.");
    }

    // Update thread status
    await ctx.db.patch(args.threadId, {
      isReplied: true,
      repliedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Toggle archive status for DIY thread
export const toggleDiyThreadArchive = mutation({
  args: {
    threadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
    isArchived: v.boolean(),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get thread and validate ownership
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Thread not found. It may have been deleted.");
    }
    if (thread.userId !== args.userId) {
      throw new Error("You don't have permission to access this thread.");
    }

    // Update archive status
    await ctx.db.patch(args.threadId, {
      isArchivedByUser: args.isArchived,
      archivedByUserAt: args.isArchived ? Date.now() : undefined,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Delete DIY thread
export const deleteDiyThread = mutation({
  args: {
    threadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get thread and validate ownership
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Thread not found. It may have been deleted.");
    }
    if (thread.userId !== args.userId) {
      throw new Error("You don't have permission to access this thread.");
    }

    // Delete the thread
    await ctx.db.delete(args.threadId);

    return { success: true };
  },
});

// Internal mutation: ensure a DIY thread exists for a published CrowdReply post task
export const ensureDiyThreadForPostTask = internalMutation({
  args: {
    postTaskId: v.id("crowdReplyPostTasks"),
  },
  handler: async (ctx, args) => {
    const postTask = await ctx.db.get(args.postTaskId);
    if (!postTask) {
      throw new Error("CrowdReply post task not found");
    }

    if (!postTask.publishedUrl) {
      return { success: false, reason: "Post not yet published" };
    }

    const publishedUrl = postTask.publishedUrl;

    // Attempt to find an existing DIY thread linked to this task
    let diyThread = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_post_task", (q) => q.eq("crowdReplyPostTaskId", args.postTaskId))
      .first();

    if (!diyThread) {
      // Fallback: try to find by URL for backwards compatibility
      diyThread = await ctx.db
        .query("diyRedditThreads")
        .withIndex("by_url", (q) => q.eq("url", publishedUrl))
        .filter((q) => q.eq(q.field("userId"), postTask.userId))
        .first();
    }

    const now = Date.now();
    const redditId = postTask.redditId ?? extractRedditIdFromUrl(publishedUrl);
    const subredditName = postTask.subredditName ?? normalizeSubredditFromUrl(publishedUrl);

    const hydrationPayload: Record<string, unknown> = {
      crowdReplyPostTaskId: args.postTaskId,
      url: publishedUrl,
      title: postTask.postTitle,
      selftext: postTask.content,
      subreddit: subredditName ?? undefined,
      subredditPrefixed: subredditName ? `r/${subredditName}` : undefined,
      score: postTask.currentScore ?? undefined,
      numComments: postTask.currentCommentCount ?? undefined,
      redditId: redditId ?? undefined,
      updatedAt: now,
      isHydrated: postTask.lastRedditDataFetch ? true : undefined,
    };

    let threadId: Id<"diyRedditThreads">;

    if (!diyThread) {
      threadId = await ctx.db.insert("diyRedditThreads", {
        userId: postTask.userId,
        projectId: postTask.projectId,
        url: postTask.publishedUrl,
        crowdReplyPostTaskId: args.postTaskId,
        title: postTask.postTitle,
        selftext: postTask.content,
        subreddit: subredditName ?? undefined,
        subredditPrefixed: subredditName ? `r/${subredditName}` : undefined,
        redditId: redditId ?? undefined,
        score: postTask.currentScore ?? undefined,
        numComments: postTask.currentCommentCount ?? undefined,
        isHydrated: false,
        createdAt: now,
        updatedAt: now,
      });

      // Schedule hydration to pull full Reddit thread + comments
      await ctx.scheduler.runAfter(1000, internal.diyRedditThreads.hydrateDiyThread, {
        threadId,
      });
    } else {
      threadId = diyThread._id;
      await ctx.db.patch(threadId, hydrationPayload);

      // If the thread hasn't been hydrated yet, queue hydration now that we have a live URL
      if (!diyThread.isHydrated) {
        await ctx.scheduler.runAfter(1000, internal.diyRedditThreads.hydrateDiyThread, {
          threadId,
        });
      }
    }

    return { success: true, threadId };
  },
});

/**
 * Get Reddit API access token using client credentials
 */
async function getRedditAccessToken(): Promise<string> {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  if (!clientId || !clientSecret) {
    throw new Error('Reddit API credentials not configured');
  }

  const credentials = btoa(`${clientId}:${clientSecret}`);
  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'User-Agent': userAgent,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Reddit token request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (!data.access_token) {
    throw new Error('No access token received from Reddit API');
  }

  return data.access_token;
}

// Internal action to hydrate DIY thread with Reddit data
export const hydrateDiyThread = internalAction({
  args: {
    threadId: v.id("diyRedditThreads"),
  },
  handler: async (ctx, args) => {
    // Get thread record
    const thread = await ctx.runQuery(internal.diyRedditThreads.getDiyThreadById, {
      threadId: args.threadId,
    });

    if (!thread || thread.isHydrated) {
      return; // Thread not found or already hydrated
    }

    try {
      // Extract Reddit ID from URL
      const redditId = extractRedditIdFromUrl(thread.url);
      if (!redditId) {
        throw new Error("Invalid Reddit URL. Expected format: https://www.reddit.com/r/subreddit/comments/abc123/");
      }

      // Get Reddit access token
      const accessToken = await getRedditAccessToken();
      const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

      // Fetch thread data from Reddit API
      const redditApiUrl = `https://oauth.reddit.com/api/info?id=t3_${redditId}`;
      const response = await fetch(redditApiUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'User-Agent': userAgent,
        },
      });

      if (!response.ok) {
        throw new Error(`Reddit API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.data || !data.data.children || data.data.children.length === 0) {
        throw new Error("Reddit thread not found or deleted");
      }

      const threadData = data.data.children[0].data;

      // Fetch comments for AI context
      let sampleComments: Array<{ author: string; body: string; score: number }> = [];
      try {
        const commentsUrl = `https://oauth.reddit.com/r/${threadData.subreddit}/comments/${redditId}?limit=10&sort=top`;
        const commentsResponse = await fetch(commentsUrl, {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'User-Agent': userAgent,
          },
        });

        if (commentsResponse.ok) {
          const commentsData = await commentsResponse.json();
          if (commentsData && commentsData.length > 1 && commentsData[1].data?.children) {
            sampleComments = commentsData[1].data.children
              .filter((comment: any) => comment.data?.body && comment.data?.author && comment.data.body !== '[deleted]' && comment.data.body !== '[removed]')
              .slice(0, 5) // Take top 5 comments
              .map((comment: any) => ({
                author: comment.data.author,
                body: comment.data.body,
                score: comment.data.score || 0,
              }));
          }
        }
      } catch (commentsError) {
        console.log("Failed to fetch comments, continuing without them:", commentsError);
        // Continue without comments - not a fatal error
      }

      // Update thread with fetched Reddit data
      await ctx.runMutation(internal.diyRedditThreads.updateDiyThreadHydration, {
        threadId: args.threadId,
        redditId,
        title: threadData.title,
        selftext: threadData.selftext || undefined,
        subreddit: threadData.subreddit,
        subredditPrefixed: threadData.subreddit_name_prefixed,
        subredditType: threadData.subreddit_type,
        author: threadData.author,
        score: threadData.score,
        upvoteRatio: threadData.upvote_ratio,
        numComments: threadData.num_comments,
        isLocked: threadData.locked,
        isArchived: threadData.archived,
        isRemoved:
          !!threadData.removed_by_category ||
          isThreadBodyUnavailable({ selftext: threadData.selftext }),
        isQuarantined: !!threadData.quarantine,
        over18: threadData.over_18,
        redditCreatedUtc: threadData.created_utc * 1000, // Convert to milliseconds
        sampleComments: sampleComments.length > 0 ? sampleComments : undefined,
        isHydrated: true,
        hydratedAt: Date.now(),
      });

    } catch (error) {
      // Log hydration error
      await ctx.runMutation(internal.diyRedditThreads.updateDiyThreadHydration, {
        threadId: args.threadId,
        hydrationError: error instanceof Error ? error.message : "Unknown error",
        isHydrated: false,
      });
    }
  },
});

// Internal query to get DIY thread by ID
export const getDiyThreadById = internalQuery({
  args: {
    threadId: v.id("diyRedditThreads"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.threadId);
  },
});

// Internal mutation to update DIY thread hydration
export const updateDiyThreadHydration = internalMutation({
  args: {
    threadId: v.id("diyRedditThreads"),
    redditId: v.optional(v.string()),
    title: v.optional(v.string()),
    selftext: v.optional(v.string()),
    subreddit: v.optional(v.string()),
    subredditPrefixed: v.optional(v.string()),
    author: v.optional(v.string()),
    subredditType: v.optional(v.string()),
    score: v.optional(v.number()),
    upvoteRatio: v.optional(v.number()),
    numComments: v.optional(v.number()),
    isLocked: v.optional(v.boolean()),
    isArchived: v.optional(v.boolean()),
    isRemoved: v.optional(v.boolean()),
    isQuarantined: v.optional(v.boolean()),
    over18: v.optional(v.boolean()),
    redditCreatedUtc: v.optional(v.number()),
    isHydrated: v.optional(v.boolean()),
    hydratedAt: v.optional(v.number()),
    hydrationError: v.optional(v.string()),
    sampleComments: v.optional(
      v.array(
        v.object({
          author: v.string(),
          body: v.string(),
          score: v.number(),
        }),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const { threadId, ...updateData } = args;

    await ctx.db.patch(threadId, {
      ...updateData,
      updatedAt: Date.now(),
    });
  },
});

// Helper function to extract Reddit thread ID from URL
function extractRedditIdFromUrl(url: string): string | null {
  try {
    // Reddit URL patterns:
    // https://www.reddit.com/r/subreddit/comments/thread_id/title/
    // https://reddit.com/r/subreddit/comments/thread_id/title/
    // https://old.reddit.com/r/subreddit/comments/thread_id/title/
    const match = url.match(/reddit\.com\/r\/[^\/]+\/comments\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function normalizeSubredditFromUrl(url: string): string | null {
  try {
    const match = url.match(/reddit\.com\/r\/([^\/]+)/i);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}
