import { cronJobs } from "convex/server";
import { internalAction } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { logAudit, logError, logInfo } from "./utils/logger";

const crons = cronJobs();

// Recurring scan management - runs every 15 minutes
crons.cron(
  "processRecurringScans",
  "*/15 * * * *", // Every 15 minutes
  internal.crons.processRecurringScansAction
);

// Cleanup stale scans - AGGRESSIVE FAILSAFE: runs every hour to catch stuck scans
crons.hourly(
  "cleanupStaleScans",
  { minuteUTC: 5 }, // 5 minutes past every hour (e.g., 1:05, 2:05, 3:05...)
  internal.crons.cleanupStaleScansAction
);

// Cleanup orphaned engine request tracking records - runs every 15 minutes
// CRITICAL: Prevents slot deadlock by removing crashed/timed-out requests
crons.cron(
  "cleanupOrphanedEngineSlots",
  "*/15 * * * *", // Every 15 minutes
  internal.crons.cleanupOrphanedEngineSlotsAction
);

// Generate daily stats - runs daily at 1 AM
crons.daily(
  "generateDailyStats",
  { hourUTC: 1, minuteUTC: 0 }, // 1:00 AM UTC
  internal.crons.generateDailyStatsAction
);

// Autopilot processing - runs every 5 minutes
crons.cron(
  "processAutopilot",
  "*/5 * * * *", // Every 5 minutes
  internal.crons.processAutopilotAction
);

// Comment status polling - runs every 15 minutes
crons.cron(
  "pollCommentStatus",
  "*/15 * * * *", // Every 15 minutes
  internal.commentStatus.pollPendingComments
);

// Comment reply status polling - runs every 15 minutes
crons.cron(
  "pollCommentReplyStatus",
  "*/15 * * * *", // Every 15 minutes
  internal.commentStatus.pollPendingCommentReplies
);

// CrowdReply post status polling - runs every 5 minutes
crons.cron(
  "pollCrowdReplyPostStatus",
  "*/5 * * * *", // Every 5 minutes
  internal.crowdReplyPostStatus.pollPendingCrowdReplyPostTasks
);

// Upvote order status polling - runs every 5 minutes
crons.cron(
  "pollUpvoteOrderStatus",
  "*/5 * * * *", // Every 5 minutes
  internal.upvoteStatus.pollPendingUpvoteOrders
);

// Reddit comment monitoring - runs every 15 minutes to verify published comments
crons.cron(
  "monitorPublishedComments",
  "*/15 * * * *", // Every 15 minutes
  internal.commentMonitoring.pollPublishedComments
);

// DIY posts Reddit data polling - runs every 15 minutes to update post scores and comment counts
crons.cron(
  "pollDiyPostsRedditData",
  "*/15 * * * *", // Every 15 minutes
  internal.diyPostsRedditData.pollPublishedPostsRedditData
);

// Global top sources cache - runs every 6 hours to recompute global citation data
crons.cron(
  "computeGlobalTopSources",
  "0 */6 * * *", // Every 6 hours at minute 0
  internal.keywordEngineScans.computeGlobalTopSourcesCache
);

// Yearly subscription credit drip - runs daily at 3 AM to drip monthly credits to annual subscribers
crons.daily(
  "yearlySubscriptionCreditDrip",
  { hourUTC: 3, minuteUTC: 0 }, // 3:00 AM UTC
  internal.crons.yearlySubscriptionCreditDripAction
);

export default crons;

// Internal action to process recurring scans
export const processRecurringScansAction = internalAction({
  args: {},
  handler: async (ctx) => {
    const currentTime = Date.now();
    
    try {
      // Get all recurring scans that are due for execution
      const dueScans = await ctx.runQuery(internal.projectScans.getDueRecurringScansInternal, { 
        currentTime 
      });
      logInfo("cron.recurring_scans.due", undefined, { count: dueScans.length, currentTime });

      // Process each due scan
      for (const scan of dueScans) {
        try {
          logAudit("cron.recurring_scans.trigger", { convexUserId: scan.userId }, { scanId: scan._id, projectId: scan.projectId });
          
          // Trigger the scan run
          await ctx.runAction(internal.projectScans.triggerScanRunInternal, {
            scanId: scan._id,
          });
          logInfo("cron.recurring_scans.triggered", { convexUserId: scan.userId }, { scanId: scan._id });
          
          // Add a small delay between scan triggers to avoid overwhelming the system
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          logError("cron.recurring_scans.error", { convexUserId: scan.userId }, { scanId: scan._id, error: errorMessage });
          
          // Mark scan as failed
          await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
            scanId: scan._id,
            status: "failed",
          });
        }
      }
      
      logInfo("cron.recurring_scans.complete", undefined, { count: dueScans.length });
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.recurring_scans.fatal", undefined, { error: errorMessage });
    }
  },
});

// Internal action for cleanup - AGGRESSIVE FAILSAFE: runs hourly
// This is a FAILSAFE mechanism - the primary cleanup happens in checkScanRunCompletion
export const cleanupStaleScansAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.cleanup.start");

      // 1. Find and mark stale scan runs as failed (running for more than 10 minutes)
      // ULTRA AGGRESSIVE FAILSAFE - scans should complete within 10 minutes
      const staleScanRuns = await ctx.runQuery(internal.projectScanRuns.getStaleScanRuns, {
        staleThresholdHours: 10 / 60, // 10 minutes = 0.1667 hours
      });

      logInfo("cron.cleanup.stale_scans_found", undefined, {
        count: staleScanRuns.length,
        thresholdMinutes: 10,
      });

      if (staleScanRuns.length > 0) {
        // Log warning - these scans failed to self-complete
        logError("cron.cleanup.failsafe_triggered", undefined, {
          message: "ULTRA AGGRESSIVE: Scans exceeded 10 minutes without self-completing - failsafe triggered",
          count: staleScanRuns.length,
          scanIds: staleScanRuns.map(sr => sr._id)
        });

        const scanRunIds = staleScanRuns.map(sr => sr._id);
        const markedCount = await ctx.runMutation(internal.projectScanRuns.markStaleScanRunsAsFailed, {
          scanRunIds,
        });

        logInfo("cron.cleanup.stale_scans_marked", undefined, {
          markedCount,
          scanIds: staleScanRuns.map(sr => sr._id)
        });
      }

      logInfo("cron.cleanup.complete", undefined, { staleScansCleaned: staleScanRuns.length });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.cleanup.error", undefined, { error: errorMessage });
    }
  },
});

// Internal action for daily stats generation (placeholder for now)
export const generateDailyStatsAction = internalAction({
  args: {},
  handler: async () => {
    try {
      logInfo("cron.daily_stats.start");
      
      // For now, we'll skip stats generation as it requires dedicated query functions
      // In the future, this would generate:
      // 1. Daily scan completion rates
      // 2. User activity summaries
      // 3. Cost tracking statistics
      // 4. Performance metrics
      
      logInfo("cron.daily_stats.skipped");
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.daily_stats.error", undefined, { error: errorMessage });
    }
  },
});

// Internal action for autopilot processing
export const processAutopilotAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.autopilot.start");

      // Get all projects with autopilot enabled
      const autopilotProjects = await ctx.runQuery(internal.autopilot.getAutopilotProjectsInternal, {});
      logInfo("cron.autopilot.projects_found", undefined, { count: autopilotProjects.length });

      if (autopilotProjects.length === 0) {
        logInfo("cron.autopilot.no_projects");
        return;
      }

      // Process each project
      for (const project of autopilotProjects) {
        try {
          logInfo("cron.autopilot.processing_project", { convexUserId: project.userId }, { projectId: project._id });

          // First: retry any errored posts for this project (exponential backoff)
          await ctx.runAction(internal.autopilot.retryErroredPostsInternal, {
            projectId: project._id,
          });

          // Second: retry removed comments (up to 3 attempts with fresh AI replies)
          await ctx.runAction(internal.autopilot.retryRemovedCommentsInternal, {
            projectId: project._id,
          });

          // Third: process pending posts for this project
          await ctx.runAction(internal.autopilot.processProjectPostsInternal, {
            projectId: project._id,
            userId: project.userId,
          });

          // Fourth: check status of sent posts for this project
          await ctx.runAction(internal.autopilot.checkProjectStatusUpdatesInternal, {
            projectId: project._id,
            userId: project.userId,
          });

          // Add delay between projects to avoid overwhelming APIs
          await new Promise(resolve => setTimeout(resolve, 2000));

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          logError("cron.autopilot.project_error", { convexUserId: project.userId }, {
            projectId: project._id,
            error: errorMessage
          });
        }
      }

      logInfo("cron.autopilot.complete", undefined, { projectCount: autopilotProjects.length });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.autopilot.fatal", undefined, { error: errorMessage });
    }
  },
});

// Cleanup orphaned engine request tracking records
// CRITICAL: Prevents slot deadlock by removing crashed/timed-out requests
export const cleanupOrphanedEngineSlotsAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      const result = await ctx.runMutation(internal.projectScanRuns.cleanupOldTrackingRecords);

      if (result.orphanedCleaned > 0) {
        logInfo("cron.cleanup.orphaned_slots", undefined, {
          totalDeleted: result.deleted,
          orphanedCleaned: result.orphanedCleaned,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.cleanup.orphaned_slots_error", undefined, { error: errorMessage });
    }
  },
});

// Yearly subscription credit drip - adds monthly credits to annual subscribers
// Runs daily at 3 AM UTC to check if any annual subscribers need their monthly credit allotment
export const yearlySubscriptionCreditDripAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.yearly_drip.start");

      // Process yearly subscription drips
      const result = await ctx.runAction(api.stripeBilling.processYearlyCreditDrip);

      logInfo("cron.yearly_drip.complete", undefined, {
        processed: result.processed,
        credited: result.credited,
        skipped: result.skipped,
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.yearly_drip.error", undefined, { error: errorMessage });
    }
  },
});
