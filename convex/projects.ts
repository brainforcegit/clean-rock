import { v } from "convex/values";
import { mutation, query, internalQuery } from "./_generated/server";
import { projectsTableFields } from "./schema";
import type { Doc, Id } from "./_generated/dataModel";

// Get all projects for a user
export const getUserProjects = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }): Promise<Doc<"projects">[]> => {
    return await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

// Get a specific project by ID
export const getProject = query({
  args: { 
    projectId: v.id("projects"),
    userId: v.id("users") 
  },
  handler: async (ctx, { projectId, userId }): Promise<Doc<"projects"> | null> => {
    const project = await ctx.db.get(projectId);
    
    if (!project || project.userId !== userId) {
      return null;
    }
    
    return project;
  },
});

// Internal function for system use (no auth check)
export const getProjectInternal = internalQuery({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }): Promise<Doc<"projects"> | null> => {
    return await ctx.db.get(projectId);
  },
});

// Create a new project
export const createProject = mutation({
  args: {
    userId: projectsTableFields.userId,
    name: projectsTableFields.name,
    website: projectsTableFields.website,
    logo: projectsTableFields.logo,
    description: projectsTableFields.description,
    keywords: projectsTableFields.keywords,
  },
  handler: async (ctx, args): Promise<Id<"projects">> => {
    const currentTime = Date.now();
    
    const projectId = await ctx.db.insert("projects", {
      userId: args.userId,
      name: args.name,
      website: args.website,
      logo: args.logo,
      description: args.description,
      keywords: args.keywords,
      createdAt: currentTime,
      updatedAt: currentTime,
    });

    return projectId;
  },
});

// Update an existing project
export const updateProject = mutation({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
    name: v.optional(projectsTableFields.name),
    website: v.optional(projectsTableFields.website),
    logo: v.optional(projectsTableFields.logo),
    description: v.optional(projectsTableFields.description),
    keywords: v.optional(projectsTableFields.keywords),
  },
  handler: async (ctx, { projectId, userId, ...updates }) => {
    // Verify ownership
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Update the project
    await ctx.db.patch(projectId, {
      ...updates,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Delete a project and all associated data
export const deleteProject = mutation({
  args: { 
    projectId: v.id("projects"),
    userId: v.id("users") 
  },
  handler: async (ctx, args) => {
    // Verify ownership
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Delete associated project scans and their data
    const scans = await ctx.db
      .query("projectScans")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    for (const scan of scans) {
      // Delete all scan runs for this scan
      const runs = await ctx.db
        .query("projectScanRuns")
        .withIndex("by_project_scan", (q) => q.eq("projectScanId", scan._id))
        .collect();

      for (const run of runs) {
        // Delete keyword engine results for this run
        const engineResults = await ctx.db
          .query("keywordEngineScans")
          .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
          .collect();

        for (const result of engineResults) {
          await ctx.db.delete(result._id);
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

// Get keywords for a project with latest ranking data
export const getProjectKeywords = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get the most recent completed scan run
    const latestScanRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .first();

    if (!latestScanRun) {
      // No scans yet, return project keywords without ranking data
      return project.keywords.map(keyword => ({
        keyword,
        chatgpt: null,
        claude: null,
        gemini: null,
        perplexity: null,
        averageRank: null,
        lastScanned: null,
      }));
    }

    // Get engine results for the latest scan run
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", latestScanRun._id))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    // Group by keyword
    const keywordMap = new Map<string, {
      keyword: string;
      chatgpt: number | null;
      claude: number | null;
      gemini: number | null;
      perplexity: number | null;
      averageRank: number | null;
      lastScanned: number | null;
    }>();

    // Initialize all project keywords
    project.keywords.forEach(keyword => {
      keywordMap.set(keyword, {
        keyword,
        chatgpt: null,
        claude: null,
        gemini: null,
        perplexity: null,
        averageRank: null,
        lastScanned: null,
      });
    });

    // Fill in ranking data
    engineResults.forEach(result => {
      if (keywordMap.has(result.keyword)) {
        const keywordData = keywordMap.get(result.keyword)!;
        keywordData[result.engine] = result.projectRank || null;
        
        if (result.completedAt) {
          keywordData.lastScanned = Math.max(
            keywordData.lastScanned || 0,
            result.completedAt
          );
        }
      }
    });

    // Calculate average ranks
    Array.from(keywordMap.values()).forEach(keywordData => {
      const ranks = [
        keywordData.chatgpt,
        keywordData.claude,
        keywordData.gemini,
        keywordData.perplexity,
      ].filter(rank => rank !== null) as number[];
      
      keywordData.averageRank = ranks.length > 0 
        ? ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length
        : null;
    });

    return Array.from(keywordMap.values());
  },
});

// Add keywords to a project
export const addKeywordsToProject = mutation({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { projectId, userId, keywords }) => {
    // Verify ownership
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Add new keywords (avoiding duplicates)
    const existingKeywords = new Set(project.keywords);
    const newKeywords = keywords.filter(keyword => !existingKeywords.has(keyword));
    
    if (newKeywords.length > 0) {
      await ctx.db.patch(projectId, {
        keywords: [...project.keywords, ...newKeywords],
        updatedAt: Date.now(),
      });
    }

    return { added: newKeywords.length };
  },
});

// Remove keywords from a project
export const removeKeywordsFromProject = mutation({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { projectId, userId, keywords }) => {
    // Verify ownership
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Remove keywords
    const keywordsToRemove = new Set(keywords);
    const updatedKeywords = project.keywords.filter(keyword => !keywordsToRemove.has(keyword));
    
    await ctx.db.patch(projectId, {
      keywords: updatedKeywords,
      updatedAt: Date.now(),
    });

    return { removed: project.keywords.length - updatedKeywords.length };
  },
});

// Update project keywords (replace all)
export const updateProjectKeywords = mutation({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { projectId, userId, keywords }) => {
    // Verify ownership
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Update keywords
    await ctx.db.patch(projectId, {
      keywords,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Get keyword history for a specific keyword in a project
export const getKeywordHistory = query({
  args: {
    projectId: v.id("projects"),
    keyword: v.string(),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { projectId, keyword, userId, limit = 30 }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get engine results for this keyword
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project_keyword", (q) => q.eq("projectId", projectId).eq("keyword", keyword))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .take(limit * 4); // 4 engines per scan run

    // Group by scan run
    const scanRunMap = new Map<string, {
      scanRunId: Id<"projectScanRuns">;
      scanDate: number;
      chatgpt: number | null;
      claude: number | null;
      gemini: number | null;
      perplexity: number | null;
    }>();

    engineResults.forEach(result => {
      const scanRunId = result.projectScanRunId;
      if (!scanRunMap.has(scanRunId)) {
        scanRunMap.set(scanRunId, {
          scanRunId,
          scanDate: result.completedAt || result.createdAt,
          chatgpt: null,
          claude: null,
          gemini: null,
          perplexity: null,
        });
      }

      const scanData = scanRunMap.get(scanRunId)!;
      scanData[result.engine] = result.projectRank || null;
    });

    return Array.from(scanRunMap.values())
      .sort((a, b) => b.scanDate - a.scanDate)
      .slice(0, limit);
  },
});

// Get project ranking distribution
export const getProjectRankingDistribution = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get latest completed scan run
    const latestScanRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .first();

    if (!latestScanRun) {
      return {
        "1": 0,
        "2-3": 0,
        "4-5": 0,
        "6-10": 0,
        "11-20": 0,
        "Not ranked": 0,
      };
    }

    // Get all project ranks from latest scan
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", latestScanRun._id))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    // Group by keyword and calculate average ranking per keyword
    const keywordMap = new Map<string, number[]>();
    
    engineResults.forEach(result => {
      if (result.projectRank !== null && result.projectRank !== undefined) {
        if (!keywordMap.has(result.keyword)) {
          keywordMap.set(result.keyword, []);
        }
        keywordMap.get(result.keyword)!.push(result.projectRank);
      }
    });

    // Count keywords by their average ranking category
    const distribution = {
      "1": 0,
      "2-3": 0,
      "4-5": 0,
      "6-10": 0,
      "11-20": 0,
      "Not ranked": 0,
    };

    keywordMap.forEach((ranks, keyword) => {
      if (ranks.length === 0) {
        distribution["Not ranked"]++;
      } else {
        const avgRank = ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length;
        
        if (avgRank <= 1) {
          distribution["1"]++;
        } else if (avgRank <= 3) {
          distribution["2-3"]++;
        } else if (avgRank <= 5) {
          distribution["4-5"]++;
        } else if (avgRank <= 10) {
          distribution["6-10"]++;
        } else if (avgRank <= 20) {
          distribution["11-20"]++;
        } else {
          distribution["Not ranked"]++;
        }
      }
    });

    // Add keywords with no rankings at all
    const scannedKeywords = new Set(engineResults.map(r => r.keyword));
    project.keywords.forEach(keyword => {
      if (!scannedKeywords.has(keyword)) {
        distribution["Not ranked"]++;
      }
    });

    return distribution;
  },
});

// Get project scan statistics
export const getProjectStats = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get scan runs
    const scanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();

    // Get engine results
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();

    // Calculate stats
    const completedRuns = scanRuns.filter(run => run.status === "completed");
    const totalCost = engineResults.reduce((sum, result) => sum + result.cost, 0);

    return {
      totalKeywords: project.keywords.length,
      totalScanRuns: scanRuns.length,
      completedScanRuns: completedRuns.length,
      runningScanRuns: scanRuns.filter(run => run.status === "running").length,
      failedScanRuns: scanRuns.filter(run => run.status === "failed").length,
      totalEngineScans: engineResults.length,
      completedEngineScans: engineResults.filter(result => result.status === "completed").length,
      totalCost,
      lastScanDate: completedRuns.length > 0 
        ? Math.max(...completedRuns.map(run => run.completedAt || 0))
        : null,
    };
  },
});