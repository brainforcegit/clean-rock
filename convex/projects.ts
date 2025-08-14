import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { projectsTableFields } from "./schema";

// Get all projects for a specific user
export const getUserProjects = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    return projects;
  },
});

// Get a single project by ID
export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});

// Create a new project
export const createProject = mutation({
  args: {
    userId: v.id("users"),
    name: projectsTableFields.name,
    website: v.optional(projectsTableFields.website),
    logo: v.optional(projectsTableFields.logo),
    description: projectsTableFields.description,
    keywords: projectsTableFields.keywords,
  },
  handler: async (ctx, args) => {
    const projectId = await ctx.db.insert("projects", {
      userId: args.userId,
      name: args.name,
      website: args.website,
      logo: args.logo,
      description: args.description,
      keywords: args.keywords,
      createdAt: Date.now(),
      updatedAt: Date.now(),

    });

    return projectId;
  },
});

// Update an existing project
export const updateProject = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.optional(projectsTableFields.name),
    website: v.optional(projectsTableFields.website),
    logo: v.optional(projectsTableFields.logo),
    description: v.optional(projectsTableFields.description),
    keywords: v.optional(projectsTableFields.keywords),
  },
  handler: async (ctx, args) => {
    const { projectId, ...updateFields } = args;
    
    await ctx.db.patch(args.projectId, {
      ...updateFields,
      updatedAt: Date.now(),
    });

    return args.projectId;
  },
});

// Delete a project
export const deleteProject = mutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {

    // Delete associated scans and runs
    const scans = await ctx.db
      .query("projectScans")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    for (const scan of scans) {
      // Delete scan runs
      const runs = await ctx.db
        .query("projectScanRuns")
        .withIndex("by_project_scan", (q) => q.eq("projectScanId", scan._id))
        .collect();

      for (const run of runs) {
        // Delete keyword scans
        const keywordScans = await ctx.db
          .query("keywordScans")
          .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
          .collect();

        for (const keywordScan of keywordScans) {
          await ctx.db.delete(keywordScan._id);
        }

        await ctx.db.delete(run._id);
      }

      await ctx.db.delete(scan._id);
    }

    // Delete the project
    await ctx.db.delete(args.projectId);

    return { success: true };
  },
});