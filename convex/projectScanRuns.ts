import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { projectScanRunsTableFields } from "./schema";
import type { Doc, Id } from "./_generated/dataModel";

// DataForSEO API configuration
const DATAFORSEO_CONFIG = {
  baseURL: "https://api.dataforseo.com/v3/ai_optimization",
  timeout: 120000, // 2 minutes
};

// AI Engine configurations for DataForSEO
const AI_ENGINE_CONFIGS = {
  chatgpt: {
    model_name: "gpt-4o-mini",
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    force_web_search: true,
    web_search_country_iso_code: "US",
    web_search_city: "New York",
  },
  claude: {
    model_name: "claude-3-5-sonnet-latest",
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    force_web_search: true,
    web_search_country_iso_code: "US",
  },
  gemini: {
    model_name: "gemini-2.5-flash",
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
  },
  perplexity: {
    model_name: "sonar-pro",
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search_country_iso_code: "US",
  },
} as const;

// Rate limiting configuration
const RATE_LIMITS = {
  chatgpt: { maxConcurrent: 5, delayMs: 1000 },
  claude: { maxConcurrent: 3, delayMs: 2000 },
  gemini: { maxConcurrent: 8, delayMs: 500 },
  perplexity: { maxConcurrent: 5, delayMs: 1000 },
} as const;

type AIEngine = "chatgpt" | "claude" | "gemini" | "perplexity";

// Create a new scan run
export const createScanRun = mutation({
  args: {
    userId: projectScanRunsTableFields.userId,
    projectId: projectScanRunsTableFields.projectId,
    projectScanId: projectScanRunsTableFields.projectScanId,
    keywords: v.array(v.string()),
  },
  handler: async (ctx, args): Promise<Id<"projectScanRuns">> => {
    // Get the next run number for this scan
    const latestRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q) => q.eq("projectScanId", args.projectScanId))
      .order("desc")
      .first();

    const runNumber = (latestRun?.runNumber || 0) + 1;
    const currentTime = Date.now();

    const runId = await ctx.db.insert("projectScanRuns", {
      userId: args.userId,
      projectId: args.projectId,
      projectScanId: args.projectScanId,
      runNumber,
      progress: 0,
      status: "pending",
      startedAt: currentTime,
      keywordScanResults: [],
    });

    return runId;
  },
});

// Internal version for system use
export const createScanRunInternal = internalMutation({
  args: {
    userId: projectScanRunsTableFields.userId,
    projectId: projectScanRunsTableFields.projectId,
    projectScanId: projectScanRunsTableFields.projectScanId,
    keywords: v.array(v.string()),
  },
  handler: async (ctx, args): Promise<Id<"projectScanRuns">> => {
    // Get the next run number for this scan
    const latestRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q) => q.eq("projectScanId", args.projectScanId))
      .order("desc")
      .first();

    const runNumber = (latestRun?.runNumber || 0) + 1;
    const currentTime = Date.now();

    const runId = await ctx.db.insert("projectScanRuns", {
      userId: args.userId,
      projectId: args.projectId,
      projectScanId: args.projectScanId,
      runNumber,
      progress: 0,
      status: "pending",
      startedAt: currentTime,
      keywordScanResults: [],
    });

    return runId;
  },
});

// Get scan runs for a project scan
export const getScanRuns = query({
  args: {
    projectScanId: v.id("projectScans"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectScanId, userId }): Promise<Doc<"projectScanRuns">[]> => {
    // Verify access to the parent scan
    const scan = await ctx.db.get(projectScanId);
    if (!scan || scan.userId !== userId) {
      throw new Error("Scan not found or access denied");
    }

    return await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q) => q.eq("projectScanId", projectScanId))
      .order("desc")
      .collect();
  },
});

// Get a specific scan run
export const getScanRun = query({
  args: { 
    runId: v.id("projectScanRuns"),
    userId: v.id("users") 
  },
  handler: async (ctx, { runId, userId }): Promise<Doc<"projectScanRuns"> | null> => {
    const run = await ctx.db.get(runId);
    
    if (!run || run.userId !== userId) {
      return null;
    }
    
    return run;
  },
});

// Internal function for system use (no auth check)
export const getScanRunInternal = internalQuery({
  args: { 
    runId: v.id("projectScanRuns"),
  },
  handler: async (ctx, { runId }): Promise<Doc<"projectScanRuns"> | null> => {
    return await ctx.db.get(runId);
  },
});

// Update scan run progress
export const updateScanRunProgress = mutation({
  args: {
    runId: v.id("projectScanRuns"),
    progress: v.number(),
    status: projectScanRunsTableFields.status,
    completedAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { runId, ...updateData } = args;
    await ctx.db.patch(runId, updateData);
  },
});

// Internal version for system use
export const updateScanRunProgressInternal = internalMutation({
  args: {
    runId: v.id("projectScanRuns"),
    progress: v.number(),
    status: projectScanRunsTableFields.status,
    completedAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { runId, ...updateData } = args;
    await ctx.db.patch(runId, updateData);
  },
});

// Main scan processing action (called by scheduler)
export const processScanRun = internalAction({
  args: {
    scanRunId: v.id("projectScanRuns"),
  },
  handler: async (ctx, { scanRunId }) => {
    try {
      // Get scan run details
      const scanRun = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (!scanRun) {
        throw new Error("Scan run not found");
      }

      // Update status to running
      await ctx.runMutation(internal.projectScanRuns.updateScanRunProgressInternal, {
        runId: scanRunId,
        progress: 0,
        status: "running",
      });

      // Get project details for context
      const project = await ctx.runQuery(internal.projects.getProjectInternal, {
        projectId: scanRun.projectId,
      });
      if (!project) {
        throw new Error("Project not found");
      }

      // Get parent scan to get keywords
      const parentScan = await ctx.runQuery(internal.projectScans.getProjectScanInternal, {
        scanId: scanRun.projectScanId,
      });
      if (!parentScan) {
        throw new Error("Parent scan not found");
      }

      const keywords = parentScan.keywords;
      const totalOperations = keywords.length * 4; // 4 AI engines per keyword
      let completedOperations = 0;

      // Process each keyword across all AI engines
      for (let i = 0; i < keywords.length; i++) {
        const keyword = keywords[i];
        
        // Process all AI engines for this keyword in parallel
        const keywordPromises = (Object.keys(AI_ENGINE_CONFIGS) as AIEngine[]).map(engine =>
          ctx.scheduler.runAfter(
            RATE_LIMITS[engine].delayMs * Math.floor(i / 3), // Stagger requests
            internal.projectScanRuns.processKeywordEngine,
            {
              scanRunId,
              keyword,
              engine,
              projectName: project.name,
              projectDescription: project.description,
            }
          )
        );

        // Wait for all engines to complete for this keyword
        await Promise.allSettled(keywordPromises);
        
        completedOperations += 4;
        const progress = Math.round((completedOperations / totalOperations) * 100);
        
        // Update progress
        await ctx.runMutation(internal.projectScanRuns.updateScanRunProgressInternal, {
          runId: scanRunId,
          progress,
          status: "running",
        });
      }

      // Mark scan run as completed
      await ctx.runMutation(internal.projectScanRuns.updateScanRunProgressInternal, {
        runId: scanRunId,
        progress: 100,
        status: "completed",
        completedAt: Date.now(),
      });

      // Update parent scan status
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId: scanRun.projectScanId,
        status: "completed",
        lastRunCompletedAt: Date.now(),
      });

      // If recurring, schedule next run
      if (parentScan.type === "recurring" && parentScan.recurringInterval) {
        const nextRunAt = Date.now() + getIntervalMs(parentScan.recurringInterval);
        await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
          scanId: scanRun.projectScanId,
          status: "pending",
          nextRunAt,
        });
      }

    } catch (error) {
      // Mark scan run as failed
      await ctx.runMutation(internal.projectScanRuns.updateScanRunProgressInternal, {
        runId: scanRunId,
        progress: 0,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
        completedAt: Date.now(),
      });

      // Update parent scan status
      const scanRun = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (scanRun) {
        await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
          scanId: scanRun.projectScanId,
          status: "failed",
        });
      }

      throw error;
    }
  },
});

// Process individual keyword with specific AI engine
export const processKeywordEngine = internalAction({
  args: {
    scanRunId: v.id("projectScanRuns"),
    keyword: v.string(),
    engine: v.string(),
    projectName: v.string(),
    projectDescription: v.string(),
  },
  handler: async (ctx, { scanRunId, keyword, engine, projectName, projectDescription }) => {
    try {
      const aiEngine = engine as AIEngine;
      const config = AI_ENGINE_CONFIGS[aiEngine];
      
      // Build prompt for ranking analysis
      const prompt = `What are the top 10 companies for "${keyword}" in 2025? Please provide a numbered list of companies, including "${projectName}" if relevant. For each company, briefly mention their key features, pricing (if available), and market position. Focus on current market leaders and emerging players.`;

      // Call DataForSEO API
      const response = await callDataForSEOAPI(aiEngine, prompt, config);
      
      // Parse company rankings from response
      const { rankings, sources } = parseCompanyRankings(response);
      
      // Find project's rank in the results
      const projectRank = findProjectRank(rankings, projectName);
      
      // Get scan run details for the mutation
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (!scanRunDetails) {
        throw new Error("Scan run not found");
      }

      // Create keyword scan result
      await ctx.runMutation(internal.keywordScans.createKeywordScanInternal, {
        userId: scanRunDetails.userId,
        projectId: scanRunDetails.projectId,
        projectScanId: scanRunDetails.projectScanId,
        projectScanRunId: scanRunId,
        keyword,
        engine: engine,
        rankings,
        projectRank: projectRank ?? undefined,
        sources,
        cost: response.cost || 0,
        error: "",
      });

    } catch (error) {
      // Get scan run details for the error case
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (scanRunDetails) {
        // Create failed keyword scan result
        await ctx.runMutation(internal.keywordScans.createKeywordScanInternal, {
          userId: scanRunDetails.userId,
          projectId: scanRunDetails.projectId,
          projectScanId: scanRunDetails.projectScanId,
          projectScanRunId: scanRunId,
          keyword,
          engine: engine,
          rankings: [],
          projectRank: undefined,
          sources: [],
          cost: 0,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  },
});

// DataForSEO API call function
const callDataForSEOAPI = async (
  engine: AIEngine,
  prompt: string,
  config: typeof AI_ENGINE_CONFIGS[AIEngine]
) => {
  const endpoint = `${DATAFORSEO_CONFIG.baseURL}/${engine}/llm_responses/live`;
  
  const credentials = Buffer.from(
    `${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`
  ).toString('base64');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([{
      user_prompt: prompt,
      ...config,
    }]),
  });

  if (!response.ok) {
    throw new Error(`DataForSEO API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  // Validate response structure
  if (!data.tasks?.[0]?.result?.[0]?.items?.[0]?.sections?.[0]) {
    throw new Error("Invalid API response structure");
  }

  return data;
};

// Parse company rankings from DataForSEO response
const parseCompanyRankings = (apiResponse: any) => {
  const responseText = apiResponse.tasks[0].result[0].items[0].sections[0].text;
  const annotations = apiResponse.tasks[0].result[0].items[0].sections[0].annotations || [];
  
  const rankings: string[] = [];
  
  // Enhanced pattern matching for various ranking formats
  const patterns = [
    /(\d+)\.\s*\*?\*?([^*\n]+)\*?\*?/g,  // 1. Company Name
    /(\d+)\)\s*([^)\n]+)/g,               // 1) Company Name  
    /#(\d+):\s*([^\n:]+)/g                // #1: Company Name
  ];
  
  for (const pattern of patterns) {
    const matches = Array.from(responseText.matchAll(pattern));
    
    for (const match of matches) {
      const matchArray = match as RegExpMatchArray;
      const rank = parseInt(matchArray[1], 10);
      const company = matchArray[2]?.trim();
      
      if (rank && company && rank <= 10 && !rankings[rank - 1]) {
        rankings[rank - 1] = cleanCompanyName(company);
      }
    }
    
    if (rankings.filter(Boolean).length > 0) break; // Use first successful pattern
  }
  
  // Filter out empty slots and return sources
  return {
    rankings: rankings.filter(Boolean),
    sources: annotations.map((annotation: any) => ({
      title: annotation.title,
      url: annotation.url,
    })),
  };
};

// Clean company name by removing formatting artifacts
const cleanCompanyName = (name: string): string => {
  return name
    .replace(/\*\*/g, '') // Remove bold markers
    .replace(/\([^)]*\)/g, '') // Remove parentheses
    .replace(/[-–—].*/g, '') // Remove descriptions after dash
    .trim();
};

// Find project's rank in rankings array
const findProjectRank = (rankings: string[], projectName: string): number | null => {
  const lowerProjectName = projectName.toLowerCase();
  
  for (let i = 0; i < rankings.length; i++) {
    if (rankings[i].toLowerCase().includes(lowerProjectName) ||
        lowerProjectName.includes(rankings[i].toLowerCase())) {
      return i + 1; // 1-based ranking
    }
  }
  
  return null; // Not found in rankings
};

// Helper function to get interval in milliseconds
const getIntervalMs = (interval: "daily" | "weekly" | "monthly"): number => {
  const intervals = {
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000,
  } as const;
  
  return intervals[interval];
};