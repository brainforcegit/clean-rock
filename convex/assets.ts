import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Get all assets for a user  
export const getAssetsByOwner = query({
  args: {
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    // Get all jobs for the user
    const jobs = await ctx.db
      .query("jobs")
      .withIndex("by_owner", (q) => q.eq("ownerEmail", args.ownerEmail))
      .collect();
    
    const jobIds = jobs.map(j => j._id);
    
    // Get all assets for those jobs
    const assets = await Promise.all(
      jobIds.map(jobId =>
        ctx.db
          .query("assets")
          .withIndex("by_job", (q) => q.eq("jobId", jobId))
          .collect()
      )
    );
    
    // Flatten and sort by creation date
    return assets
      .flat()
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Create a new asset (internal use by job processor)
export const createAsset = internalMutation({
  args: {
    jobId: v.id("jobs"),
    format: v.string(),
    content: v.string(),
    fileRef: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const assetId = await ctx.db.insert("assets", {
      jobId: args.jobId,
      format: args.format,
      content: args.content,
      fileRef: args.fileRef,
      size: new Blob([args.content]).size,
      createdAt: Date.now(),
    });

    return assetId;
  },
});

// Get assets for a job
export const getAssetsByJob = query({
  args: { jobId: v.id("jobs") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("assets")
      .withIndex("by_job", (q) => q.eq("jobId", args.jobId))
      .collect();
  },
});

// Get a single asset
export const getAsset = query({
  args: { assetId: v.id("assets") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.assetId);
  },
});

// Update asset metadata
export const updateAssetMetadata = mutation({
  args: { 
    assetId: v.id("assets"),
    metadata: v.object({
      posted: v.optional(v.boolean()),
      archived: v.optional(v.boolean()),
      postedAt: v.optional(v.number()),
      archivedAt: v.optional(v.number()),
      platform: v.optional(v.string()),
      postUrl: v.optional(v.string()),
    })
  },
  handler: async (ctx, args) => {
    const asset = await ctx.db.get(args.assetId);
    if (!asset) {
      throw new Error("Asset not found");
    }

    // Merge with existing metadata
    const currentMetadata = asset.metadata || {};
    const newMetadata = { ...currentMetadata, ...args.metadata };

    // Add timestamps if status is changing
    if (args.metadata.posted && !currentMetadata.posted) {
      newMetadata.postedAt = Date.now();
    }
    if (args.metadata.archived && !currentMetadata.archived) {
      newMetadata.archivedAt = Date.now();
    }

    await ctx.db.patch(args.assetId, {
      metadata: newMetadata,
    });

    return { success: true };
  },
});

// Delete assets for a job (internal use)
export const deleteAssetsByJob = internalMutation({
  args: { jobId: v.id("jobs") },
  handler: async (ctx, args) => {
    const assets = await ctx.db
      .query("assets")
      .withIndex("by_job", (q) => q.eq("jobId", args.jobId))
      .collect();

    for (const asset of assets) {
      await ctx.db.delete(asset._id);
    }

    return { deletedCount: assets.length };
  },
});