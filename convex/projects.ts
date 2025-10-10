import { v } from "convex/values";
import { mutation, query, internalQuery, internalAction, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { projectsTableFields } from "./schema";
import { logAudit, logInfo } from "./utils/logger";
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
    userId: v.optional(v.id("users")),
    isShareMode: v.optional(v.boolean()),
  },
  handler: async (ctx, { projectId, userId, isShareMode }): Promise<Doc<"projects"> | null> => {
    const project = await ctx.db.get(projectId);
    
    if (!project) {
      return null;
    }
    
    // If share mode, skip user check
    if (isShareMode) {
      return project;
    }
    
    // Otherwise require userId match
    if (!userId || project.userId !== userId) {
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

// Public function for share access (no auth check)
export const getPublicProject = query({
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
    testMode: projectsTableFields.testMode,
    country: projectsTableFields.country,
    city: projectsTableFields.city,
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
      testMode: args.testMode,
      country: args.country,
      city: args.city,
      createdAt: currentTime,
      updatedAt: currentTime,
    });

    // If this is a test mode project, seed it with comprehensive historical data
    if (args.testMode) {
      await ctx.scheduler.runAfter(2000, internal.projects.seedTestModeProjectData, {
        projectId,
        userId: args.userId,
        projectName: args.name,
        keywords: args.keywords,
      });
    }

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
    testMode: v.optional(projectsTableFields.testMode),
    country: v.optional(projectsTableFields.country),
    city: v.optional(projectsTableFields.city),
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
// Get project keywords with comprehensive ranking data across ALL scans (single source of truth)
export const getProjectKeywords = query({
  args: {
    projectId: v.id("projects"),
    userId: v.optional(v.id("users")),
    isShareMode: v.optional(v.boolean()),
  },
  handler: async (ctx, { projectId, userId, isShareMode }) => {
    // Verify project access only if not in share mode
    const project = await ctx.db.get(projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    
    if (!isShareMode) {
      if (!userId || project.userId !== userId) {
        throw new Error("Project access denied");
      }
    }

    if (!project.keywords || project.keywords.length === 0) {
      return [];
    }

    // Get ALL completed engine results for this project (across all scan runs)
    const allEngineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("asc") // Consistent ordering by creation time
      .collect();

    // Group by keyword to calculate comprehensive averages
    const keywordMap = new Map<string, {
      keyword: string;
      allRanks: {
        chatgpt: number[];
        claude: number[];
        gemini: number[];
        perplexity: number[];
        google_ai_overview: number[];
        google_organic: number[];
      };
      latestRanks: {
        chatgpt: number | null;
        claude: number | null;
        gemini: number | null;
        perplexity: number | null;
        google_ai_overview: number | null;
        google_organic: number | null;
      };
      averageRank: number | null;
      lastScanned: number | null;
      totalScans: number;
    }>();

    // Initialize all project keywords
    project.keywords.forEach(keyword => {
      keywordMap.set(keyword, {
        keyword,
        allRanks: {
          chatgpt: [],
          claude: [],
          gemini: [],
          perplexity: [],
          google_ai_overview: [],
          google_organic: [],
        },
        latestRanks: {
          chatgpt: null,
          claude: null,
          gemini: null,
          perplexity: null,
          google_ai_overview: null,
          google_organic: null,
        },
        averageRank: null,
        lastScanned: null,
        totalScans: 0,
      });
    });

    // Collect ALL ranking data across all scans
    allEngineResults.forEach(result => {
      if (keywordMap.has(result.keyword) && result.projectRank) {
        const keywordData = keywordMap.get(result.keyword)!;
        
        // Add rank to comprehensive list
        keywordData.allRanks[result.engine].push(result.projectRank);
        
        // Track last scanned time
        if (result.completedAt) {
          keywordData.lastScanned = Math.max(
            keywordData.lastScanned || 0,
            result.completedAt
          );
        }
      }
    });

    // Get latest rankings for each engine (for display purposes)
    const latestScanRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .first();

    if (latestScanRun) {
      const latestEngineResults = await ctx.db
        .query("keywordEngineScans")
        .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", latestScanRun._id))
        .filter((q) => q.eq(q.field("status"), "completed"))
        .collect();

      latestEngineResults.forEach(result => {
        if (keywordMap.has(result.keyword)) {
          const keywordData = keywordMap.get(result.keyword)!;
          keywordData.latestRanks[result.engine] = result.projectRank || null;
        }
      });
    }

    // Calculate comprehensive averages across ALL scans
    Array.from(keywordMap.values()).forEach(keywordData => {
      // Calculate average rank across ALL historical data
      const allValidRanks = [
        ...keywordData.allRanks.chatgpt,
        ...keywordData.allRanks.claude,
        ...keywordData.allRanks.gemini,
        ...keywordData.allRanks.perplexity,
        ...keywordData.allRanks.google_ai_overview,
        ...keywordData.allRanks.google_organic,
      ];
      
      keywordData.averageRank = allValidRanks.length > 0 
        ? allValidRanks.reduce((sum, rank) => sum + rank, 0) / allValidRanks.length
        : null;

      // Count total unique scans for this keyword
      const scanCounts = [
        keywordData.allRanks.chatgpt.length,
        keywordData.allRanks.claude.length,
        keywordData.allRanks.gemini.length,
        keywordData.allRanks.perplexity.length,
        keywordData.allRanks.google_ai_overview.length,
        keywordData.allRanks.google_organic.length,
      ];
      keywordData.totalScans = Math.max(...scanCounts, 0);
    });

    // Return data in expected format
    return Array.from(keywordMap.values()).map(keywordData => ({
      keyword: keywordData.keyword,
      chatgpt: keywordData.latestRanks.chatgpt,
      claude: keywordData.latestRanks.claude,
      gemini: keywordData.latestRanks.gemini,
      perplexity: keywordData.latestRanks.perplexity,
      google_ai_overview: keywordData.latestRanks.google_ai_overview,
      google_organic: keywordData.latestRanks.google_organic,
      averageRank: keywordData.averageRank, // This is now the comprehensive average across ALL scans
      lastScanned: keywordData.lastScanned,
      totalScans: keywordData.totalScans,
      // Additional comprehensive data
      comprehensiveRankCounts: {
        chatgpt: keywordData.allRanks.chatgpt.length,
        claude: keywordData.allRanks.claude.length, 
        gemini: keywordData.allRanks.gemini.length,
        perplexity: keywordData.allRanks.perplexity.length,
        google_ai_overview: keywordData.allRanks.google_ai_overview.length,
        google_organic: keywordData.allRanks.google_organic.length,
      }
    }));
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
      .take(limit * 6); // 6 engines per scan run

    // Group by scan run
    const scanRunMap = new Map<string, {
      scanRunId: Id<"projectScanRuns">;
      scanDate: number;
      chatgpt: number | null;
      claude: number | null;
      gemini: number | null;
      perplexity: number | null;
      google_ai_overview: number | null;
      google_organic: number | null;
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
          google_ai_overview: null,
          google_organic: null,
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
    userId: v.optional(v.id("users")),
    isShareMode: v.optional(v.boolean()),
  },
  handler: async (ctx, { projectId, userId, isShareMode }) => {
    // Verify project access only if not in share mode
    const project = await ctx.db.get(projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    
    if (!isShareMode) {
      if (!userId || project.userId !== userId) {
        throw new Error("Project access denied");
      }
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

// Comprehensive test data seeding for test mode projects
export const seedTestModeProjectData = internalAction({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
    projectName: v.string(),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { projectId, userId, projectName, keywords }) => {
    const now = Date.now();
    
    // Generate historical scan dates (last 30 days with some scans)
    const scanDates = [
      now - (30 * 24 * 60 * 60 * 1000), // 30 days ago
      now - (21 * 24 * 60 * 60 * 1000), // 21 days ago  
      now - (14 * 24 * 60 * 60 * 1000), // 14 days ago
      now - (7 * 24 * 60 * 60 * 1000),  // 7 days ago
      now - (3 * 24 * 60 * 60 * 1000),  // 3 days ago
      now - (1 * 24 * 60 * 60 * 1000),  // 1 day ago
    ];

    // Sample AI companies for rankings with competitive positioning
    const sampleCompanies = [
      "OpenAI", "Anthropic", "Google", "Microsoft", "Meta",
      "DeepMind", "Hugging Face", "Cohere", "Perplexity AI", "Scale AI",
      "Pinecone", "Weaviate", "LangChain", "Replicate", "Together AI",
      "Mistral AI", "Stability AI", "Runway ML", "DataBricks", "Snowflake",
      "Cerebras", "Character.AI", "Jasper", "Copy.ai", "Notion AI",
      "Semrush", "Moz", "SEMrush", "SpyFu", "Screaming Frog" // SEO competitors
    ];

    const engines: ("chatgpt" | "claude" | "gemini" | "perplexity" | "google_ai_overview" | "google_organic")[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview", "google_organic"];

    console.log(`Seeding test data for project ${projectName} with ${keywords.length} keywords across ${scanDates.length} historical dates`);

    // Create historical scans and runs
    for (let scanIndex = 0; scanIndex < scanDates.length; scanIndex++) {
      const scanDate = scanDates[scanIndex];
      const isLatest = scanIndex === scanDates.length - 1;
      const isRecurring = scanIndex === 0; // Make first scan recurring

      // Create a project scan
      const scanId = await ctx.runMutation(internal.projects.createTestModeProjectScan, {
        userId,
        projectId,
        keywords,
        scanDate,
        isRecurring,
      });

      // Create a scan run
      const scanRunId = await ctx.runMutation(internal.projects.createTestModeProjectScanRun, {
        userId,
        projectId,
        projectScanId: scanId,
        runNumber: 1,
        scanDate,
      });

      // Create keyword engine scans with trending data
      for (let keywordIndex = 0; keywordIndex < keywords.length; keywordIndex++) {
        const keyword = keywords[keywordIndex];
        
        for (const engine of engines) {
          // Create realistic ranking trends over time
          const baseRank = Math.floor(Math.random() * 15) + 1; // Base rank 1-15
          const trendDirection = Math.random() > 0.6 ? 1 : -1; // 40% improving, 60% declining/stable
          const volatility = Math.random() * 2; // How much it varies
          
          // Calculate rank for this time period (create trending effect)
          let currentRank = baseRank;
          if (!isLatest) {
            const ageIndex = scanDates.length - scanIndex - 1; // 0 for oldest, increasing for newer
            const trendEffect = Math.floor(trendDirection * ageIndex * 0.7); // Gradual trend
            const randomVariation = Math.floor((Math.random() - 0.5) * volatility);
            currentRank = Math.max(1, Math.min(20, baseRank + trendEffect + randomVariation));
          }

          // Determine if project appears in rankings (higher chance for SEO-related keywords)
          const isRelevantKeyword = keyword.toLowerCase().includes('seo') || 
                                   keyword.toLowerCase().includes('backlink') || 
                                   keyword.toLowerCase().includes('keyword');
          const shouldIncludeProject = Math.random() > (isRelevantKeyword ? 0.15 : 0.3); // 85% vs 70% chance
          const projectRank = shouldIncludeProject ? currentRank : undefined;

          // Create shuffled company rankings with realistic SEO tool competition
          const shuffled = [...sampleCompanies].sort(() => Math.random() - 0.5);
          const rankings = shuffled.slice(0, 16 + Math.floor(Math.random() * 4)); // 16-20 companies

          // Do not inject the project name into rankings; we record projectRank only

          // Create realistic sources
          const sources = [
            { title: `${engine.toUpperCase()} Results for "${keyword}"`, url: `https://${engine}.example.com/search?q=${encodeURIComponent(keyword)}` },
            { title: "SEO Tools Comparison 2024", url: "https://searchengineland.com/seo-tools-comparison" },
            { title: "Best Marketing Software Rankings", url: "https://g2.com/categories/seo" },
            { title: "Digital Marketing Tool Reviews", url: "https://capterra.com/seo-software/" }
          ];

          // Insert keyword engine scan
          await ctx.runMutation(internal.projects.createTestModeKeywordEngineScan, {
            userId,
            projectId,
            projectScanId: scanId,
            projectScanRunId: scanRunId,
            keyword,
            engine,
            rankings,
            projectRank,
            sources,
            scanDate,
          });
        }
      }

      // Mark scan run as completed
      await ctx.runMutation(internal.projects.completeTestModeScanRun, {
        scanRunId,
        scanDate,
      });

      // Update parent scan status
      await ctx.runMutation(internal.projects.completeTestModeProjectScan, {
        scanId,
        scanDate,
        isRecurring,
      });
    }

    console.log(`Successfully seeded test data for project ${projectName}:
    - ${scanDates.length} historical scans
    - ${keywords.length * engines.length * scanDates.length} keyword engine results
    - Trending data for competitive analysis
    - Realistic SEO industry positioning`);
  },
});

// Helper functions for test mode data seeding
export const createTestModeProjectScan = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("projects"),
    keywords: v.array(v.string()),
    scanDate: v.number(),
    isRecurring: v.boolean(),
  },
  handler: async (ctx, { userId, projectId, keywords, scanDate, isRecurring }) => {
    const nextRunAt = isRecurring ? scanDate + (7 * 24 * 60 * 60 * 1000) : undefined; // Weekly if recurring
    
    return await ctx.db.insert("projectScans", {
      userId,
      projectId,
      status: "completed",
      keywords,
      type: isRecurring ? "recurring" : "one-time",
      recurringInterval: isRecurring ? "weekly" : undefined,
      testMode: true, // All test mode scans are marked as test
      createdAt: scanDate,
      lastRunCompletedAt: scanDate,
      nextRunAt,
    });
  },
});

export const createTestModeProjectScanRun = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("projects"),
    projectScanId: v.id("projectScans"),
    runNumber: v.number(),
    scanDate: v.number(),
  },
  handler: async (ctx, { userId, projectId, projectScanId, runNumber, scanDate }) => {
    return await ctx.db.insert("projectScanRuns", {
      userId,
      projectId,
      projectScanId,
      runNumber,
      progress: 100,
      status: "completed",
      startedAt: scanDate - 10000, // Started 10 seconds before completion
      completedAt: scanDate,
    });
  },
});

export const createTestModeKeywordEngineScan = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("projects"),
    projectScanId: v.id("projectScans"),
    projectScanRunId: v.id("projectScanRuns"),
    keyword: v.string(),
    engine: v.union(v.literal("chatgpt"), v.literal("claude"), v.literal("gemini"), v.literal("perplexity"), v.literal("google_ai_overview"), v.literal("google_organic")),
    rankings: v.array(v.string()),
    projectRank: v.optional(v.number()),
    sources: v.array(v.object({
      title: v.string(),
      url: v.string(),
    })),
    scanDate: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("keywordEngineScans", {
      userId: args.userId,
      projectId: args.projectId,
      projectScanId: args.projectScanId,
      projectScanRunId: args.projectScanRunId,
      keyword: args.keyword,
      engine: args.engine,
      rankings: args.rankings,
      projectRank: args.projectRank,
      sources: args.sources,
      cost: 0, // Zero cost for test mode
      status: "completed",
      createdAt: args.scanDate - 5000, // Started 5 seconds before completion
      completedAt: args.scanDate,
    });
  },
});

export const completeTestModeScanRun = internalMutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    scanDate: v.number(),
  },
  handler: async (ctx, { scanRunId, scanDate }) => {
    await ctx.db.patch(scanRunId, {
      status: "completed",
      progress: 100,
      completedAt: scanDate,
    });
  },
});

export const completeTestModeProjectScan = internalMutation({
  args: {
    scanId: v.id("projectScans"),
    scanDate: v.number(),
    isRecurring: v.boolean(),
  },
  handler: async (ctx, { scanId, scanDate, isRecurring }) => {
    const targetStatus = isRecurring ? "scheduled" : "completed";
    const nextRunAt = isRecurring ? scanDate + (7 * 24 * 60 * 60 * 1000) : undefined;
    
    await ctx.db.patch(scanId, {
      status: targetStatus,
      lastRunCompletedAt: scanDate,
      nextRunAt,
    });
  },
});

// DANGER: Complete user data flush - removes ALL user data
// This is for testing/development only
export const flushAllUserData = mutation({
  args: {
    userId: v.id("users"),
    confirmEmail: v.string(), // Safety check
  },
  handler: async (ctx, { userId, confirmEmail }) => {
    // Safety check - must confirm with email
    if (confirmEmail !== "hassanhamza930@gmail.com") {
      throw new Error("Invalid confirmation email - data flush aborted");
    }

    logAudit("user.flush.start", { convexUserId: userId });
    let totalDeleted = 0;

    // 1. Get all projects for this user
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    logInfo("user.flush.projects_found", { convexUserId: userId }, { count: projects.length });

    // 2. For each project, cascade delete everything
    for (const project of projects) {
      logInfo("user.flush.deleting_project", { convexUserId: userId }, { projectId: project._id, name: project.name });

      // Get all scans for this project
      const scans = await ctx.db
        .query("projectScans")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();

      for (const scan of scans) {
        // Get all scan runs for this scan
        const scanRuns = await ctx.db
          .query("projectScanRuns")
          .withIndex("by_project_scan", (q) => q.eq("projectScanId", scan._id))
          .collect();

        for (const run of scanRuns) {
          // Delete all keyword engine results for this run
          const keywordResults = await ctx.db
            .query("keywordEngineScans")
            .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", run._id))
            .collect();

          for (const result of keywordResults) {
            await ctx.db.delete(result._id);
            totalDeleted++;
          }

          // Delete the scan run
          await ctx.db.delete(run._id);
          totalDeleted++;
        }

        // Delete the scan
        await ctx.db.delete(scan._id);
        totalDeleted++;
      }

      // Delete the project
      await ctx.db.delete(project._id);
      totalDeleted++;
    }

    // 3. Clean up any orphaned data (just in case)
    
    // Clean up any orphaned scan runs
    const orphanedScanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const run of orphanedScanRuns) {
      await ctx.db.delete(run._id);
      totalDeleted++;
    }

    // Clean up any orphaned keyword results
    const orphanedKeywordResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const result of orphanedKeywordResults) {
      await ctx.db.delete(result._id);
      totalDeleted++;
    }

    // Clean up any orphaned project scans
    const orphanedScans = await ctx.db
      .query("projectScans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const scan of orphanedScans) {
      await ctx.db.delete(scan._id);
      totalDeleted++;
    }

    logAudit("user.flush.complete", { convexUserId: userId }, { totalDeleted });

    return {
      success: true,
      totalDeleted,
      message: `Flushed all data for user. ${totalDeleted} records deleted.`
    };
  },
});

// Internal query to get all non-test projects (for global caching)
export const getNonTestProjectsInternal = internalQuery({
  args: {},
  handler: async (ctx): Promise<Doc<"projects">[]> => {
    return await ctx.db
      .query("projects")
      .filter((q) => q.or(
        q.eq(q.field("testMode"), false),
        q.eq(q.field("testMode"), undefined)
      ))
      .collect();
  },
});
