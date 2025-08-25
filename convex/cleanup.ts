import { mutation } from "./_generated/server";

export const clearAllUsers = mutation({
  args: {},
  handler: async (ctx) => {
    // Get all users
    const users = await ctx.db.query("users").collect();
    
    // Delete all users
    for (const user of users) {
      await ctx.db.delete(user._id);
    }
    
    return { deletedCount: users.length };
  },
});

export const clearAllProjects = mutation({
  args: {},
  handler: async (ctx) => {
    // Get all projects
    const projects = await ctx.db.query("projects").collect();
    
    // Delete all projects
    for (const project of projects) {
      await ctx.db.delete(project._id);
    }
    
    return { deletedCount: projects.length };
  },
});

export const clearAllData = mutation({
  args: {},
  handler: async (ctx) => {
    const tables = ["users", "projects", "projectScans", "projectScanRuns", "keywordEngineScans"];
    let totalDeleted = 0;
    
    for (const tableName of tables) {
      try {
        const records = await ctx.db.query(tableName as any).collect();
        for (const record of records) {
          await ctx.db.delete(record._id);
        }
        totalDeleted += records.length;
        console.log(`Deleted ${records.length} records from ${tableName}`);
      } catch (error) {
        console.log(`Table ${tableName} might not exist or error:`, error);
      }
    }
    
    return { totalDeleted };
  },
});