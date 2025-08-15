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