import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new project
export const createProject = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    const projectId = await ctx.db.insert("projects", {
      ownerEmail: args.ownerEmail,
      name: args.name,
      description: args.description,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return projectId;
  },
});

// Get all projects for a user
export const getUserProjects = query({
  args: { ownerEmail: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerEmail", args.ownerEmail))
      .order("desc")
      .collect();
  },
});

// Get a single project
export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});

// Update a project
export const updateProject = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { projectId, ...updates } = args;
    await ctx.db.patch(projectId, {
      ...updates,
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

// Delete a project (soft delete by marking inactive)
export const deleteProject = mutation({
  args: { 
    projectId: v.id("projects"),
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    // Verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project || project.ownerEmail !== args.ownerEmail) {
      throw new Error("Unauthorized");
    }
    
    await ctx.db.patch(args.projectId, {
      isActive: false,
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

// Update project template settings
export const updateProjectTemplateSettings = mutation({
  args: {
    projectId: v.id("projects"),
    ownerEmail: v.string(),
    templateSettings: v.optional(v.object({
      facebook_ad: v.optional(v.id("templates")),
      linkedin_post: v.optional(v.id("templates")),
      tweet_thread: v.optional(v.id("templates")),
      instagram_caption: v.optional(v.id("templates")),
      cold_email: v.optional(v.id("templates")),
      newsletter: v.optional(v.id("templates")),
      youtube_script: v.optional(v.id("templates")),
      blog_post: v.optional(v.id("templates")),
      swipe_file: v.optional(v.id("templates")),
      value_prop: v.optional(v.id("templates")),
    })),
  },
  handler: async (ctx, args) => {
    // Verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project || project.ownerEmail !== args.ownerEmail) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.projectId, {
      templateSettings: args.templateSettings,
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

// Update project default prompts
export const updateProjectDefaultPrompts = mutation({
  args: {
    projectId: v.id("projects"),
    ownerEmail: v.string(),
    defaultPrompts: v.optional(v.object({
      facebook_ad: v.optional(v.string()),
      linkedin_post: v.optional(v.string()),
      tweet_thread: v.optional(v.string()),
      instagram_caption: v.optional(v.string()),
      cold_email: v.optional(v.string()),
      newsletter: v.optional(v.string()),
      youtube_script: v.optional(v.string()),
      blog_post: v.optional(v.string()),
      swipe_file: v.optional(v.string()),
      value_prop: v.optional(v.string()),
    })),
  },
  handler: async (ctx, args) => {
    // Verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project || project.ownerEmail !== args.ownerEmail) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.projectId, {
      defaultPrompts: args.defaultPrompts,
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

// Get project with template details
export const getProjectWithTemplates = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId);
    if (!project) return null;

    // If project has template settings, fetch the template details
    const templateDetails: Record<string, any> = {};
    if (project.templateSettings) {
      for (const [format, templateId] of Object.entries(project.templateSettings)) {
        if (templateId) {
          const template = await ctx.db.get(templateId);
          if (template) {
            templateDetails[format] = template;
          }
        }
      }
    }

    return {
      ...project,
      templateDetails,
    };
  },
});