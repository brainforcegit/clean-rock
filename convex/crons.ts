import { cronJobs } from "convex/server";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { logAudit, logError, logInfo } from "./utils/logger";

const crons = cronJobs();

// Recurring scan management - runs every 15 minutes
crons.cron(
  "processRecurringScans",
  "*/15 * * * *", // Every 15 minutes
  internal.crons.processRecurringScansAction
);

// Cleanup stale scans - runs daily at 2 AM
crons.daily(
  "cleanupStaleScans",
  { hourUTC: 2, minuteUTC: 0 }, // 2:00 AM UTC
  internal.crons.cleanupStaleScansAction
);

// Generate daily stats - runs daily at 1 AM
crons.daily(
  "generateDailyStats", 
  { hourUTC: 1, minuteUTC: 0 }, // 1:00 AM UTC
  internal.crons.generateDailyStatsAction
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

// Internal action for cleanup (placeholder for now)
export const cleanupStaleScansAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.cleanup.start");
      
      // For now, we'll skip the cleanup as it requires dedicated query functions
      // In the future, this would clean up:
      // 1. Scan runs that have been "running" for more than 24 hours
      // 2. Archive old completed scan runs
      // 3. Clean up orphaned keyword scan results
      
      logInfo("cron.cleanup.skipped");
      logInfo("cron.cleanup.complete");
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.cleanup.error", undefined, { error: errorMessage });
    }
  },
});

// Internal action for daily stats generation (placeholder for now)
export const generateDailyStatsAction = internalAction({
  args: {},
  handler: async (ctx) => {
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

// Reddit Automations: crons temporarily disabled while we iterate on reddit <-> discord flow
// crons.cron(
//   "redditAutomationsPoller",
//   "*/10 * * * *", // every 10 minutes
//   internal.redditAutomationsPoller.runAllActivePlaybooks,
// );

// Discord replies poller (optional; only runs if bot token present)
// crons.cron(
//   "discordAutomationsRepliesPoller",
//   "*/10 * * * *", // every 10 minutes
//   internal.redditAutomationsPoller.pollDiscordReplies,
// );
