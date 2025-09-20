import { query } from "./_generated/server";

export const getAllRedditProjects = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("redditAutomationProjects").collect();
  },
});

export const getProjectByName = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("redditAutomationProjects")
      .filter((q) => q.eq(q.field("name"), "localrank"))
      .collect();
  },
});

export const getRedditThreads = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("redditThreads").collect();
  },
});

export const getRedditComments = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("redditComments").collect();
  },
});

export const getRedditLogs = query({
  args: {},
  handler: async (ctx) => {
    const logs = await ctx.db
      .query("redditAutomationLogs")
      .order("desc")
      .take(10);
    return logs;
  },
});