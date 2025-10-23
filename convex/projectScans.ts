import { v } from "convex/values";
import { mutation, query, action, internalMutation, internalQuery, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { projectScanTableFields } from "./schema";
import { logAudit, logError } from "./utils/logger";
import type { Doc, Id } from "./_generated/dataModel";

// Create a new project scan configuration
export const createProjectScan = mutation({
  args: {
    userId: projectScanTableFields.userId,
    projectId: projectScanTableFields.projectId,
    keywords: projectScanTableFields.keywords,
    type: projectScanTableFields.type,
    scanType: projectScanTableFields.scanType,
    recurringInterval: projectScanTableFields.recurringInterval,
    testMode: projectScanTableFields.testMode,
  },
  handler: async (ctx, args): Promise<Id<"projectScans">> => {
    const currentTime = Date.now();

    // Calculate next run time for recurring scans
    const nextRunAt = args.type === "recurring" && args.recurringInterval
      ? calculateNextRunTime(args.recurringInterval, currentTime)
      : undefined;

    const scanId = await ctx.db.insert("projectScans", {
      userId: args.userId,
      projectId: args.projectId,
      status: "pending",
      keywords: args.keywords,
      type: args.type,
      scanType: args.scanType || "broad_mention", // Default to broad_mention for backward compatibility
      recurringInterval: args.recurringInterval,
      testMode: args.testMode,
      createdAt: currentTime,
      nextRunAt,
    });

    logAudit("scan.create", { convexUserId: args.userId }, {
      scanId,
      projectId: args.projectId,
      type: args.type,
      recurringInterval: args.recurringInterval,
      nextRunAt,
      keywordCount: args.keywords.length,
      testMode: args.testMode,
    });

    return scanId;
  },
});

// Get project scans for a specific project
export const getProjectScans = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }): Promise<Doc<"projectScans">[]> => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    return await ctx.db
      .query("projectScans")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .collect();
  },
});

// Get a single project scan by ID
export const getProjectScan = query({
  args: { 
    scanId: v.id("projectScans"),
    userId: v.id("users") 
  },
  handler: async (ctx, { scanId, userId }): Promise<Doc<"projectScans"> | null> => {
    const scan = await ctx.db.get(scanId);
    
    if (!scan || scan.userId !== userId) {
      return null;
    }
    
    return scan;
  },
});

// Internal function for system use (no auth check)
export const getProjectScanInternal = internalQuery({
  args: { 
    scanId: v.id("projectScans"),
  },
  handler: async (ctx, { scanId }): Promise<Doc<"projectScans"> | null> => {
    return await ctx.db.get(scanId);
  },
});

// Public function for share access (no auth check)
export const getPublicProjectScans = query({
  args: {
    projectId: v.id("projects"),
  },
  handler: async (ctx, { projectId }): Promise<Doc<"projectScans">[]> => {
    return await ctx.db
      .query("projectScans")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .collect();
  },
});

// Update scan status
export const updateScanStatus = mutation({
  args: {
    scanId: v.id("projectScans"),
    status: projectScanTableFields.status,
    lastRunCompletedAt: v.optional(v.number()),
    nextRunAt: v.optional(v.number()),
  },
  handler: async (ctx, { scanId, status, lastRunCompletedAt, nextRunAt }) => {
    await ctx.db.patch(scanId, {
      status,
      ...(lastRunCompletedAt !== undefined && { lastRunCompletedAt }),
      ...(nextRunAt !== undefined && { nextRunAt }),
    });
    logAudit("scan.status.update", undefined, { scanId, status, lastRunCompletedAt, nextRunAt });
  },
});

// Internal version for system use
export const updateScanStatusInternal = internalMutation({
  args: {
    scanId: v.id("projectScans"),
    status: projectScanTableFields.status,
    lastRunCompletedAt: v.optional(v.number()),
    nextRunAt: v.optional(v.number()),
  },
  handler: async (ctx, { scanId, status, lastRunCompletedAt, nextRunAt }) => {
    await ctx.db.patch(scanId, {
      status,
      ...(lastRunCompletedAt !== undefined && { lastRunCompletedAt }),
      ...(nextRunAt !== undefined && { nextRunAt }),
    });
    logAudit("scan.status.update_internal", undefined, { scanId, status, lastRunCompletedAt, nextRunAt });
  },
});

// Trigger a scan run (main entry point for logic hooks)
export const triggerScanRun = action({
  args: {
    scanId: v.id("projectScans"),
  },
  handler: async (ctx, { scanId }): Promise<{ success: boolean; scanRunId?: Id<"projectScanRuns"> }> => {
    try {
      logAudit("scan.trigger.request", undefined, { scanId });
      // Get scan details first to get userId
      const scan: Doc<"projectScans"> | null = await ctx.runQuery(internal.projectScans.getProjectScanInternal, {
        scanId,
      });
      
      if (!scan) {
        throw new Error("Scan not found");
      }

      // For one-time scans, check if a run already exists
      if (scan.type === "one-time") {
        const existingRuns = scan.runs || [];
        if (existingRuns.length > 0) {
          throw new Error("One-time scan can only be run once. Create a new scan for another run.");
        }
      }

      // Update scan to running status
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "running",
      });

      // Create a new scan run
      const scanRunId: Id<"projectScanRuns"> = await ctx.runMutation(internal.projectScanRuns.createScanRunInternal, {
        userId: scan.userId,
        projectId: scan.projectId,
        projectScanId: scanId,
        keywords: scan.keywords,
      });

      // Schedule the actual scan processing
      await ctx.scheduler.runAfter(0, internal.projectScanRuns.processScanRun, {
        scanRunId,
      });
      logAudit("scan.trigger.scheduled", { convexUserId: scan.userId }, { scanId, scanRunId, type: scan.type });
      return { success: true, scanRunId };
    } catch (error) {
      logError("scan.trigger.error", undefined, { scanId, error: error instanceof Error ? error.message : String(error) });
      // Update scan to failed status
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "failed",
      });

      throw error;
    }
  },
});

// Internal version for system use
export const triggerScanRunInternal = internalAction({
  args: {
    scanId: v.id("projectScans"),
  },
  handler: async (ctx, { scanId }): Promise<{ success: boolean; scanRunId?: Id<"projectScanRuns"> }> => {
    try {
      logAudit("scan.trigger.request_internal", undefined, { scanId });
      // Get scan details first to get userId
      const scan: Doc<"projectScans"> | null = await ctx.runQuery(internal.projectScans.getProjectScanInternal, {
        scanId,
      });
      
      if (!scan) {
        throw new Error("Scan not found");
      }

      // Update scan to running status
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "running",
      });

      // Create a new scan run
      const scanRunId: Id<"projectScanRuns"> = await ctx.runMutation(internal.projectScanRuns.createScanRunInternal, {
        userId: scan.userId,
        projectId: scan.projectId,
        projectScanId: scanId,
        keywords: scan.keywords,
      });

      // Schedule the actual scan processing
      await ctx.scheduler.runAfter(0, internal.projectScanRuns.processScanRun, {
        scanRunId,
      });
      logAudit("scan.trigger.scheduled_internal", { convexUserId: scan.userId }, { scanId, scanRunId, type: scan.type });
      return { success: true, scanRunId };
    } catch (error) {
      logError("scan.trigger.error_internal", undefined, { scanId, error: error instanceof Error ? error.message : String(error) });
      // Update scan to failed status
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "failed",
      });

      throw error;
    }
  },
});

// Get scans due for execution (used by cron jobs)
export const getDueRecurringScans = query({
  args: { currentTime: v.number() },
  handler: async (ctx, { currentTime }): Promise<Doc<"projectScans">[]> => {
    return await ctx.db
      .query("projectScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("type"), "recurring"),
          q.eq(q.field("status"), "pending"),
          q.or(
            // First run (no nextRunAt set)
            q.eq(q.field("nextRunAt"), undefined),
            // Scheduled time has passed
            q.lte(q.field("nextRunAt"), currentTime)
          )
        )
      )
      .collect();
  },
});

// Internal version for cron jobs
export const getDueRecurringScansInternal = internalQuery({
  args: { currentTime: v.number() },
  handler: async (ctx, { currentTime }): Promise<Doc<"projectScans">[]> => {
    return await ctx.db
      .query("projectScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("type"), "recurring"),
          q.or(
            // First run - look for pending status (newly created)
            q.eq(q.field("status"), "pending"),
            // Subsequent runs - look for scheduled status
            q.and(
              q.eq(q.field("status"), "scheduled"),
              q.lte(q.field("nextRunAt"), currentTime)
            )
          )
        )
      )
      .collect();
  },
});

// Delete a project scan
export const deleteProjectScan = mutation({
  args: { 
    scanId: v.id("projectScans"),
    userId: v.id("users") 
  },
  handler: async (ctx, { scanId, userId }) => {
    // Verify ownership
    const scan = await ctx.db.get(scanId);
    if (!scan || scan.userId !== userId) {
      throw new Error("Scan not found or access denied");
    }

    // Delete associated scan runs and keyword results
    const scanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q) => q.eq("projectScanId", scanId))
      .collect();

    for (const run of scanRuns) {
      // Delete keyword engine results for this run
      const keywordEngineResults = await ctx.db
        .query("keywordEngineScans")
        .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
        .collect();

      for (const result of keywordEngineResults) {
        await ctx.db.delete(result._id);
      }

      // Delete the run
      await ctx.db.delete(run._id);
    }

    // Delete the scan
    await ctx.db.delete(scanId);

    return { success: true };
  },
});

// Cleanup function to delete all project scans for a user (with cascade)
export const deleteAllProjectScans = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, { userId }) => {
    const scans = await ctx.db
      .query("projectScans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const scan of scans) {
      // Delete associated scan runs and keyword results for each scan
      const scanRuns = await ctx.db
        .query("projectScanRuns")
        .withIndex("by_project_scan", (q) => q.eq("projectScanId", scan._id))
        .collect();

      for (const run of scanRuns) {
        // Delete keyword engine results for this run
        const keywordEngineResults = await ctx.db
          .query("keywordEngineScans")
          .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
          .collect();

        for (const result of keywordEngineResults) {
          await ctx.db.delete(result._id);
        }

        // Delete the run
        await ctx.db.delete(run._id);
      }

      // Delete the scan
      await ctx.db.delete(scan._id);
    }

    return { deleted: scans.length };
  },
});


// Helper function to calculate next run time
const calculateNextRunTime = (
  interval: "daily" | "weekly" | "monthly",
  baseTime: number
): number => {
  const intervals = {
    daily: 24 * 60 * 60 * 1000,     // 24 hours
    weekly: 7 * 24 * 60 * 60 * 1000,  // 7 days
    monthly: 30 * 24 * 60 * 60 * 1000, // 30 days
  } as const;

  return baseTime + intervals[interval];
};
