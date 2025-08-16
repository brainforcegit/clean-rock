import { v } from "convex/values";
import { mutation, query, internalMutation, internalQuery } from "./_generated/server";
import { keywordScansTableField } from "./schema";
import type { Doc, Id } from "./_generated/dataModel";

type AIEngine = "chatgpt" | "claude" | "gemini" | "perplexity";

// Create a keyword scan result
export const createKeywordScan = mutation({
  args: {
    userId: keywordScansTableField.userId,
    projectId: keywordScansTableField.projectId,
    projectScanId: keywordScansTableField.projectScanId,
    projectScanRunId: keywordScansTableField.projectScanRunId,
    keyword: keywordScansTableField.keyword,
    engine: v.string(),
    rankings: v.array(v.string()),
    projectRank: v.optional(v.number()),
    sources: v.array(v.object({
      title: v.string(),
      url: v.string(),
    })),
    cost: v.number(),
    error: keywordScansTableField.error,
  },
  handler: async (ctx, args): Promise<Id<"keywordScans">> => {
    const currentTime = Date.now();
    const aiEngine = args.engine as AIEngine;
    
    // Find or create existing keyword scan document for this keyword and scan run
    const existingKeywordScan = await ctx.db
      .query("keywordScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("projectScanRunId"), args.projectScanRunId),
          q.eq(q.field("keyword"), args.keyword)
        )
      )
      .first();

    if (existingKeywordScan) {
      // Update existing keyword scan with new engine results
      const updatedCompaniesRanking = {
        ...existingKeywordScan.companiesRankingForKeyword,
        [aiEngine]: args.rankings,
      };

      const updatedProjectRank = {
        ...existingKeywordScan.projectRankForKeyword,
        [aiEngine]: args.projectRank,
      };

      await ctx.db.patch(existingKeywordScan._id, {
        companiesRankingForKeyword: updatedCompaniesRanking,
        projectRankForKeyword: updatedProjectRank,
        status: args.error ? "failed" : "completed",
        completedAt: currentTime,
        error: args.error || "",
      });

      return existingKeywordScan._id;
    } else {
      // Create new keyword scan document
      const companiesRankingForKeyword = {
        chatgpt: aiEngine === "chatgpt" ? args.rankings : undefined,
        claude: aiEngine === "claude" ? args.rankings : undefined,
        gemini: aiEngine === "gemini" ? args.rankings : undefined,
        perplexity: aiEngine === "perplexity" ? args.rankings : undefined,
      };

      const projectRankForKeyword = {
        chatgpt: aiEngine === "chatgpt" ? args.projectRank : undefined,
        claude: aiEngine === "claude" ? args.projectRank : undefined,
        gemini: aiEngine === "gemini" ? args.projectRank : undefined,
        perplexity: aiEngine === "perplexity" ? args.projectRank : undefined,
      };

      const keywordScanId = await ctx.db.insert("keywordScans", {
        userId: args.userId,
        projectId: args.projectId,
        projectScanId: args.projectScanId,
        projectScanRunId: args.projectScanRunId,
        keyword: args.keyword,
        status: args.error ? "failed" : "completed",
        companiesRankingForKeyword,
        projectRankForKeyword,
        createdAt: currentTime,
        completedAt: args.error ? undefined : currentTime,
        error: args.error || "",
      });

      return keywordScanId;
    }
  },
});

// Internal version for system use
export const createKeywordScanInternal = internalMutation({
  args: {
    userId: keywordScansTableField.userId,
    projectId: keywordScansTableField.projectId,
    projectScanId: keywordScansTableField.projectScanId,
    projectScanRunId: keywordScansTableField.projectScanRunId,
    keyword: keywordScansTableField.keyword,
    engine: v.string(),
    rankings: v.array(v.string()),
    projectRank: v.optional(v.number()),
    sources: v.array(v.object({
      title: v.string(),
      url: v.string(),
    })),
    cost: v.number(),
    error: keywordScansTableField.error,
  },
  handler: async (ctx, args): Promise<Id<"keywordScans">> => {
    const currentTime = Date.now();
    const aiEngine = args.engine as AIEngine;
    
    // Find or create existing keyword scan document for this keyword and scan run
    const existingKeywordScan = await ctx.db
      .query("keywordScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("projectScanRunId"), args.projectScanRunId),
          q.eq(q.field("keyword"), args.keyword)
        )
      )
      .first();

    if (existingKeywordScan) {
      // Update existing keyword scan with new engine results
      const updatedCompaniesRanking = {
        ...existingKeywordScan.companiesRankingForKeyword,
        [aiEngine]: args.rankings,
      };

      const updatedProjectRank = {
        ...existingKeywordScan.projectRankForKeyword,
        [aiEngine]: args.projectRank,
      };

      // Determine if all engines have completed
      const allEngines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity"];
      const completedEngines = allEngines.filter(engine => 
        updatedCompaniesRanking[engine] !== undefined && updatedCompaniesRanking[engine]!.length >= 0
      );
      
      // Only mark as completed when ALL engines have finished
      const allEnginesCompleted = completedEngines.length >= allEngines.length;
      const hasErrors = args.error || existingKeywordScan.error;
      
      let finalStatus: "pending" | "running" | "completed" | "failed";
      if (allEnginesCompleted) {
        finalStatus = hasErrors ? "failed" : "completed";
      } else {
        finalStatus = "running";
      }

      console.log(`[KEYWORD SYNC] Keyword "${args.keyword}" engine ${aiEngine}: ${completedEngines.length}/${allEngines.length} engines complete, status: ${finalStatus}`);

      await ctx.db.patch(existingKeywordScan._id, {
        companiesRankingForKeyword: updatedCompaniesRanking,
        projectRankForKeyword: updatedProjectRank,
        status: finalStatus,
        completedAt: allEnginesCompleted ? currentTime : undefined,
        error: args.error ? `${existingKeywordScan.error || ""};${args.error}`.replace(/^;/, '') : (existingKeywordScan.error || ""),
      });

      return existingKeywordScan._id;
    } else {
      // Create new keyword scan document
      const companiesRankingForKeyword = {
        chatgpt: aiEngine === "chatgpt" ? args.rankings : undefined,
        claude: aiEngine === "claude" ? args.rankings : undefined,
        gemini: aiEngine === "gemini" ? args.rankings : undefined,
        perplexity: aiEngine === "perplexity" ? args.rankings : undefined,
      };

      const projectRankForKeyword = {
        chatgpt: aiEngine === "chatgpt" ? args.projectRank : undefined,
        claude: aiEngine === "claude" ? args.projectRank : undefined,
        gemini: aiEngine === "gemini" ? args.projectRank : undefined,
        perplexity: aiEngine === "perplexity" ? args.projectRank : undefined,
      };

      // For new keyword scan, only mark as completed if all engines are done
      // Since this is the first engine result, mark as "running" unless this is all we'll get
      const allEngines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity"];
      const completedEngines = allEngines.filter(engine => 
        companiesRankingForKeyword[engine] !== undefined && companiesRankingForKeyword[engine]!.length >= 0
      );
      
      const allEnginesCompleted = completedEngines.length >= allEngines.length;
      const hasErrors = args.error;
      
      let initialStatus: "pending" | "running" | "completed" | "failed";
      if (allEnginesCompleted) {
        initialStatus = hasErrors ? "failed" : "completed";
      } else {
        initialStatus = "running";
      }

      console.log(`[KEYWORD SYNC] NEW Keyword "${args.keyword}" engine ${aiEngine}: ${completedEngines.length}/${allEngines.length} engines complete, status: ${initialStatus}`);

      const keywordScanId = await ctx.db.insert("keywordScans", {
        userId: args.userId,
        projectId: args.projectId,
        projectScanId: args.projectScanId,
        projectScanRunId: args.projectScanRunId,
        keyword: args.keyword,
        status: initialStatus,
        companiesRankingForKeyword,
        projectRankForKeyword,
        createdAt: currentTime,
        completedAt: allEnginesCompleted ? currentTime : undefined,
        error: args.error || "",
      });

      return keywordScanId;
    }
  },
});

// Get keyword scan results for a specific scan run
export const getKeywordScansByRun = query({
  args: {
    scanRunId: v.id("projectScanRuns"),
    userId: v.id("users"),
  },
  handler: async (ctx, { scanRunId, userId }): Promise<Doc<"keywordScans">[]> => {
    // Verify access to the scan run
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun || scanRun.userId !== userId) {
      throw new Error("Scan run not found or access denied");
    }

    return await ctx.db
      .query("keywordScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();
  },
});

// Get keyword scan results for a specific keyword across all runs
export const getKeywordHistory = query({
  args: {
    keyword: v.string(),
    projectId: v.id("projects"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { keyword, projectId, userId, limit = 30 }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    const keywordScans = await ctx.db
      .query("keywordScans")
      .withIndex("by_keyword", (q) => q.eq("keyword", keyword))
      .filter((q) => 
        q.and(
          q.eq(q.field("projectId"), projectId),
          q.eq(q.field("status"), "completed")
        )
      )
      .order("desc")
      .take(limit);

    return keywordScans.map(scan => ({
      scanDate: scan.completedAt || scan.createdAt,
      rankings: scan.projectRankForKeyword,
      companiesRanking: scan.companiesRankingForKeyword,
      scanRunId: scan.projectScanRunId,
    }));
  },
});

// Get consolidated keyword results for a project (latest data)
export const getProjectKeywordResults = query({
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
      return [];
    }

    // Get all keyword results for the latest scan run
    const keywordResults = await ctx.db
      .query("keywordScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", latestScanRun._id))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    return keywordResults.map(result => ({
      keyword: result.keyword,
      rankings: result.projectRankForKeyword,
      companiesRanking: result.companiesRankingForKeyword,
      lastScanned: result.completedAt || result.createdAt,
      scanRunId: result.projectScanRunId,
    }));
  },
});

// Get competitor analysis for a keyword across all AI engines
export const getKeywordCompetitorAnalysis = query({
  args: {
    keyword: v.string(),
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { keyword, projectId, userId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get the most recent keyword scan for this keyword
    const latestKeywordScan = await ctx.db
      .query("keywordScans")
      .withIndex("by_keyword", (q) => q.eq("keyword", keyword))
      .filter((q) => 
        q.and(
          q.eq(q.field("projectId"), projectId),
          q.eq(q.field("status"), "completed")
        )
      )
      .order("desc")
      .first();

    if (!latestKeywordScan) {
      return null;
    }

    // Build comprehensive competitor analysis
    const competitorMap = new Map<string, {
      company: string;
      engines: Record<AIEngine, number | null>;
      averageRank: number;
      appearances: number;
    }>();

    const engines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity"];
    
    engines.forEach(engine => {
      const rankings = latestKeywordScan.companiesRankingForKeyword[engine] || [];
      
      rankings.forEach((company, index) => {
        if (!competitorMap.has(company)) {
          competitorMap.set(company, {
            company,
            engines: { chatgpt: null, claude: null, gemini: null, perplexity: null },
            averageRank: 0,
            appearances: 0,
          });
        }
        
        const competitor = competitorMap.get(company)!;
        competitor.engines[engine] = index + 1; // 1-based ranking
        competitor.appearances += 1;
      });
    });

    // Calculate average rankings
    const competitors = Array.from(competitorMap.values()).map(competitor => {
      const validRanks = Object.values(competitor.engines).filter(rank => rank !== null) as number[];
      competitor.averageRank = validRanks.length > 0 
        ? validRanks.reduce((sum, rank) => sum + rank, 0) / validRanks.length
        : 0;
      
      return competitor;
    });

    // Sort by average ranking (lower is better)
    competitors.sort((a, b) => {
      if (a.averageRank === 0) return 1;
      if (b.averageRank === 0) return -1;
      return a.averageRank - b.averageRank;
    });

    return {
      keyword,
      projectRank: latestKeywordScan.projectRankForKeyword,
      competitors: competitors.slice(0, 20), // Top 20 competitors
      lastUpdated: latestKeywordScan.completedAt || latestKeywordScan.createdAt,
      engines: latestKeywordScan.companiesRankingForKeyword,
    };
  },
});

// Get scan statistics for a project
export const getProjectScanStats = query({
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

    // Get all scan runs for this project
    const scanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();

    // Get keyword scan results for completed runs
    const completedRuns = scanRuns.filter(run => run.status === "completed");
    let totalKeywordScans = 0;
    let totalCost = 0;
    
    for (const run of completedRuns) {
      const keywordScans = await ctx.db
        .query("keywordScans")
        .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
        .collect();
      
      totalKeywordScans += keywordScans.length;
      // Note: Cost tracking would need to be implemented in keyword scan creation
    }

    return {
      totalScanRuns: scanRuns.length,
      completedScanRuns: completedRuns.length,
      runningScanRuns: scanRuns.filter(run => run.status === "running").length,
      failedScanRuns: scanRuns.filter(run => run.status === "failed").length,
      totalKeywordScans,
      totalCost,
      lastScanDate: completedRuns.length > 0 
        ? Math.max(...completedRuns.map(run => run.completedAt || 0))
        : null,
    };
  },
});

// Delete keyword scan results (cleanup utility)
export const deleteKeywordScansByRun = mutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    userId: v.id("users"),
  },
  handler: async (ctx, { scanRunId, userId }) => {
    // Verify access
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun || scanRun.userId !== userId) {
      throw new Error("Scan run not found or access denied");
    }

    // Get all keyword scans for this run
    const keywordScans = await ctx.db
      .query("keywordScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();

    // Delete all keyword scans
    for (const keywordScan of keywordScans) {
      await ctx.db.delete(keywordScan._id);
    }

    return { deletedCount: keywordScans.length };
  },
});

// Cleanup function to delete all keyword scans for a user
export const deleteAllKeywordScans = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, { userId }) => {
    // Get all keyword scans for this user
    const keywordScans = await ctx.db
      .query("keywordScans")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();

    // Delete all keyword scans
    for (const keywordScan of keywordScans) {
      await ctx.db.delete(keywordScan._id);
    }

    return { deleted: keywordScans.length };
  },
});

// Get keyword scans by run ID (internal)
export const getKeywordScansByRunInternal = internalQuery({
  args: { scanRunId: v.id("projectScanRuns") },
  handler: async (ctx, { scanRunId }): Promise<Doc<"keywordScans">[]> => {
    return await ctx.db
      .query("keywordScans")
      .withIndex("by_scan_run", (q: any) => q.eq("projectScanRunId", scanRunId))
      .collect();
  },
});