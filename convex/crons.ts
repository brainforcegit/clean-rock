import { cronJobs } from "convex/server";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Recurring scan management - runs every hour
crons.cron(
  "processRecurringScans",
  "* * * * *", // Every minute for testing (TEMPORARY)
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

      console.log(`Found ${dueScans.length} recurring scans due for execution`);

      // Process each due scan
      for (const scan of dueScans) {
        try {
          console.log(`Processing recurring scan ${scan._id} for project ${scan.projectId}`);
          
          // Trigger the scan run
          await ctx.runAction(internal.projectScans.triggerScanRunInternal, {
            scanId: scan._id,
          });
          
          console.log(`Successfully triggered recurring scan ${scan._id}`);
          
          // Add a small delay between scan triggers to avoid overwhelming the system
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          console.error(`Error processing recurring scan ${scan._id}:`, errorMessage);
          
          // Mark scan as failed
          await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
            scanId: scan._id,
            status: "failed",
          });
        }
      }
      
      console.log(`Completed processing ${dueScans.length} recurring scans`);
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error in processRecurringScans cron job:", errorMessage);
    }
  },
});

// Internal action for cleanup (placeholder for now)
export const cleanupStaleScansAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      console.log("Starting cleanup of stale scan runs...");
      
      // For now, we'll skip the cleanup as it requires dedicated query functions
      // In the future, this would clean up:
      // 1. Scan runs that have been "running" for more than 24 hours
      // 2. Archive old completed scan runs
      // 3. Clean up orphaned keyword scan results
      
      console.log("Stale scan cleanup would run here - skipping for now");
      console.log("Completed stale scan cleanup process");
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error in cleanupStaleScans cron job:", errorMessage);
    }
  },
});

// Internal action for daily stats generation (placeholder for now)
export const generateDailyStatsAction = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      console.log("Starting daily statistics generation...");
      
      // For now, we'll skip stats generation as it requires dedicated query functions
      // In the future, this would generate:
      // 1. Daily scan completion rates
      // 2. User activity summaries
      // 3. Cost tracking statistics
      // 4. Performance metrics
      
      console.log("Daily stats generation would run here - skipping for now");
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error in generateDailyStats cron job:", errorMessage);
    }
  },
});