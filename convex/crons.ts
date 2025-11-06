import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Example cron job - runs daily to process credit drips for annual subscriptions
crons.daily(
  "processYearlyCreditDrip",
  { hourUTC: 0, minuteUTC: 0 }, // Midnight UTC
  internal.stripeBilling.processYearlyCreditDrip
);

// Add your custom cron jobs here
// crons.hourly("myTask", { minuteUTC: 0 }, internal.myModule.myTask);

export default crons;
