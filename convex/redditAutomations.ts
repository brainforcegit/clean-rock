import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { redditAutomationProjectsTableFields, redditThreadsTableFields, redditCommentsTableFields } from "./schema";
import { isThreadCommentable } from "./reddit/threadAccessGuards";
import { openRouterBusinessDescriptionResearch } from "./utils/openrouter";
import { generateCreditDescription } from "./creditLedger";
import type { Doc, Id } from "./_generated/dataModel";

// Create a new Reddit automation project
export const createProject = mutation({
  args: {
    userId: v.id("users"), // User ID is passed from the frontend
    name: redditAutomationProjectsTableFields.name,
    description: v.optional(redditAutomationProjectsTableFields.description),
    keywordSource: redditAutomationProjectsTableFields.keywordSource,
    domains: v.optional(redditAutomationProjectsTableFields.domains),
    keywords: v.optional(redditAutomationProjectsTableFields.keywords),
    testMode: v.optional(redditAutomationProjectsTableFields.testMode),
    customWritingInstructions: v.optional(redditAutomationProjectsTableFields.customWritingInstructions),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Project creation is now free - credits are only charged when starting the scan
    const creditsRequired = 0; // No cost for project creation

    // Calculate total search volume from original keywords only
    const totalSearchVolume = args.keywords
      ?.filter(k => k.source !== "openrouter")
      ?.reduce((total, k) => total + k.searchVolume, 0) || 0;

    // Create project
    const projectId = await ctx.db.insert("redditAutomationProjects", {
      userId: args.userId,
      name: args.name,
      description: args.description,
      keywordSource: args.keywordSource,
      domains: args.domains,
      businessSummary: undefined,
      businessMetadata: undefined,
      keywords: args.keywords || [],
      totalSearchVolume,
      status: "pending",
      progress: 0,
      progressMessage: "🚀 Getting started...",
      totalRedditThreads: 0,
      totalComments: 0,
      testMode: args.testMode,
      customWritingInstructions: args.customWritingInstructions,
      createdAt: Date.now(),
    });

    // Log project creation
    const keywordCount = args.keywords?.length || 0;
    const domainCount = args.domains?.length || 0;

    await ctx.db.insert("redditAutomationLogs", {
      userId: args.userId,
      projectId: projectId,
      step: "project_creation",
      level: "info",
      message: `Project "${args.name}" created with ${args.keywordSource} keyword source`,
      data: JSON.stringify({
        domainCount,
        keywordCount,
        creditsCharged: creditsRequired,
        testMode: args.testMode,
      }),
      cost: creditsRequired,
      createdAt: Date.now(),
    });

    // Schedule Reddit discovery for all projects (test mode will generate test data)
    if (args.keywords && args.keywords.length > 0) {
      await ctx.scheduler.runAfter(
        5000, // 5 second delay
        internal.reddit.redditDiscoveryOrchestrator.startRedditDiscovery,
        {
          projectId: projectId,
          keywords: args.keywords.map(k => k.keyword),
        }
      );
    }

    return projectId;
  },
});

// Get user's Reddit automation projects
export const getUserProjects = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const projects = await ctx.db
      .query("redditAutomationProjects")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();

    return projects;
  },
});

// Get user's Reddit automation projects with enhanced metrics including median SERP rank
export const getUserProjectsWithMetrics = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const projects = await ctx.db
      .query("redditAutomationProjects")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();

    // Calculate median SERP rank and replied threads count for each project
    const projectsWithMetrics = await Promise.all(
      projects.map(async (project) => {
        // Get all SERP threads for this project
        const serpThreads = await ctx.db
          .query("redditThreads")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();

        // Get all realtime threads for this project
        const realtimePosts = await ctx.db
          .query("realtimeRedditPosts")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();

        // Get all DIY threads for this project
        const diyThreads = await ctx.db
          .query("diyRedditThreads")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();

        // Get all historical threads for this project
        const historicalPosts = await ctx.db
          .query("historicalRedditPosts")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();

        // Calculate dynamic total thread count from all 4 sources
        const totalRedditThreads = serpThreads.length + realtimePosts.length + diyThreads.length + historicalPosts.length;

        // Calculate median SERP ranking (only for SERP threads)
        let medianSerpRank = null;
        if (serpThreads.length > 0) {
          const rankings = serpThreads
            .map(thread => thread.serpPosition)
            .filter(pos => pos > 0)
            .sort((a, b) => a - b);

          if (rankings.length > 0) {
            const mid = Math.floor(rankings.length / 2);
            if (rankings.length % 2 === 0) {
              medianSerpRank = parseFloat(((rankings[mid - 1] + rankings[mid]) / 2).toFixed(1));
            } else {
              medianSerpRank = parseFloat(rankings[mid].toFixed(1));
            }
          }
        }

        // Count threads with replies across all sources
        const serpThreadsReplied = serpThreads.filter(thread => thread.isReplied).length;
        const realtimeThreadsReplied = realtimePosts.filter(post => post.isReplied).length;
        const diyThreadsReplied = diyThreads.filter(thread => thread.isReplied).length;
        const historicalThreadsReplied = historicalPosts.filter(post => post.isReplied).length;
        const threadsReplied = serpThreadsReplied + realtimeThreadsReplied + diyThreadsReplied + historicalThreadsReplied;

        return {
          ...project,
          totalRedditThreads, // Override with dynamic count from all 4 sources
          medianSerpRank,
          threadsReplied,
        };
      })
    );

    return projectsWithMetrics;
  },
});

// Internal query to get project (for use by orchestrator)
export const getProjectInternal = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});

// Get a specific project
export const getProject = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Verify ownership
    if (project.userId !== args.userId) {
      throw new Error("Not authorized to access this project");
    }

    return project;
  },
});

// Public query for share page - no auth required
export const getPublicRedditProject = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    try {
      const project = await ctx.db.get(args.projectId);
      if (!project) {
        return null;
      }

      // Get all SERP threads for this project to calculate stats
      const serpThreads = await ctx.db
        .query("redditThreads")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect();

      // Get all realtime threads for this project
      const realtimePosts = await ctx.db
        .query("realtimeRedditPosts")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect();

      // Get all DIY threads for this project
      const diyThreads = await ctx.db
        .query("diyRedditThreads")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect();

      // Get all historical threads for this project
      const historicalPosts = await ctx.db
        .query("historicalRedditPosts")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect();

      // Calculate dynamic total thread count from all 4 sources
      const totalRedditThreads = serpThreads.length + realtimePosts.length + diyThreads.length + historicalPosts.length;

      // Calculate median SERP ranking (only for SERP threads)
      let medianSerpRank = null;
      if (serpThreads.length > 0) {
        const rankings = serpThreads
          .map(thread => thread.serpPosition)
          .filter(pos => pos !== undefined && pos !== null && pos > 0)
          .sort((a, b) => a - b);

        if (rankings.length > 0) {
          const mid = Math.floor(rankings.length / 2);
          if (rankings.length % 2 === 0) {
            medianSerpRank = parseFloat(((rankings[mid - 1] + rankings[mid]) / 2).toFixed(1));
          } else {
            medianSerpRank = parseFloat(rankings[mid].toFixed(1));
          }
        }
      }

      // Calculate average SERP ranking (only for SERP threads)
      let averageSerpRank = null;
      if (serpThreads.length > 0) {
        const rankings = serpThreads
          .map(thread => thread.serpPosition)
          .filter(pos => pos !== undefined && pos !== null && pos > 0);

        if (rankings.length > 0) {
          averageSerpRank = parseFloat((rankings.reduce((sum, rank) => sum + rank, 0) / rankings.length).toFixed(1));
        }
      }

      // Count threads with replies across all sources
      const serpThreadsReplied = serpThreads.filter(thread => thread.isReplied).length;
      const realtimeThreadsReplied = realtimePosts.filter(post => post.isReplied).length;
      const diyThreadsReplied = diyThreads.filter(thread => thread.isReplied).length;
      const historicalThreadsReplied = historicalPosts.filter(post => post.isReplied).length;
      const threadsReplied = serpThreadsReplied + realtimeThreadsReplied + diyThreadsReplied + historicalThreadsReplied;

      // Calculate total estimated traffic if not already set
      let totalEstimatedTraffic = project.estimatedMonthlyTraffic || 0;
      if (!totalEstimatedTraffic) {
        const serpTraffic = serpThreads.reduce((sum, thread) => sum + (thread.estimatedTraffic || 0), 0);
        const historicalTraffic = historicalPosts.reduce((sum, post) => sum + (post.estimatedTraffic || 0), 0);
        totalEstimatedTraffic = serpTraffic + historicalTraffic;
      }

      return {
        _id: project._id,
        name: project.name,
        description: project.description,
        status: project.status,
        createdAt: project.createdAt,
        testMode: project.testMode,
        keywords: project.keywords || [],
        totalRedditThreads, // Now dynamically calculated from all 4 sources
        totalComments: project.totalComments || 0,
        totalSearchVolume: project.totalSearchVolume || 0,
        medianSerpRank,
        averageSerpRank,
        threadsReplied,
        estimatedMonthlyTraffic: totalEstimatedTraffic,
      };
    } catch (error) {
      console.error("Error in getPublicRedditProject:", error);
      throw error;
    }
  },
});

// Internal update project progress for use by orchestrator
export const updateProjectProgressInternal = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    status: v.optional(redditAutomationProjectsTableFields.status),
    progress: v.optional(redditAutomationProjectsTableFields.progress),
    progressMessage: v.optional(redditAutomationProjectsTableFields.progressMessage),
    businessSummary: v.optional(redditAutomationProjectsTableFields.businessSummary),
    businessMetadata: v.optional(redditAutomationProjectsTableFields.businessMetadata),
    keywords: v.optional(redditAutomationProjectsTableFields.keywords),
    totalRedditThreads: v.optional(redditAutomationProjectsTableFields.totalRedditThreads),
    totalComments: v.optional(redditAutomationProjectsTableFields.totalComments),
    estimatedMonthlyTraffic: v.optional(redditAutomationProjectsTableFields.estimatedMonthlyTraffic),
    errorMessage: v.optional(redditAutomationProjectsTableFields.errorMessage),
  },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Update project with provided fields
    const updateData: any = {};
    if (args.status !== undefined) updateData.status = args.status;
    if (args.progress !== undefined) updateData.progress = args.progress;
    if (args.progressMessage !== undefined) updateData.progressMessage = args.progressMessage;
    if (args.businessSummary !== undefined) updateData.businessSummary = args.businessSummary;
    if (args.businessMetadata !== undefined) updateData.businessMetadata = args.businessMetadata;
    if (args.keywords !== undefined) {
      updateData.keywords = args.keywords;
      // Recalculate total search volume when keywords are updated
      updateData.totalSearchVolume = args.keywords
        ?.filter(k => k.source !== "openrouter")
        ?.reduce((total, k) => total + k.searchVolume, 0) || 0;
    }
    if (args.totalRedditThreads !== undefined) updateData.totalRedditThreads = args.totalRedditThreads;
    if (args.totalComments !== undefined) updateData.totalComments = args.totalComments;
    if (args.estimatedMonthlyTraffic !== undefined) updateData.estimatedMonthlyTraffic = args.estimatedMonthlyTraffic;
    if (args.errorMessage !== undefined) updateData.errorMessage = args.errorMessage;

    // Set completion timestamp if status is completed
    if (args.status === "completed") {
      updateData.completedAt = Date.now();
    }

    await ctx.db.patch(args.projectId, updateData);

    return args.projectId;
  },
});

// Update project status and progress
export const updateProjectProgress = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    status: v.optional(redditAutomationProjectsTableFields.status),
    progress: v.optional(redditAutomationProjectsTableFields.progress),
    progressMessage: v.optional(redditAutomationProjectsTableFields.progressMessage),
    businessSummary: v.optional(redditAutomationProjectsTableFields.businessSummary),
    businessMetadata: v.optional(redditAutomationProjectsTableFields.businessMetadata),
    keywords: v.optional(redditAutomationProjectsTableFields.keywords),
    totalRedditThreads: v.optional(redditAutomationProjectsTableFields.totalRedditThreads),
    totalComments: v.optional(redditAutomationProjectsTableFields.totalComments),
    estimatedMonthlyTraffic: v.optional(redditAutomationProjectsTableFields.estimatedMonthlyTraffic),
    errorMessage: v.optional(redditAutomationProjectsTableFields.errorMessage),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Verify ownership
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", identity.email!))
      .first();

    if (!user || project.userId !== user._id) {
      throw new Error("Not authorized to update this project");
    }

    // Update project with provided fields
    const updateData: any = {};
    if (args.status !== undefined) updateData.status = args.status;
    if (args.progress !== undefined) updateData.progress = args.progress;
    if (args.progressMessage !== undefined) updateData.progressMessage = args.progressMessage;
    if (args.businessSummary !== undefined) updateData.businessSummary = args.businessSummary;
    if (args.businessMetadata !== undefined) updateData.businessMetadata = args.businessMetadata;
    if (args.keywords !== undefined) {
      updateData.keywords = args.keywords;
      // Recalculate total search volume when keywords are updated
      updateData.totalSearchVolume = args.keywords
        ?.filter(k => k.source !== "openrouter")
        ?.reduce((total, k) => total + k.searchVolume, 0) || 0;
    }
    if (args.totalRedditThreads !== undefined) updateData.totalRedditThreads = args.totalRedditThreads;
    if (args.totalComments !== undefined) updateData.totalComments = args.totalComments;
    if (args.estimatedMonthlyTraffic !== undefined) updateData.estimatedMonthlyTraffic = args.estimatedMonthlyTraffic;
    if (args.errorMessage !== undefined) updateData.errorMessage = args.errorMessage;

    // Set completion timestamp if status is completed
    if (args.status === "completed") {
      updateData.completedAt = Date.now();
    }

    await ctx.db.patch(args.projectId, updateData);

    return args.projectId;
  },
});

// Get project logs
export const getProjectLogs = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Verify ownership
    if (project.userId !== args.userId) {
      throw new Error("Not authorized to access this project");
    }

    const logs = await ctx.db
      .query("redditAutomationLogs")
      .withIndex("by_project_created", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(args.limit || 50);

    return logs;
  },
});

// Get Reddit threads for a project
export const getProjectThreads = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project to verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("Unauthorized access to project");
    }

    // Get all threads for this project (dedupe by redditId for safety)
    const rows = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    const seen = new Set<string>();
    const unique: Doc<"redditThreads">[] = [];
    for (const r of rows) {
      const key = r.redditId + "::" + r.projectId;
      if (!seen.has(key) && isThreadCommentable(r)) {
        seen.add(key);
        unique.push(r);
      }
    }
    return unique;
  },
});

// Get comments for a Reddit thread
export const getThreadComments = query({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get thread to verify user access
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    if (thread.userId !== args.userId) {
      throw new Error("Unauthorized access to thread");
    }

    // Get all comments for this thread from database
    return await ctx.db
      .query("redditComments")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .order("asc")
      .collect();
  },
});

// Fetch ALL comments from Reddit API for a specific thread
export const fetchAllThreadComments = action({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<void> => {
    // Verify user access via internal query
    const hasAccess = await ctx.runQuery(internal.redditAutomations.verifyThreadAccess, {
      threadId: args.threadId,
      userId: args.userId,
    });

    if (!hasAccess) {
      throw new Error("Unauthorized access to thread");
    }

    // Get thread details
    const thread: any = await ctx.runQuery(internal.redditAutomations.getThreadForFetch, {
      threadId: args.threadId,
    });

    if (!thread || !thread.redditId) {
      throw new Error("Thread not found or missing Reddit ID");
    }

    // Fetch all comments from Reddit API
    const token = await getRedditAccessToken();
    const allComments: any[] = await fetchAllRedditComments(thread.redditId, token);

    // Store comments in database
    await ctx.runMutation(internal.redditAutomations.storeThreadComments, {
      threadId: args.threadId,
      comments: allComments,
    });
  },
});

// Internal query to verify thread access
export const verifyThreadAccess = internalQuery({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const thread = await ctx.db.get(args.threadId);
    if (!thread) return false;

    return thread.userId === args.userId;
  },
});

// Internal query to get thread for fetching
export const getThreadForFetch = internalQuery({
  args: {
    threadId: v.id("redditThreads"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.threadId);
  },
});

// Internal mutation to store fetched comments
export const storeThreadComments = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    comments: v.array(v.object({
      redditId: v.string(),
      parentId: v.union(v.string(), v.null()),
      linkId: v.string(),
      body: v.string(),
      bodyHtml: v.string(),
      author: v.string(),
      authorFullname: v.string(),
      score: v.number(),
      ups: v.number(),
      downs: v.number(),
      controversiality: v.number(),
      depth: v.number(),
      isSubmitter: v.boolean(),
      isEdited: v.boolean(),
      created: v.number(),
    })),
  },
  handler: async (ctx, args) => {
    // Get thread to get userId and projectId
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    // Delete existing comments for this thread
    const existingComments = await ctx.db
      .query("redditComments")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .collect();

    for (const comment of existingComments) {
      await ctx.db.delete(comment._id);
    }

    // Insert new comments
    for (const comment of args.comments) {
      await ctx.db.insert("redditComments", {
        userId: thread.userId,
        projectId: thread.projectId,
        dataType: "serp" as const,
        threadId: args.threadId,
        realtimePostId: undefined,
        diyThreadId: undefined,
        redditId: comment.redditId,
        parentId: comment.parentId || undefined,
        linkId: comment.linkId,
        body: comment.body,
        bodyHtml: comment.bodyHtml,
        author: comment.author,
        authorFullname: comment.authorFullname,
        score: comment.score,
        ups: comment.ups,
        downs: comment.downs,
        controversiality: comment.controversiality,
        depth: comment.depth,
        isSubmitter: comment.isSubmitter,
        isEdited: comment.isEdited,
        createdUtc: comment.created, // Old function returns 'created', not 'createdUtc'
        createdAt: Date.now(),
      });
    }
  },
});

// Helper function to get Reddit access token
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
  return data.access_token;
}

// Helper function to fetch ALL comments from Reddit API
async function fetchAllRedditComments(redditThreadId: string, token: string): Promise<any[]> {
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  // Fetch with depth and limit parameters to get more comments
  // Reddit API: ?depth=10 gets nested comments, ?limit=500 gets more top-level
  const response = await fetch(
    `https://oauth.reddit.com/comments/${redditThreadId}.json?depth=10&limit=500&showmore=true&sort=top`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'User-Agent': userAgent,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Reddit API request failed: ${response.status}`);
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length < 2) {
    return [];
  }

  const commentsListing = data[1];
  const allComments: any[] = [];

  // Recursively parse all comments
  function parseCommentTree(commentItem: any, depth: number) {
    if (!commentItem || commentItem.kind !== 't1' || !commentItem.data) {
      return;
    }

    const commentData = commentItem.data;

    // Skip deleted/removed comments
    if (commentData.body === '[deleted]' || commentData.body === '[removed]') {
      return;
    }

    allComments.push({
      redditId: commentData.id,
      parentId: commentData.parent_id || null,
      linkId: commentData.link_id || '',
      body: commentData.body || '',
      bodyHtml: commentData.body_html || '',
      author: commentData.author || '',
      authorFullname: commentData.author_fullname || '',
      score: commentData.score || 0,
      ups: commentData.ups || 0,
      downs: commentData.downs || 0,
      controversiality: commentData.controversiality || 0,
      depth: depth,
      isSubmitter: commentData.is_submitter || false,
      isEdited: !!commentData.edited,
      isRemoved: commentData.body === '[removed]',
      isStickied: commentData.stickied || false,
      createdUtc: (commentData.created_utc || 0) * 1000,
      editedUtc: commentData.edited && typeof commentData.edited === 'number' ? commentData.edited * 1000 : undefined,
    });

    // Recursively parse replies
    const replies = commentData.replies?.data?.children || [];
    replies.forEach((reply: any) => {
      parseCommentTree(reply, depth + 1);
    });
  }

  // Parse all top-level comments and their trees
  const commentChildren = commentsListing?.data?.children || [];
  commentChildren.forEach((commentItem: any) => {
    parseCommentTree(commentItem, 0);
  });

  return allComments;
}

// Trigger a rescan for a project
export const rescanProject = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project to verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("Unauthorized access to project");
    }

    // Fixed credit cost per rescan (same as initial scan)
    const CREDITS_PER_SCAN = 500;
    const creditsRequired = project.testMode ? 0 : CREDITS_PER_SCAN;

    // Check if user has enough credits (only for non-test mode)
    if (!project.testMode && creditsRequired > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${creditsRequired}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Deduct credits if not in test mode
    if (!project.testMode && creditsRequired > 0) {
      const balanceAfter = user.currentCycleCreditsAvailable - creditsRequired;

      await ctx.db.patch(user._id, {
        currentCycleCreditsAvailable: balanceAfter,
        currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
        lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + creditsRequired,
      });

      // Record transaction in credit ledger
      const description = generateCreditDescription("reddit_automation_rescan", {});

      const metadata = JSON.stringify({
        projectId: args.projectId,
        projectName: project.name,
        keywordCount: project.keywords?.length || 0,
        scanType: "rescan",
      });

      await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
        userId: args.userId,
        amount: -creditsRequired,
        transactionType: "charge" as const,
        operation: "reddit_automation_rescan",
        description,
        resourceId: args.projectId,
        resourceType: "redditAutomationProject",
        metadata,
        balanceAfter,
      });
    }

    // Reset project status for new scan (keep keywords unchanged)
    // Set status to "pending" to show loading state with "clearing" phase
    await ctx.db.patch(args.projectId, {
      status: "pending",
      progress: 10,
      progressMessage: "🧹 Clearing previous results...",
      totalRedditThreads: 0,
      totalComments: 0,
      estimatedMonthlyTraffic: 0,
      errorMessage: undefined,
    });

    // Log the rescan initiation
    const keywordCount = project.keywords?.length || 0;

    await ctx.db.insert("redditAutomationLogs", {
      userId: args.userId,
      projectId: args.projectId,
      step: "rescan_clearing_old_data",
      level: "info",
      message: `Clearing previous results for rescan of "${project.name}"`,
      data: JSON.stringify({
        keywordCount,
        creditsCharged: creditsRequired,
        testMode: project.testMode,
      }),
      cost: 0, // Clearing is not a separate cost
      createdAt: Date.now(),
    });

    // Schedule paginated deletion to avoid read limits
    // Clear existing threads, comments, and logs via background action
    await ctx.scheduler.runAfter(
      500, // 500ms delay to allow log to persist
      internal.redditAutomations.clearProjectData,
      {
        projectId: args.projectId,
      }
    );

    // Schedule new Reddit discovery
    if (project.keywords && project.keywords.length > 0) {
      await ctx.scheduler.runAfter(
        2000, // 2 second delay
        internal.reddit.redditDiscoveryOrchestrator.startRedditDiscovery,
        {
          projectId: args.projectId,
          keywords: project.keywords.map(k => k.keyword), // Process ALL keywords for rescan
        }
      );
    }

    return { success: true, creditsCharged: creditsRequired };
  },
});

/**
 * Internal Action: Clear project data (threads, comments, logs) in batches
 * Ultra-Optimized: Uses bulk mutations to delete items in large batches
 * This reduces transaction overhead and speeds up deletion by 10-20x
 */
export const clearProjectData = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const BATCH_SIZE = 500; // Larger batch size for bulk operations
    let deletedThreads = 0;
    let deletedComments = 0;
    let deletedLogs = 0;

    // Step 1: Collect all thread IDs for this project
    const allThreads = await ctx.runQuery(internal.redditAutomations.getAllThreadsForProject, {
      projectId: args.projectId,
    });
    const allThreadIds = allThreads.map((t) => t._id);

    // Step 2: Collect and delete all comments in bulk batches
    // Process threads in parallel to collect comment IDs faster
    const commentIdBatches = await Promise.all(
      allThreadIds.map(async (threadId) => {
        const comments = await ctx.runQuery(internal.redditAutomations.getCommentBatch, {
          threadId,
          limit: 10000, // Get all comments for this thread at once
        });
        return comments.map((c) => c._id);
      })
    );

    // Flatten and batch comment IDs
    const allCommentIds = commentIdBatches.flat();

    // Delete comments in bulk batches
    for (let i = 0; i < allCommentIds.length; i += BATCH_SIZE) {
      const commentBatch = allCommentIds.slice(i, i + BATCH_SIZE);
      await ctx.runMutation(internal.redditAutomations.bulkDeleteComments, {
        commentIds: commentBatch,
      });
      deletedComments += commentBatch.length;
    }

    // Step 3: Delete all threads in bulk batches
    for (let i = 0; i < allThreadIds.length; i += BATCH_SIZE) {
      const threadBatch = allThreadIds.slice(i, i + BATCH_SIZE);
      await ctx.runMutation(internal.redditAutomations.bulkDeleteThreads, {
        threadIds: threadBatch,
      });
      deletedThreads += threadBatch.length;
    }

    // Step 4: Collect and delete all logs in bulk batches
    const allLogIds = [];
    while (true) {
      const logsBatch = await ctx.runQuery(internal.redditAutomations.getLogBatch, {
        projectId: args.projectId,
        limit: 1000,
      });

      if (logsBatch.length === 0) break;

      allLogIds.push(...logsBatch.map((log) => log._id));

      if (logsBatch.length < 1000) break;
    }

    // Delete logs in bulk batches
    for (let i = 0; i < allLogIds.length; i += BATCH_SIZE) {
      const logBatch = allLogIds.slice(i, i + BATCH_SIZE);
      await ctx.runMutation(internal.redditAutomations.bulkDeleteLogs, {
        logIds: logBatch,
      });
      deletedLogs += logBatch.length;
    }

    console.log(`✅ Cleared project data: ${deletedThreads} threads, ${deletedComments} comments, ${deletedLogs} logs`);
  },
});

/**
 * Internal Query: Get all threads for a project at once
 */
export const getAllThreadsForProject = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

/**
 * Internal Query: Get batch of comments for deletion
 */
export const getCommentBatch = internalQuery({
  args: {
    threadId: v.id("redditThreads"),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("redditComments")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .take(args.limit);
  },
});

/**
 * Internal Query: Get batch of logs for deletion
 */
export const getLogBatch = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("redditAutomationLogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(args.limit);
  },
});

/**
 * Internal Mutation: Delete a single thread
 */
export const deleteThread = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.threadId);
  },
});

/**
 * Internal Mutation: Delete a single comment
 */
export const deleteComment = internalMutation({
  args: {
    commentId: v.id("redditComments"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.commentId);
  },
});

/**
 * Internal Mutation: Delete a single log
 */
export const deleteLog = internalMutation({
  args: {
    logId: v.id("redditAutomationLogs"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.logId);
  },
});

/**
 * Internal Mutation: Bulk delete threads
 * Deletes multiple threads in a single transaction for better performance
 */
export const bulkDeleteThreads = internalMutation({
  args: {
    threadIds: v.array(v.id("redditThreads")),
  },
  handler: async (ctx, args) => {
    await Promise.all(
      args.threadIds.map((threadId) => ctx.db.delete(threadId))
    );
  },
});

/**
 * Internal Mutation: Bulk delete comments
 * Deletes multiple comments in a single transaction for better performance
 */
export const bulkDeleteComments = internalMutation({
  args: {
    commentIds: v.array(v.id("redditComments")),
  },
  handler: async (ctx, args) => {
    await Promise.all(
      args.commentIds.map((commentId) => ctx.db.delete(commentId))
    );
  },
});

/**
 * Internal Mutation: Bulk delete logs
 * Deletes multiple logs in a single transaction for better performance
 */
export const bulkDeleteLogs = internalMutation({
  args: {
    logIds: v.array(v.id("redditAutomationLogs")),
  },
  handler: async (ctx, args) => {
    await Promise.all(
      args.logIds.map((logId) => ctx.db.delete(logId))
    );
  },
});

// Update business description and custom writing instructions for a project
export const updateBusinessDescription = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    description: v.string(),
    customWritingInstructions: v.optional(redditAutomationProjectsTableFields.customWritingInstructions),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project and verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    // Update the project description and custom writing instructions
    // IMPORTANT: Only update customWritingInstructions if provided; do not overwrite with empty when omitted
    const patch: any = { description: args.description };
    if (args.customWritingInstructions !== undefined) {
      patch.customWritingInstructions = args.customWritingInstructions;
    }
    await ctx.db.patch(args.projectId, patch);

    return { success: true };
  },
});

// Update project settings (name, description, and custom writing instructions)
export const updateProjectSettings = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    name: redditAutomationProjectsTableFields.name,
    description: v.string(),
    customWritingInstructions: v.optional(redditAutomationProjectsTableFields.customWritingInstructions),
    autopilot: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project and verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    // Update the project name, description, custom writing instructions, and autopilot
    const projectPatch: any = {
      name: args.name,
      description: args.description,
    };
    if (args.customWritingInstructions !== undefined) {
      projectPatch.customWritingInstructions = args.customWritingInstructions;
    }
    if (args.autopilot !== undefined) {
      projectPatch.autopilot = args.autopilot;
    }
    await ctx.db.patch(args.projectId, projectPatch);

    return { success: true };
  },
});

// Toggle pause status for a project
export const toggleProjectPause = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project and verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    // Toggle pause status
    const newStatus = project.status === "paused" ? "completed" : "paused";
    await ctx.db.patch(args.projectId, { status: newStatus });

    return { success: true, status: newStatus };
  },
});

// Update project keywords
export const updateProjectKeywords = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project and verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    // Convert string keywords to keyword objects (preserve search volume of 0)
    const keywordObjects = args.keywords.map(keyword => ({
      keyword: keyword.trim(),
      searchVolume: 0,
      source: "original" as const,
    }));

    // Update keywords
    await ctx.db.patch(args.projectId, {
      keywords: keywordObjects,
      totalSearchVolume: 0, // Reset search volume for manual entries
    });

    return { success: true };
  },
});

// Archive/unarchive a Reddit thread
export const toggleThreadArchive = mutation({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
    isArchived: v.boolean(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get thread and verify ownership
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    if (thread.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    // Update the thread archive status
    await ctx.db.patch(args.threadId, {
      isArchivedByUser: args.isArchived,
      archivedByUserAt: args.isArchived ? Date.now() : undefined,
    });

    return { success: true };
  },
});

// Charge credits for AI reply generation
export const chargeAIReplyCredits = mutation({
  args: {
    userId: v.id("users"),
    creditsToCharge: v.number(),
    testMode: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Skip charging in test mode
    if (args.testMode) {
      return { success: true, creditsCharged: 0 };
    }

    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Check if user has enough credits
    if (args.creditsToCharge > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${args.creditsToCharge}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Deduct credits
    const balanceAfter = user.currentCycleCreditsAvailable - args.creditsToCharge;

    await ctx.db.patch(user._id, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.creditsToCharge,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.creditsToCharge,
      updatedAt: Date.now(),
    });

    // Record transaction in credit ledger
    const description = generateCreditDescription("ai_reply_generation", {});

    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.creditsToCharge,
      transactionType: "charge" as const,
      operation: "ai_reply_generation",
      description,
      resourceType: "redditAutomationAIReply",
      balanceAfter,
    });

    return { success: true, creditsCharged: args.creditsToCharge };
  },
});

// Delete a project
export const deleteProject = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Verify ownership
    if (project.userId !== args.userId) {
      throw new Error("Not authorized to delete this project");
    }

    // Simply delete the project - related data will be cleaned up by background task
    await ctx.db.delete(args.projectId);

    // Schedule background cleanup of related data
    await ctx.scheduler.runAfter(
      1000, // 1 second delay
      internal.redditAutomations.cleanupProjectData,
      {
        projectId: args.projectId,
      }
    );

    return { success: true };
  },
});

// Background cleanup of project-related data
export const cleanupProjectData = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    // Clean up comments
    await ctx.runMutation(internal.redditAutomations.deleteProjectComments, {
      projectId: args.projectId,
    });

    // Clean up threads
    await ctx.runMutation(internal.redditAutomations.deleteProjectThreads, {
      projectId: args.projectId,
    });

    // Clean up logs
    await ctx.runMutation(internal.redditAutomations.deleteProjectLogs, {
      projectId: args.projectId,
    });
  },
});

// Internal mutations for cleanup (these avoid the read limit by using smaller batches)
export const deleteProjectComments = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("redditComments")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(50); // Smaller batch

    for (const comment of comments) {
      await ctx.db.delete(comment._id);
    }

    // If there are more comments, schedule another cleanup
    if (comments.length === 50) {
      await ctx.scheduler.runAfter(
        1000,
        internal.redditAutomations.deleteProjectComments,
        { projectId: args.projectId }
      );
    }
  },
});

export const deleteProjectThreads = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const threads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(50); // Smaller batch

    for (const thread of threads) {
      await ctx.db.delete(thread._id);
    }

    // If there are more threads, schedule another cleanup
    if (threads.length === 50) {
      await ctx.scheduler.runAfter(
        1000,
        internal.redditAutomations.deleteProjectThreads,
        { projectId: args.projectId }
      );
    }
  },
});

export const deleteProjectLogs = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const logs = await ctx.db
      .query("redditAutomationLogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(50); // Smaller batch

    for (const log of logs) {
      await ctx.db.delete(log._id);
    }

    // If there are more logs, schedule another cleanup
    if (logs.length === 50) {
      await ctx.scheduler.runAfter(
        1000,
        internal.redditAutomations.deleteProjectLogs,
        { projectId: args.projectId }
      );
    }
  },
});

// Internal mutations for Reddit discovery
export const createRedditThread = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    keyword: v.string(),
    serpPosition: v.number(),
    serpSnippet: v.string(),
    threadData: v.object({
      threadId: v.string(),
      url: v.string(),
      title: v.string(),
      selftext: v.string(),
      selftextHtml: v.string(),
      subreddit: v.string(),
      subredditPrefixed: v.string(),
      subredditSubscribers: v.number(),
      subredditType: v.optional(v.string()),
      author: v.string(),
      authorFullname: v.string(),
      score: v.number(),
      upvoteRatio: v.number(),
      numComments: v.number(),
      created: v.number(),
      isOver18: v.boolean(),
      isLocked: v.boolean(),
      isArchived: v.boolean(),
      isQuarantined: v.optional(v.boolean()),
      isRemoved: v.boolean(),
    }),
    estimatedTraffic: v.optional(v.number()),
  },
  handler: async (ctx, { projectId, keyword, serpPosition, serpSnippet, threadData, estimatedTraffic }) => {
    const project = await ctx.db.get(projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    // Upsert: avoid duplicates per (projectId, redditId)
    const existing = await ctx.db
      .query("redditThreads")
      .withIndex("by_reddit_id", q => q.eq("redditId", threadData.threadId))
      .collect();

    const already = existing.find(t => t.projectId === projectId);
    if (already) {
      await ctx.db.patch(already._id, {
        serpPosition,
        serpSnippet,
        score: threadData.score,
        numComments: threadData.numComments,
        isLocked: threadData.isLocked,
        isArchived: threadData.isArchived,
        isRemoved: threadData.isRemoved,
        isQuarantined: threadData.isQuarantined,
        subredditType: threadData.subredditType,
        estimatedTraffic: estimatedTraffic ?? already.estimatedTraffic ?? 0,
        updatedAt: Date.now(),
      });
      return already._id;
    }

    const newThreadId = await ctx.db.insert("redditThreads", {
      userId: project.userId,
      projectId: projectId,
      keyword: keyword,
      serpPosition: serpPosition,
      serpSnippet: serpSnippet,
      redditId: threadData.threadId,
      url: threadData.url,
      title: threadData.title,
      selftext: threadData.selftext,
      selftextHtml: threadData.selftextHtml,
      subreddit: threadData.subreddit,
      subredditPrefixed: threadData.subredditPrefixed,
      subredditType: threadData.subredditType,
      subredditSubscribers: threadData.subredditSubscribers,
      author: threadData.author,
      authorFullname: threadData.authorFullname,
      score: threadData.score,
      upvoteRatio: threadData.upvoteRatio,
      numComments: threadData.numComments,
      estimatedTraffic: estimatedTraffic || 0,
      createdUtc: threadData.created,
      over18: threadData.isOver18,
      isLocked: threadData.isLocked,
      isArchived: threadData.isArchived,
      isRemoved: threadData.isRemoved,
      isQuarantined: threadData.isQuarantined,
      createdAt: Date.now(),
    });

    return newThreadId;
  },
});

export const createRedditComment = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    threadId: v.id("redditThreads"),
    commentData: v.object({
      redditId: v.string(),
      parentId: v.union(v.string(), v.null()),
      linkId: v.string(),
      body: v.string(),
      bodyHtml: v.string(),
      author: v.string(),
      authorFullname: v.string(),
      score: v.number(),
      ups: v.number(),
      downs: v.number(),
      controversiality: v.number(),
      depth: v.number(),
      isSubmitter: v.boolean(),
      isEdited: v.boolean(),
      created: v.number(),
    }),
  },
  handler: async (ctx, { projectId, threadId, commentData }) => {
    const project = await ctx.db.get(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    return await ctx.db.insert("redditComments", {
      userId: project.userId,
      projectId: projectId,
      dataType: "serp" as const,
      threadId: threadId,
      realtimePostId: undefined,
      diyThreadId: undefined,
      redditId: commentData.redditId,
      parentId: commentData.parentId || undefined,
      linkId: commentData.linkId,
      body: commentData.body,
      bodyHtml: commentData.bodyHtml,
      author: commentData.author,
      authorFullname: commentData.authorFullname,
      score: commentData.score,
      ups: commentData.ups,
      downs: commentData.downs,
      controversiality: commentData.controversiality,
      depth: commentData.depth,
      isSubmitter: commentData.isSubmitter,
      isEdited: commentData.isEdited,
      createdUtc: commentData.created, // Note: This is legacy, expects 'created' from old hydrator
      createdAt: Date.now(),
    });
  },
});

export const createRedditLog = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    step: v.string(),
    level: v.string(),
    message: v.string(),
    data: v.optional(v.string()),
  },
  handler: async (ctx, { projectId, step, level, message, data }) => {
    const project = await ctx.db.get(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    return await ctx.db.insert("redditAutomationLogs", {
      userId: project.userId,
      projectId: projectId,
      step: step,
      level: level as "info" | "warn" | "error",
      message: message,
      data: data,
      createdAt: Date.now(),
    });
  },
});

// Save AI-generated reply to a Reddit thread
export const saveAIReply = mutation({
  args: {
    userId: v.id("users"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Determine which table to update based on dataType
    let recordId: any;
    let record: any;

    if (args.dataType === "serp" && args.threadId) {
      recordId = args.threadId;
      record = await ctx.db.get(args.threadId);
    } else if (args.dataType === "realtime" && args.realtimePostId) {
      recordId = args.realtimePostId;
      record = await ctx.db.get(args.realtimePostId);
    } else if (args.dataType === "diy" && args.diyThreadId) {
      recordId = args.diyThreadId;
      record = await ctx.db.get(args.diyThreadId);
    } else if (args.dataType === "historical" && args.historicalPostId) {
      recordId = args.historicalPostId;
      record = await ctx.db.get(args.historicalPostId);
    } else {
      throw new Error("Invalid dataType or missing ID");
    }

    if (!record) {
      throw new Error("Record not found");
    }

    // Verify ownership
    if (record.userId !== args.userId) {
      throw new Error("Not authorized to update this record");
    }

    // Save AI reply
    await ctx.db.patch(recordId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Reset comment tracking state (for "Submit Another Comment" feature)
// Clears all tracking data while preserving removal history
export const resetCommentState = mutation({
  args: {
    userId: v.id("users"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Determine which table to update based on dataType
    let recordId: any;
    let record: any;

    if (args.dataType === "serp" && args.threadId) {
      recordId = args.threadId;
      record = await ctx.db.get(args.threadId);
    } else if (args.dataType === "realtime" && args.realtimePostId) {
      recordId = args.realtimePostId;
      record = await ctx.db.get(args.realtimePostId);
    } else if (args.dataType === "diy" && args.diyThreadId) {
      recordId = args.diyThreadId;
      record = await ctx.db.get(args.diyThreadId);
    } else if (args.dataType === "historical" && args.historicalPostId) {
      recordId = args.historicalPostId;
      record = await ctx.db.get(args.historicalPostId);
    } else {
      throw new Error("Invalid dataType or missing ID");
    }

    if (!record) {
      throw new Error("Record not found");
    }

    // Verify ownership
    if (record.userId !== args.userId) {
      throw new Error("Not authorized to update this record");
    }

    // Reset comment tracking state (keep removalHistory for analytics)
    await ctx.db.patch(recordId, {
      commentStatus: undefined,
      orderId: undefined,
      commentService: undefined,
      commentSubmittedAt: undefined,
      commentPublishedAt: undefined,
      lastStatusCheck: undefined,
      crowdReplyTaskData: undefined,
      currentRank: undefined,
      currentScore: undefined,
      rankHistory: undefined,
      submittedCommentText: undefined,
      redditCommentId: undefined,
      isReplied: false,
      repliedAt: undefined,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Mark a Reddit thread as replied
export const markAsReplied = mutation({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate thread
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    // Verify ownership
    if (thread.userId !== args.userId) {
      throw new Error("Not authorized to update this thread");
    }

    // Toggle reply status
    const newReplyStatus = !thread.isReplied;
    const updateData: any = {
      isReplied: newReplyStatus,
      updatedAt: Date.now(),
    };

    // Set replied timestamp if marking as replied
    if (newReplyStatus) {
      updateData.repliedAt = Date.now();
    } else {
      updateData.repliedAt = undefined;
    }

    await ctx.db.patch(args.threadId, updateData);

    return { success: true };
  },
});

// ========================================
// UNIFIED COMMENT SYSTEM - Works across all 3 tabs (SERP, Realtime, DIY)
// ========================================

// Unified action to fetch ALL comments for any thread type
export const fetchAllCommentsUnified = action({
  args: {
    userId: v.id("users"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")), // SERP
    realtimePostId: v.optional(v.id("realtimeRedditPosts")), // Realtime
    diyThreadId: v.optional(v.id("diyRedditThreads")), // DIY
    historicalPostId: v.optional(v.id("historicalRedditPosts")), // Historical
  },
  handler: async (ctx, args): Promise<{ success: boolean; commentCount: number }> => {
    // Validate user exists
    const user = await ctx.runQuery(internal.redditAutomations.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get thread data based on type
    let redditId: string | undefined;
    let projectId: Id<"redditAutomationProjects"> | undefined;
    let threadUrl: string | undefined;

    if (args.dataType === "serp" && args.threadId) {
      const thread: any = await ctx.runQuery(internal.redditAutomations.getSerpThread, { threadId: args.threadId });
      if (!thread || thread.userId !== args.userId) {
        throw new Error("Thread not found or you don't have permission to access it.");
      }
      redditId = thread.redditId;
      projectId = thread.projectId;
      threadUrl = thread.url;
    } else if (args.dataType === "realtime" && args.realtimePostId) {
      const post: any = await ctx.runQuery(internal.redditAutomations.getRealtimePost, { postId: args.realtimePostId });
      if (!post || post.userId !== args.userId) {
        throw new Error("Post not found or you don't have permission to access it.");
      }
      redditId = post.redditId;
      projectId = post.projectId;
      threadUrl = post.url;
    } else if (args.dataType === "diy" && args.diyThreadId) {
      const diyThread: any = await ctx.runQuery(internal.redditAutomations.getDiyThread, { diyThreadId: args.diyThreadId });
      if (!diyThread || diyThread.userId !== args.userId) {
        throw new Error("DIY thread not found or you don't have permission to access it.");
      }
      redditId = diyThread.redditId;
      projectId = diyThread.projectId;
      threadUrl = diyThread.url;

      // If DIY thread doesn't have redditId yet, extract from URL
      if (!redditId && threadUrl) {
        const match = threadUrl.match(/\/comments\/([a-z0-9]+)\/?/i);
        redditId = match ? match[1] : undefined;
      }
    } else if (args.dataType === "historical" && args.historicalPostId) {
      const historicalPost: any = await ctx.runQuery(internal.redditAutomations.getHistoricalPost, { historicalPostId: args.historicalPostId });
      if (!historicalPost || historicalPost.userId !== args.userId) {
        throw new Error("Historical post not found or you don't have permission to access it.");
      }
      redditId = historicalPost.redditId;
      projectId = historicalPost.projectId;
      threadUrl = historicalPost.url;
    } else {
      throw new Error("Invalid dataType or missing ID parameter");
    }

    if (!redditId) {
      throw new Error("Unable to determine Reddit thread ID");
    }

    if (!projectId) {
      throw new Error("Unable to determine project ID");
    }

    // Fetch all comments from Reddit API (no cache - always fresh)
    const token = await getRedditAccessToken();
    const allComments = await fetchAllRedditComments(redditId, token);

    // Store comments in database
    await ctx.runMutation(internal.redditAutomations.storeCommentsUnified, {
      userId: args.userId,
      projectId: projectId,
      dataType: args.dataType,
      threadId: args.threadId,
      realtimePostId: args.realtimePostId,
      diyThreadId: args.diyThreadId,
      historicalPostId: args.historicalPostId,
      redditThreadId: redditId,
      comments: allComments,
    });

    return {
      success: true,
      commentCount: allComments.length,
    };
  },
});

// Internal query helpers
export const getUserById = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const getSerpThread = internalQuery({
  args: { threadId: v.id("redditThreads") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.threadId);
  },
});

export const getRealtimePost = internalQuery({
  args: { postId: v.id("realtimeRedditPosts") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.postId);
  },
});

export const getDiyThread = internalQuery({
  args: { diyThreadId: v.id("diyRedditThreads") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.diyThreadId);
  },
});

export const getHistoricalPost = internalQuery({
  args: { historicalPostId: v.id("historicalRedditPosts") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.historicalPostId);
  },
});

// Store comments with unified approach
export const storeCommentsUnified = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
    redditThreadId: v.string(),
    comments: v.array(v.any()),
  },
  handler: async (ctx, args) => {
    // Delete existing comments
    let existingComments: any[] = [];
    if (args.dataType === "serp" && args.threadId) {
      existingComments = await ctx.db
        .query("redditComments")
        .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
        .collect();
    } else if (args.dataType === "realtime" && args.realtimePostId) {
      existingComments = await ctx.db
        .query("redditComments")
        .withIndex("by_realtime_post", (q) => q.eq("realtimePostId", args.realtimePostId))
        .collect();
    } else if (args.dataType === "diy" && args.diyThreadId) {
      existingComments = await ctx.db
        .query("redditComments")
        .withIndex("by_diy_thread", (q) => q.eq("diyThreadId", args.diyThreadId))
        .collect();
    } else if (args.dataType === "historical" && args.historicalPostId) {
      existingComments = await ctx.db
        .query("redditComments")
        .withIndex("by_historical_post", (q) => q.eq("historicalPostId", args.historicalPostId))
        .collect();
    }

    for (const comment of existingComments) {
      await ctx.db.delete(comment._id);
    }

    // Insert new comments
    for (const comment of args.comments) {
      await ctx.db.insert("redditComments", {
        userId: args.userId,
        projectId: args.projectId,
        dataType: args.dataType,
        threadId: args.dataType === "serp" ? args.threadId : undefined,
        realtimePostId: args.dataType === "realtime" ? args.realtimePostId : undefined,
        diyThreadId: args.dataType === "diy" ? args.diyThreadId : undefined,
        historicalPostId: args.dataType === "historical" ? args.historicalPostId : undefined,
        redditId: comment.redditId,
        parentId: comment.parentId || undefined,
        linkId: comment.linkId,
        body: comment.body,
        bodyHtml: comment.bodyHtml,
        author: comment.author,
        authorFullname: comment.authorFullname,
        score: comment.score,
        ups: comment.ups,
        downs: comment.downs,
        controversiality: comment.controversiality,
        depth: comment.depth,
        isSubmitter: comment.isSubmitter,
        isEdited: comment.isEdited,
        isRemoved: comment.isRemoved,
        isStickied: comment.isStickied,
        createdUtc: comment.createdUtc,
        editedUtc: comment.editedUtc,
        createdAt: Date.now(),
      });
    }

    return { success: true, commentCount: args.comments.length };
  },
});

// Query to get comments for any thread type
export const getCommentsUnified = query({
  args: {
    userId: v.id("users"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
  },
  handler: async (ctx, args) => {
    // Validate user
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Query comments based on type
    if (args.dataType === "serp" && args.threadId) {
      return await ctx.db
        .query("redditComments")
        .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
        .collect();
    } else if (args.dataType === "realtime" && args.realtimePostId) {
      return await ctx.db
        .query("redditComments")
        .withIndex("by_realtime_post", (q) => q.eq("realtimePostId", args.realtimePostId))
        .collect();
    } else if (args.dataType === "diy" && args.diyThreadId) {
      return await ctx.db
        .query("redditComments")
        .withIndex("by_diy_thread", (q) => q.eq("diyThreadId", args.diyThreadId))
        .collect();
    } else if (args.dataType === "historical" && args.historicalPostId) {
      return await ctx.db
        .query("redditComments")
        .withIndex("by_historical_post", (q) => q.eq("historicalPostId", args.historicalPostId))
        .collect();
    }

    return [];
  },
});

// ==================== COMMENT REPLY MANAGEMENT ====================

// Save AI-generated comment reply
export const saveCommentReply = mutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
    parentCommentId: v.id("redditComments"),
    parentCommentRedditId: v.string(),
    parentCommentUrl: v.string(),
    replyContent: v.string(),
    wasAiGenerated: v.boolean(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Check if reply already exists for this comment
    const existing = await ctx.db
      .query("commentReplies")
      .withIndex("by_parent_comment", (q) => q.eq("parentCommentId", args.parentCommentId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    if (existing) {
      // Update existing reply
      await ctx.db.patch(existing._id, {
        replyContent: args.replyContent,
        wasAiGenerated: args.wasAiGenerated,
        aiGeneratedAt: args.wasAiGenerated ? now : existing.aiGeneratedAt,
        updatedAt: now,
      });
      return existing._id;
    } else {
      // Create new reply
      return await ctx.db.insert("commentReplies", {
        userId: args.userId,
        projectId: args.projectId,
        dataType: args.dataType,
        threadId: args.threadId,
        realtimePostId: args.realtimePostId,
        diyThreadId: args.diyThreadId,
        historicalPostId: args.historicalPostId,
        parentCommentId: args.parentCommentId,
        parentCommentRedditId: args.parentCommentRedditId,
        parentCommentUrl: args.parentCommentUrl,
        replyContent: args.replyContent,
        wasAiGenerated: args.wasAiGenerated,
        aiGeneratedAt: args.wasAiGenerated ? now : undefined,
        commentService: undefined,
        commentStatus: undefined,
        orderId: undefined,
        createdAt: now,
        updatedAt: now,
      });
    }
  },
});

// Get comment replies for a thread
export const getCommentReplies = query({
  args: {
    userId: v.id("users"),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
  },
  handler: async (ctx, args) => {
    if (args.dataType === "serp" && args.threadId) {
      return await ctx.db
        .query("commentReplies")
        .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
    } else if (args.dataType === "realtime" && args.realtimePostId) {
      return await ctx.db
        .query("commentReplies")
        .withIndex("by_realtime_post", (q) => q.eq("realtimePostId", args.realtimePostId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
    } else if (args.dataType === "diy" && args.diyThreadId) {
      return await ctx.db
        .query("commentReplies")
        .withIndex("by_diy_thread", (q) => q.eq("diyThreadId", args.diyThreadId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
    } else if (args.dataType === "historical" && args.historicalPostId) {
      return await ctx.db
        .query("commentReplies")
        .withIndex("by_historical_post", (q) => q.eq("historicalPostId", args.historicalPostId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
    }

    return [];
  },
});

// Update comment reply with submission details
export const updateCommentReplySubmission = mutation({
  args: {
    commentReplyId: v.id("commentReplies"),
    orderId: v.string(),
    commentService: v.union(v.literal("crowdreply"), v.literal("buyupvotes")),
    commentStatus: v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled")),
  },
  handler: async (ctx, args) => {
    const reply = await ctx.db.get(args.commentReplyId);

    if (!reply) {
      throw new Error("Comment reply not found");
    }

    await ctx.db.patch(args.commentReplyId, {
      orderId: args.orderId,
      commentService: args.commentService,
      commentStatus: args.commentStatus,
      commentSubmittedAt: Date.now(),
      lastStatusCheck: Date.now(),
      updatedAt: Date.now(),
    });

    return args.commentReplyId;
  },
});

// Export project data to CSV - gathers all threads from Discover, Reddit Monitor, and DIY tabs
export const exportProjectDataToCSV = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Verify ownership
    if (project.userId !== args.userId) {
      throw new Error("Not authorized to access this project");
    }

    const csvRows = [];

    // 1. Get Discover threads (SERP-based)
    const discoverThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

     for (const thread of discoverThreads) {
       csvRows.push({
         source: "Discover",
         threadUrl: thread.url || "",
         threadTitle: thread.title || "",
         subreddit: thread.subredditPrefixed || (thread.subreddit ? `r/${thread.subreddit}` : ""),
         author: thread.author || "",
         score: thread.score || 0,
         numComments: thread.numComments || 0,
         keyword: thread.keyword || "",
         serpPosition: thread.serpPosition || "",
         estimatedTraffic: thread.estimatedTraffic || 0,
         aiReply: thread.aiReply || "",
         isReplied: thread.isReplied,
         commentStatus: thread.commentStatus || "",
         orderId: thread.orderId || "",
         redditCommentId: thread.redditCommentId || "",
         currentRank: thread.currentRank || "",
         currentScore: thread.currentScore || "",
         createdAt: thread.createdUtc ? new Date(thread.createdUtc).toISOString() : "",
       });
     }

    // 2. Get Reddit Monitor threads (realtime monitoring)
    const realtimeThreads = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

     for (const thread of realtimeThreads) {
       csvRows.push({
         source: "Reddit Monitor",
         threadUrl: thread.url || "",
         threadTitle: thread.title || "",
         subreddit: thread.subredditPrefixed || (thread.subreddit ? `r/${thread.subreddit}` : ""),
         author: thread.author || "",
         score: thread.score || 0,
         numComments: thread.numComments || 0,
         keyword: thread.matchedKeywords?.join(", ") || "",
         serpPosition: "",
         estimatedTraffic: 0,
         aiReply: thread.aiReply || "",
         isReplied: thread.isReplied,
         commentStatus: thread.commentStatus || "",
         orderId: thread.orderId || "",
         redditCommentId: thread.redditCommentId || "",
         currentRank: thread.currentRank || "",
         currentScore: thread.currentScore || "",
         createdAt: thread.discoveredAt ? new Date(thread.discoveredAt).toISOString() : "",
       });
     }

    // 3. Get DIY threads (manually added)
    const diyThreads = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

     for (const thread of diyThreads) {
       csvRows.push({
         source: "DIY",
         threadUrl: thread.url || "",
         threadTitle: thread.title || "",
         subreddit: thread.subredditPrefixed || (thread.subreddit ? `r/${thread.subreddit}` : ""),
         author: thread.author || "",
         score: thread.score || 0,
         numComments: thread.numComments || 0,
         keyword: "",
         serpPosition: "",
         estimatedTraffic: 0,
         aiReply: thread.aiReply || "",
         isReplied: thread.isReplied,
         commentStatus: thread.commentStatus || "",
         orderId: thread.orderId || "",
         redditCommentId: thread.redditCommentId || "",
         currentRank: thread.currentRank || "",
         currentScore: thread.currentScore || "",
         createdAt: thread.createdAt ? new Date(thread.createdAt).toISOString() : "",
       });
     }

    return csvRows;
  },
});

// Recalculate project traffic from stored threads (fixes existing projects)
export const recalculateProjectTraffic = mutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get project and verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.userId !== args.userId) {
      throw new Error("Not authorized to update this project");
    }

    // Get all threads for this project
    const threads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    // Filter commentable threads (same logic as getProjectThreads)
    const commentableThreads = threads.filter(isThreadCommentable);

    // Calculate traffic from actually stored threads
    const totalEstimatedTraffic = commentableThreads.reduce(
      (sum, thread) => sum + (thread.estimatedTraffic || 0),
      0
    );

    // Update project with recalculated traffic
    await ctx.db.patch(args.projectId, {
      estimatedMonthlyTraffic: totalEstimatedTraffic,
    });

    console.log(`Recalculated traffic for project ${args.projectId}: ${totalEstimatedTraffic} visits/month from ${commentableThreads.length} threads`);

    return {
      success: true,
      estimatedMonthlyTraffic: totalEstimatedTraffic,
      threadsCount: commentableThreads.length,
    };
  },
});

// Generate business description using OpenRouter web search
export const generateBusinessDescription = action({
  args: {
    projectName: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.runQuery(internal.redditAutomations.getUserById, {
      userId: args.userId,
    });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Use OpenRouter web search to research the project name
    const research = await openRouterBusinessDescriptionResearch(args.projectName);

    if (!research.ok || !research.description) {
      throw new Error(research.error || "Failed to generate business description");
    }

    return {
      success: true,
      description: research.description,
      cost: research.cost,
    };
  },
});
