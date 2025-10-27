import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { realtimeRedditMonitorsTableFields, realtimeRedditPostsTableFields } from "./schema";
import type { Id } from "./_generated/dataModel";

// Create a new realtime Reddit monitor
export const createMonitor = mutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    name: realtimeRedditMonitorsTableFields.name,
    keywords: realtimeRedditMonitorsTableFields.keywords,
    subreddits: realtimeRedditMonitorsTableFields.subreddits,
    allowNsfw: v.optional(realtimeRedditMonitorsTableFields.allowNsfw),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Verify project exists and user owns it
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    if (project.userId !== args.userId) {
      throw new Error("Project not owned by user");
    }

    // Calculate next run time (15 minutes from now)
    const nextRunAt = Date.now() + 15 * 60 * 1000;

    // Create monitor
    const monitorId = await ctx.db.insert("realtimeRedditMonitors", {
      userId: args.userId,
      projectId: args.projectId,
      name: args.name,
      keywords: args.keywords,
      subreddits: args.subreddits,
      allowNsfw: args.allowNsfw || false,
      status: "active",
      nextRunAt,
      totalPostsFound: 0,
      totalCreditsCharged: 0,
      createdAt: Date.now(),
    });

    // Schedule the first run for this monitor
    await ctx.scheduler.runAt(nextRunAt, internal.realtimeRedditPolling.pollRedditForMonitor, {
      monitorId,
    });

    return monitorId;
  },
});

// Get monitors for a project
export const getProjectMonitors = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    return await ctx.db
      .query("realtimeRedditMonitors")
      .withIndex("by_user_project", (q) => q.eq("userId", args.userId).eq("projectId", args.projectId))
      .collect();
  },
});

// Get monitor by ID
export const getMonitor = query({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor) {
      return null;
    }

    // Verify user owns this monitor
    if (monitor.userId !== args.userId) {
      throw new Error("Monitor not owned by user");
    }

    return monitor;
  },
});

// Get posts found by a monitor
export const getMonitorPosts = query({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor || monitor.userId !== args.userId) {
      throw new Error("Monitor not found or not owned by user");
    }

    const posts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_monitor_discovered", (q) => q.eq("monitorId", args.monitorId))
      .order("desc")
      .take(args.limit || 50);

    return posts;
  },
});

// Get all posts for a project (from all monitors)
export const getProjectRealtimePosts = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const posts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_user_project", (q) => q.eq("userId", args.userId).eq("projectId", args.projectId))
      .order("desc")
      .take(args.limit || 50);

    return posts;
  },
});

// Update monitor status
export const updateMonitorStatus = mutation({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    userId: v.id("users"),
    status: realtimeRedditMonitorsTableFields.status,
  },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor || monitor.userId !== args.userId) {
      throw new Error("Monitor not found or not owned by user");
    }

    await ctx.db.patch(args.monitorId, {
      status: args.status,
      updatedAt: Date.now(),
    });
  },
});

// Update monitor details
export const updateMonitor = mutation({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    userId: v.id("users"),
    name: v.optional(realtimeRedditMonitorsTableFields.name),
    keywords: v.optional(realtimeRedditMonitorsTableFields.keywords),
    subreddits: v.optional(realtimeRedditMonitorsTableFields.subreddits),
    allowNsfw: v.optional(realtimeRedditMonitorsTableFields.allowNsfw),
  },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor || monitor.userId !== args.userId) {
      throw new Error("Monitor not found or not owned by user");
    }

    // Build update object with only provided fields
    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.name !== undefined) updateData.name = args.name;
    if (args.keywords !== undefined) updateData.keywords = args.keywords;
    if (args.subreddits !== undefined) updateData.subreddits = args.subreddits;
    if (args.allowNsfw !== undefined) updateData.allowNsfw = args.allowNsfw;

    await ctx.db.patch(args.monitorId, updateData);
  },
});

// Delete monitor
export const deleteMonitor = mutation({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor || monitor.userId !== args.userId) {
      throw new Error("Monitor not found or not owned by user");
    }

    // Delete all posts associated with this monitor
    const posts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_monitor", (q) => q.eq("monitorId", args.monitorId))
      .collect();

    for (const post of posts) {
      await ctx.db.delete(post._id);
    }

    // Delete the monitor
    await ctx.db.delete(args.monitorId);
  },
});

// Update post AI reply and reply status (reuse same pattern as SERP threads)
export const saveAIReply = mutation({
  args: {
    userId: v.id("users"),
    dataType: v.optional(v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"))),
    postId: v.optional(v.id("realtimeRedditPosts")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    // Support both old and new parameter names
    const postId = args.realtimePostId || args.postId;
    if (!postId) {
      throw new Error("Post ID is required");
    }

    const post = await ctx.db.get(postId);
    if (!post || post.userId !== args.userId) {
      throw new Error("Post not found or not owned by user");
    }

    await ctx.db.patch(postId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
    });
  },
});

// Mark post as replied
export const markAsReplied = mutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post || post.userId !== args.userId) {
      throw new Error("Post not found or not owned by user");
    }

    await ctx.db.patch(args.postId, {
      isReplied: true,
      repliedAt: Date.now(),
    });
  },
});

// Archive/unarchive post
export const togglePostArchive = mutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post || post.userId !== args.userId) {
      throw new Error("Post not found or not owned by user");
    }

    const isArchivedByUser = !post.isArchivedByUser;
    await ctx.db.patch(args.postId, {
      isArchivedByUser,
      archivedByUserAt: isArchivedByUser ? Date.now() : undefined,
    });
  },
});

// Internal function to record a new Reddit post found by monitoring
export const recordRedditPost = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    monitorId: v.id("realtimeRedditMonitors"),
    redditId: v.string(),
    url: v.string(),
    title: v.string(),
    selftext: v.optional(v.string()),
    subreddit: v.string(),
    subredditPrefixed: v.string(),
    author: v.string(),
    score: v.number(),
    upvoteRatio: v.optional(v.number()),
    numComments: v.number(),
    isLocked: v.optional(v.boolean()),
    isArchived: v.optional(v.boolean()),
    over18: v.optional(v.boolean()),
    matchedKeywords: v.array(v.string()),
    redditCreatedUtc: v.number(),
    creditsCharged: v.number(),
    sampleComments: v.optional(
      v.array(
        v.object({ author: v.string(), body: v.string(), score: v.number() })
      )
    ),
  },
  handler: async (ctx, args) => {
    // Check if we've already recorded this post for this monitor
    const existing = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .filter((q) => q.eq(q.field("monitorId"), args.monitorId))
      .first();

    if (existing) {
      // Post already exists for this monitor, skip
      return null;
    }

    // Create new post record
    const postId = await ctx.db.insert("realtimeRedditPosts", {
      userId: args.userId,
      projectId: args.projectId,
      monitorId: args.monitorId,
      redditId: args.redditId,
      url: args.url,
      title: args.title,
      selftext: args.selftext,
      subreddit: args.subreddit,
      subredditPrefixed: args.subredditPrefixed,
      author: args.author,
      score: args.score,
      upvoteRatio: args.upvoteRatio,
      numComments: args.numComments,
      isLocked: args.isLocked,
      isArchived: args.isArchived,
      over18: args.over18,
      matchedKeywords: args.matchedKeywords,
      redditCreatedUtc: args.redditCreatedUtc,
      discoveredAt: Date.now(),
      creditsCharged: args.creditsCharged,
      sampleComments: args.sampleComments,
    });

    // Update monitor stats
    const monitor = await ctx.db.get(args.monitorId);
    if (monitor) {
      await ctx.db.patch(args.monitorId, {
        totalPostsFound: (monitor.totalPostsFound || 0) + 1,
        totalCreditsCharged: (monitor.totalCreditsCharged || 0) + args.creditsCharged,
        lastRunAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    return postId;
  },
});

// Internal mutation to update cached sample comments for a realtime post
export const updatePostSampleComments = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    sampleComments: v.array(
      v.object({ author: v.string(), body: v.string(), score: v.number() })
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.postId, {
      sampleComments: args.sampleComments,
      updatedAt: Date.now(),
    });
  },
});

// Internal function to charge credits for realtime monitoring
export const chargeCreditsForPosts = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToCharge: v.number(),
    monitorId: v.optional(v.id("realtimeRedditMonitors")), // For ledger context
    monitorName: v.optional(v.string()), // For ledger description
    postCount: v.optional(v.number()), // For ledger description
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Check if user has enough credits
    if (args.creditsToCharge > user.currentCycleCreditsAvailable) {
      throw new Error(`Insufficient credits. Required: ${args.creditsToCharge}, Available: ${user.currentCycleCreditsAvailable}`);
    }

    // Calculate balance after deduction
    const balanceAfter = user.currentCycleCreditsAvailable - args.creditsToCharge;

    // Charge credits
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.creditsToCharge,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.creditsToCharge,
    });

    // Record transaction in credit ledger
    const { generateCreditDescription } = await import("./creditLedger");
    const description = generateCreditDescription("reddit_realtime_monitor", {
      monitorName: args.monitorName || "Monitor",
    });

    const metadata = args.monitorId ? JSON.stringify({
      monitorId: args.monitorId,
      monitorName: args.monitorName,
      postCount: args.postCount || 1,
      creditsPerPost: 10, // Standard rate
    }) : undefined;

    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.creditsToCharge,
      transactionType: "charge" as const,
      operation: "reddit_realtime_monitor",
      description,
      resourceId: args.monitorId,
      resourceType: "realtimeRedditMonitor",
      metadata,
      balanceAfter,
    });
  },
});

// Internal query to get monitor for polling (used by cron job)
export const getMonitorForPolling = internalQuery({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.monitorId);
  },
});

// Internal query to get active monitors due for run
export const getActiveMonitorsDueForRun = internalQuery({
  args: {
    currentTime: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("realtimeRedditMonitors")
      .withIndex("by_active_monitors", (q) =>
        q.eq("status", "active").lt("nextRunAt", args.currentTime)
      )
      .collect();
  },
});

// Internal mutation to update monitor next run time
export const updateMonitorNextRun = internalMutation({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    nextRunAt: v.number(),
    lastRunAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.monitorId, {
      nextRunAt: args.nextRunAt,
      lastRunAt: args.lastRunAt,
      updatedAt: Date.now(),
      errorMessage: undefined, // Clear any previous errors on successful run
    });
  },
});

// Internal mutation to update monitor with error message
export const updateMonitorError = internalMutation({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    errorMessage: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.monitorId, {
      errorMessage: args.errorMessage,
      updatedAt: Date.now(),
    });
  },
});
