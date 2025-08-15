import { v } from "convex/values";
import { mutation, query, internalQuery } from "./_generated/server";
import { projectsTableFields } from "./schema";

// Get all projects for a specific user
export const getUserProjects = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    return projects;
  },
});

// Get a single project by ID
export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});

// Internal function to get project details
export const getProjectInternal = internalQuery({
  args: {
    projectId: v.id("projects"),
  },
  handler: async (ctx, { projectId }) => {
    return await ctx.db.get(projectId);
  },
});

// Create a new project
export const createProject = mutation({
  args: {
    userId: v.id("users"),
    name: projectsTableFields.name,
    website: v.optional(projectsTableFields.website),
    logo: v.optional(projectsTableFields.logo),
    description: projectsTableFields.description,
    keywords: projectsTableFields.keywords,
  },
  handler: async (ctx, args) => {
    const projectId = await ctx.db.insert("projects", {
      userId: args.userId,
      name: args.name,
      website: args.website,
      logo: args.logo,
      description: args.description,
      keywords: args.keywords,
      createdAt: Date.now(),
      updatedAt: Date.now(),

    });

    return projectId;
  },
});

// Update an existing project
export const updateProject = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.optional(projectsTableFields.name),
    website: v.optional(projectsTableFields.website),
    logo: v.optional(projectsTableFields.logo),
    description: v.optional(projectsTableFields.description),
    keywords: v.optional(projectsTableFields.keywords),
  },
  handler: async (ctx, args) => {
    const { projectId, ...updateFields } = args;
    
    await ctx.db.patch(args.projectId, {
      ...updateFields,
      updatedAt: Date.now(),
    });

    return args.projectId;
  },
});

// Delete a project
export const deleteProject = mutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {

    // Delete associated scans and runs
    const scans = await ctx.db
      .query("projectScans")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    for (const scan of scans) {
      // Delete scan runs
      const runs = await ctx.db
        .query("projectScanRuns")
        .withIndex("by_project_scan", (q) => q.eq("projectScanId", scan._id))
        .collect();

      for (const run of runs) {
        // Delete keyword scans
        const keywordScans = await ctx.db
          .query("keywordScans")
          .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
          .collect();

        for (const keywordScan of keywordScans) {
          await ctx.db.delete(keywordScan._id);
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
    userId: v.id("users") 
  },
  handler: async (ctx, args) => {
    // Get the project to access its keywords
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Get the latest scan run for this project
    const latestScanRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .first();

    if (!latestScanRun) {
      // Return keywords without ranking data if no scans exist
      return project.keywords.map(keyword => ({
        keyword,
        hasRankingData: false,
        searchEngines: {
          chatgpt: null,
          perplexity: null,
          claude: null,
          gemini: null
        }
      }));
    }

    // Get keyword scan results for the latest run
    const keywordScans = await ctx.db
      .query("keywordScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", latestScanRun._id))
      .collect();

    // Map keywords with their ranking data
    const keywordsWithRankings = project.keywords.map(keyword => {
      const scanResult = keywordScans.find(scan => scan.keyword === keyword);
      
      if (scanResult && scanResult.status === "completed") {
        return {
          keyword,
          hasRankingData: true,
          searchEngines: scanResult.projectRankForKeyword,
          companiesRanking: scanResult.companiesRankingForKeyword,
          lastScanned: scanResult.completedAt || scanResult.createdAt
        };
      }
      
      return {
        keyword,
        hasRankingData: false,
        searchEngines: {
          chatgpt: null,
          perplexity: null,
          claude: null,
          gemini: null
        }
      };
    });

    return keywordsWithRankings;
  },
});

// Get aggregated keyword data from all scan runs
export const getProjectKeywordsAggregated = query({
  args: { 
    projectId: v.id("projects"),
    userId: v.id("users") 
  },
  handler: async (ctx, args) => {
    // Get the project to access its keywords
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Get all keyword scans for this project that are completed
    const keywordScans = await ctx.db
      .query("keywordScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("projectId"), args.projectId),
          q.eq(q.field("status"), "completed")
        )
      )
      .collect();

    // Aggregate data by keyword
    const keywordMap = new Map<string, {
      keyword: string;
      scanCount: number;
      totalRankings: {
        chatgpt: number[];
        perplexity: number[];
        claude: number[];
        gemini: number[];
      };
      averageRankings: {
        chatgpt: number | null;
        perplexity: number | null;
        claude: number | null;
        gemini: number | null;
      };
      hasRankingData: boolean;
    }>();

    // Initialize all project keywords
    project.keywords.forEach(keyword => {
      keywordMap.set(keyword, {
        keyword,
        scanCount: 0,
        totalRankings: {
          chatgpt: [],
          perplexity: [],
          claude: [],
          gemini: []
        },
        averageRankings: {
          chatgpt: null,
          perplexity: null,
          claude: null,
          gemini: null
        },
        hasRankingData: false
      });
    });

    // Aggregate rankings from all scans
    keywordScans.forEach(scan => {
      const keywordData = keywordMap.get(scan.keyword);
      if (keywordData && scan.projectRankForKeyword) {
        keywordData.scanCount++;
        keywordData.hasRankingData = true;

        // Add rankings to arrays
        if (scan.projectRankForKeyword.chatgpt) {
          keywordData.totalRankings.chatgpt.push(scan.projectRankForKeyword.chatgpt);
        }
        if (scan.projectRankForKeyword.perplexity) {
          keywordData.totalRankings.perplexity.push(scan.projectRankForKeyword.perplexity);
        }
        if (scan.projectRankForKeyword.claude) {
          keywordData.totalRankings.claude.push(scan.projectRankForKeyword.claude);
        }
        if (scan.projectRankForKeyword.gemini) {
          keywordData.totalRankings.gemini.push(scan.projectRankForKeyword.gemini);
        }
      }
    });

    // Calculate averages
    keywordMap.forEach(keywordData => {
      // Calculate average for each search engine
      keywordData.averageRankings.chatgpt = keywordData.totalRankings.chatgpt.length > 0 
        ? Math.round(keywordData.totalRankings.chatgpt.reduce((sum, rank) => sum + rank, 0) / keywordData.totalRankings.chatgpt.length)
        : null;
      
      keywordData.averageRankings.perplexity = keywordData.totalRankings.perplexity.length > 0
        ? Math.round(keywordData.totalRankings.perplexity.reduce((sum, rank) => sum + rank, 0) / keywordData.totalRankings.perplexity.length)
        : null;
      
      keywordData.averageRankings.claude = keywordData.totalRankings.claude.length > 0
        ? Math.round(keywordData.totalRankings.claude.reduce((sum, rank) => sum + rank, 0) / keywordData.totalRankings.claude.length)
        : null;
      
      keywordData.averageRankings.gemini = keywordData.totalRankings.gemini.length > 0
        ? Math.round(keywordData.totalRankings.gemini.reduce((sum, rank) => sum + rank, 0) / keywordData.totalRankings.gemini.length)
        : null;
    });

    // Return the aggregated data
    return Array.from(keywordMap.values()).map(keywordData => ({
      keyword: keywordData.keyword,
      hasRankingData: keywordData.hasRankingData,
      scanCount: keywordData.scanCount,
      searchEngines: keywordData.averageRankings
    }));
  },
});

// Get ranking trends for project dashboard chart
export const getProjectRankingTrends = query({
  args: { 
    projectId: v.id("projects"),
    userId: v.id("users"),
    days: v.optional(v.number()) // Number of days to look back, default 30
  },
  handler: async (ctx, args) => {
    // Verify project access
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    const daysBack = args.days || 30;
    const startDate = Date.now() - (daysBack * 24 * 60 * 60 * 1000);

    // Get all completed keyword scans for this project in the time range
    const keywordScans = await ctx.db
      .query("keywordScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("projectId"), args.projectId),
          q.eq(q.field("status"), "completed"),
          q.gte(q.field("completedAt"), startDate)
        )
      )
      .collect();

    // Group scans by date and calculate averages
    const dateGroups = new Map<string, {
      date: string;
      rankings: {
        chatgpt: number[];
        perplexity: number[];
        claude: number[];
        gemini: number[];
      };
      keywordCount: number;
    }>();

    keywordScans.forEach(scan => {
      if (!scan.completedAt || !scan.projectRankForKeyword) return;

      // Format date to group by day (YYYY-MM-DD)
      const date = new Date(scan.completedAt).toISOString().split('T')[0];
      
      if (!dateGroups.has(date)) {
        dateGroups.set(date, {
          date,
          rankings: {
            chatgpt: [],
            perplexity: [],
            claude: [],
            gemini: []
          },
          keywordCount: 0
        });
      }

      const group = dateGroups.get(date)!;
      group.keywordCount++;

      // Add rankings to arrays
      if (scan.projectRankForKeyword.chatgpt) {
        group.rankings.chatgpt.push(scan.projectRankForKeyword.chatgpt);
      }
      if (scan.projectRankForKeyword.perplexity) {
        group.rankings.perplexity.push(scan.projectRankForKeyword.perplexity);
      }
      if (scan.projectRankForKeyword.claude) {
        group.rankings.claude.push(scan.projectRankForKeyword.claude);
      }
      if (scan.projectRankForKeyword.gemini) {
        group.rankings.gemini.push(scan.projectRankForKeyword.gemini);
      }
    });

    // Calculate daily averages and handle missing data
    const trendData = Array.from(dateGroups.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(group => {
        const averages = {
          chatgpt: group.rankings.chatgpt.length > 0 
            ? group.rankings.chatgpt.reduce((sum, rank) => sum + rank, 0) / group.rankings.chatgpt.length
            : null,
          perplexity: group.rankings.perplexity.length > 0
            ? group.rankings.perplexity.reduce((sum, rank) => sum + rank, 0) / group.rankings.perplexity.length
            : null,
          claude: group.rankings.claude.length > 0
            ? group.rankings.claude.reduce((sum, rank) => sum + rank, 0) / group.rankings.claude.length
            : null,
          gemini: group.rankings.gemini.length > 0
            ? group.rankings.gemini.reduce((sum, rank) => sum + rank, 0) / group.rankings.gemini.length
            : null,
        };

        return {
          date: group.date,
          rawAverages: averages,
          keywordCount: group.keywordCount,
          hasData: Object.values(averages).some(val => val !== null)
        };
      });

    // Fill missing values with smart interpolation/averaging
    const filledData = fillMissingRankings(trendData);

    return {
      trends: filledData,
      totalDataPoints: trendData.length,
      hasAnyData: trendData.some(d => d.hasData)
    };
  },
});

// Helper function to intelligently fill missing ranking data
const fillMissingRankings = (trendData: any[]) => {
  if (trendData.length === 0) return [];

  return trendData.map((dataPoint, index) => {
    const filled = { ...dataPoint };
    
    // For each search engine, fill missing values
    (['chatgpt', 'perplexity', 'claude', 'gemini'] as const).forEach(engine => {
      if (filled.rawAverages[engine] === null) {
        // Strategy 1: Use global average for this engine if available
        const allValues = trendData
          .map(d => d.rawAverages[engine])
          .filter((val): val is number => val !== null);
        
        if (allValues.length > 0) {
          filled.rawAverages[engine] = allValues.reduce((sum, val) => sum + val, 0) / allValues.length;
        } else {
          // Strategy 2: Use average of other engines for this date
          const otherEngineValues = Object.entries(filled.rawAverages)
            .filter(([key, val]) => key !== engine && val !== null)
            .map(([_, val]) => val as number);
          
          if (otherEngineValues.length > 0) {
            filled.rawAverages[engine] = otherEngineValues.reduce((sum, val) => sum + val, 0) / otherEngineValues.length;
          }
          // If no data at all, leave as null and chart will handle it
        }
      }
    });

    return {
      date: formatDateForChart(filled.date),
      ChatGPT: filled.rawAverages.chatgpt ? Math.min(filled.rawAverages.chatgpt, 20) : null, // Cap at 20
      Perplexity: filled.rawAverages.perplexity ? Math.min(filled.rawAverages.perplexity, 20) : null,
      Claude: filled.rawAverages.claude ? Math.min(filled.rawAverages.claude, 20) : null,
      Gemini: filled.rawAverages.gemini ? Math.min(filled.rawAverages.gemini, 20) : null,
      keywords: filled.keywordCount
    };
  });
};

// Helper to format date for chart display
const formatDateForChart = (dateString: string): string => {
  const date = new Date(dateString);
  const month = date.toLocaleString('en-US', { month: 'short' });
  const day = date.getDate();
  return `${month} ${day}`;
};

// Get keyword scan history for trend analysis
export const getKeywordHistory = query({
  args: { 
    projectId: v.id("projects"),
    keyword: v.string(),
    userId: v.id("users"),
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    // Verify project access
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Get keyword scan results for this keyword, ordered by creation date
    const keywordScans = await ctx.db
      .query("keywordScans")
      .filter((q) => 
        q.and(
          q.eq(q.field("projectId"), args.projectId),
          q.eq(q.field("keyword"), args.keyword),
          q.eq(q.field("status"), "completed")
        )
      )
      .order("desc")
      .take(args.limit || 30);

    return keywordScans.map(scan => ({
      scanDate: scan.completedAt || scan.createdAt,
      rankings: scan.projectRankForKeyword,
      companiesRanking: scan.companiesRankingForKeyword
    }));
  },
});

// Add keywords to a project
export const addKeywordsToProject = mutation({
  args: {
    projectId: v.id("projects"),
    keywords: v.array(v.string()),
    userId: v.id("users")
  },
  handler: async (ctx, args) => {
    // Verify project access
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Get unique keywords (avoid duplicates)
    const existingKeywords = new Set(project.keywords);
    const newKeywords = args.keywords.filter(keyword => 
      keyword.trim() && !existingKeywords.has(keyword.trim())
    );

    if (newKeywords.length === 0) {
      return { addedCount: 0, keywords: project.keywords };
    }

    // Update project with new keywords
    const updatedKeywords = [...project.keywords, ...newKeywords];
    await ctx.db.patch(args.projectId, {
      keywords: updatedKeywords,
      updatedAt: Date.now()
    });

    return { addedCount: newKeywords.length, keywords: updatedKeywords };
  },
});

// Remove keywords from a project
export const removeKeywordsFromProject = mutation({
  args: {
    projectId: v.id("projects"),
    keywords: v.array(v.string()),
    userId: v.id("users")
  },
  handler: async (ctx, args) => {
    // Verify project access
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Remove specified keywords
    const keywordsToRemove = new Set(args.keywords);
    const updatedKeywords = project.keywords.filter(keyword => 
      !keywordsToRemove.has(keyword)
    );

    // Update project
    await ctx.db.patch(args.projectId, {
      keywords: updatedKeywords,
      updatedAt: Date.now()
    });

    return { 
      removedCount: project.keywords.length - updatedKeywords.length, 
      keywords: updatedKeywords 
    };
  },
});

// Update/replace all keywords for a project
export const updateProjectKeywords = mutation({
  args: {
    projectId: v.id("projects"),
    keywords: v.array(v.string()),
    userId: v.id("users")
  },
  handler: async (ctx, args) => {
    // Verify project access
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or access denied");
    }

    // Filter out empty keywords and remove duplicates
    const cleanKeywords = [...new Set(
      args.keywords
        .map(k => k.trim())
        .filter(k => k.length > 0)
    )];

    // Update project
    await ctx.db.patch(args.projectId, {
      keywords: cleanKeywords,
      updatedAt: Date.now()
    });

    return { keywords: cleanKeywords };
  },
});