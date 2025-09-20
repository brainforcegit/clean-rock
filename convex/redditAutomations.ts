import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { redditAutomationProjectsTableFields } from "./schema";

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
  },
  handler: async (ctx, args) => {
    // Get user record by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Calculate credit cost: 200 credits per domain
    const CREDITS_PER_DOMAIN = 200;
    const domainCount = args.domains?.length || 0;
    const creditsRequired = args.testMode ? 0 : domainCount * CREDITS_PER_DOMAIN;

    // Check if user has enough credits (only for non-test mode)
    if (!args.testMode && creditsRequired > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${creditsRequired}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Deduct credits if not in test mode
    if (!args.testMode && creditsRequired > 0) {
      await ctx.db.patch(user._id, {
        currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
        currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
        lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + creditsRequired,
      });
    }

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
      progressMessage: "Project created, starting processing...",
      totalRedditThreads: 0,
      totalComments: 0,
      testMode: args.testMode,
      createdAt: Date.now(),
    });

    // Log project creation
    await ctx.db.insert("redditAutomationLogs", {
      userId: args.userId,
      projectId: projectId,
      step: "project_creation",
      level: "info",
      message: `Project "${args.name}" created with ${args.keywordSource} keyword source`,
      data: JSON.stringify({
        domainCount,
        keywordCount: args.keywords?.length || 0,
        creditsCharged: creditsRequired,
        testMode: args.testMode,
      }),
      cost: creditsRequired,
      createdAt: Date.now(),
    });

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
      throw new Error("User not found");
    }

    const projects = await ctx.db
      .query("redditAutomationProjects")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();

    return projects;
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
      throw new Error("User not found");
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
    errorMessage: v.optional(redditAutomationProjectsTableFields.errorMessage),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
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
      throw new Error("User not found");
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
      throw new Error("User not found");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Verify ownership
    if (project.userId !== args.userId) {
      throw new Error("Not authorized to delete this project");
    }

    // Delete associated data
    const threads = await ctx.db
      .query("redditThreads")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    for (const thread of threads) {
      // Delete comments for each thread
      const comments = await ctx.db
        .query("redditComments")
        .withIndex("by_thread", (q) => q.eq("threadId", thread._id))
        .collect();

      for (const comment of comments) {
        await ctx.db.delete(comment._id);
      }

      // Delete thread
      await ctx.db.delete(thread._id);
    }

    // Delete logs
    const logs = await ctx.db
      .query("redditAutomationLogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    for (const log of logs) {
      await ctx.db.delete(log._id);
    }

    // Delete project
    await ctx.db.delete(args.projectId);

    return { success: true };
  },
});