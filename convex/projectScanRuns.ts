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
    web_search: true,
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

// Helper function to get interval in milliseconds
const getIntervalMs = (interval: "daily" | "weekly" | "monthly"): number => {
  const intervals = {
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000,
  } as const;
  
  return intervals[interval];
};

// Helper function to atomically update parent scan status (prevents race conditions)
const updateParentScanStatusAtomically = async (ctx: any, scanId: Id<"projectScans">) => {
  try {
    // Get fresh parent scan status and latest scan run
    const parentScan = await ctx.runQuery(internal.projectScans.getProjectScanInternal, {
      scanId,
    });
    
    if (!parentScan) {
      console.log(`Parent scan ${scanId} not found`);
      return;
    }

    // Get the latest scan run to determine actual status
    const latestRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q: any) => q.eq("projectScanId", scanId))
      .order("desc")
      .first();

    if (!latestRun) {
      console.log(`No scan runs found for parent scan ${scanId}`);
      return;
    }

    // Determine target status based on latest run status
    let targetStatus: string;
    if (latestRun.status === "completed") {
      targetStatus = parentScan.type === "recurring" ? "scheduled" : "completed";
    } else if (latestRun.status === "failed") {
      targetStatus = "failed";
    } else {
      // Still running/pending, don't update yet
      return;
    }

    // Only update if parent scan status doesn't match the target AND status transition is valid
    if (parentScan.status === targetStatus) {
      console.log(`Parent scan ${scanId} already has correct status (${targetStatus})`);
      return;
    }
    
    // Prevent invalid status transitions (additional safety check)
    if (parentScan.status === "completed" || parentScan.status === "scheduled") {
      console.log(`Parent scan ${scanId} already finalized (${parentScan.status}), skipping update`);
      return;
    }

    const completionTime = latestRun.completedAt || Date.now();

    // Update parent scan status based on target status
    if (targetStatus === "scheduled" && parentScan.type === "recurring" && parentScan.recurringInterval) {
      // For recurring scans: set to "scheduled" with next run time
      const nextRunAt = completionTime + getIntervalMs(parentScan.recurringInterval);
      
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "scheduled",
        lastRunCompletedAt: completionTime,
        nextRunAt,
      });
      
      console.log(`Parent recurring scan ${scanId} updated to scheduled, next run: ${new Date(nextRunAt).toISOString()}`);
    } else if (targetStatus === "completed") {
      // For one-time scans: set to "completed" (final state)
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "completed",
        lastRunCompletedAt: completionTime,
      });
      
      console.log(`Parent one-time scan ${scanId} marked as completed`);
    } else if (targetStatus === "failed") {
      // Set to failed status
      await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
        scanId,
        status: "failed",
        lastRunCompletedAt: completionTime,
      });
      
      console.log(`Parent scan ${scanId} marked as failed`);
    }
  } catch (error) {
    console.error(`Error updating parent scan status for ${scanId}:`, error);
    // Don't throw to avoid breaking the keyword scan completion
  }
};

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

    // Update parent scan to add this run to the runs array
    const parentScan = await ctx.db.get(args.projectScanId);
    if (parentScan) {
      const currentRuns = parentScan.runs || [];
      await ctx.db.patch(args.projectScanId, {
        runs: [...currentRuns, runId],
      });
    }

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

    // Update parent scan to add this run to the runs array
    const parentScan = await ctx.db.get(args.projectScanId);
    if (parentScan) {
      const currentRuns = parentScan.runs || [];
      await ctx.db.patch(args.projectScanId, {
        runs: [...currentRuns, runId],
      });
    }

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

// Get all scan runs for a project
export const getProjectScanRuns = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }): Promise<Doc<"projectScanRuns">[]> => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    return await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .collect();
  },
});

// Get latest scan run for a project
export const getLatestScanRun = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }): Promise<Doc<"projectScanRuns"> | null> => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    return await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .first();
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

      // Initialize scan run as running with 0 progress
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
      const totalOperations = keywords.length; // One keyword scan document per keyword (contains all 4 engines)

      // Schedule all keyword processing tasks asynchronously
      for (let i = 0; i < keywords.length; i++) {
        const keyword = keywords[i];
        
        // Schedule all AI engines for this keyword with staggered delays
        const schedulePromises = (Object.keys(AI_ENGINE_CONFIGS) as AIEngine[]).map(async (engine, engineIndex) => {
          const delay = RATE_LIMITS[engine].delayMs * i + (engineIndex * 500); // Stagger by keyword and engine
          await ctx.scheduler.runAfter(
            delay,
            internal.projectScanRuns.processKeywordEngine,
            {
              scanRunId,
              keyword,
              engine,
              projectName: project.name,
              totalOperations: totalOperations, // Pass correct total operations count
            }
          );
        });

        // Await all scheduling operations for this keyword
        await Promise.all(schedulePromises);
      }

      // Scan processing is now fully async - tasks will complete in background

      // Scan processing is now fully async - completion handled by individual keyword processors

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
    totalOperations: v.number(),
  },
  handler: async (ctx, { scanRunId, keyword, engine, projectName, totalOperations }) => {
    try {
      const aiEngine = engine as AIEngine;
      const config = AI_ENGINE_CONFIGS[aiEngine];
      
      // Build prompt for ranking analysis
      const currentYear = new Date().getFullYear();
      const prompt = `Do a search for the top 20 companies/websites/apps/tools/services for "${keyword}" in ${currentYear}? Please provide a numbered list of companies. Make the company names/websites bolded so they appear bold.`;

      // Call DataForSEO API with resilient error handling
      const apiResponse = await callDataForSEOAPI(aiEngine, prompt, config);
      
      if (!apiResponse.success) {
        // Handle DataForSEO API failure
        throw new Error(`DataForSEO API failed: ${apiResponse.error}`);
      }
      
      // Parse company rankings from response
      const { rankings, sources } = parseCompanyRankings(apiResponse.data);
      
      // Find project's rank in the results using LLM-based detection
      const rankResult = await findProjectRank(rankings, projectName);
      const projectRank = rankResult.position;
      
      // Get scan run details for the mutation
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (!scanRunDetails) {
        throw new Error("Scan run not found");
      }

      // Create keyword scan result with comprehensive error tracking
      const errorMessages = [];
      if (rankResult.error) {
        errorMessages.push(`Company detection: ${rankResult.error}`);
      }
      
      const keywordScanId = await ctx.runMutation(internal.keywordScans.createKeywordScanInternal, {
        userId: scanRunDetails.userId,
        projectId: scanRunDetails.projectId,
        projectScanId: scanRunDetails.projectScanId,
        projectScanRunId: scanRunId,
        keyword,
        engine: engine,
        rankings,
        projectRank: projectRank ?? undefined,
        sources,
        cost: apiResponse.cost || 0,
        error: errorMessages.length > 0 ? errorMessages.join('; ') : "",
      });

      // Add keyword scan ID to the scan run's results array
      await ctx.runMutation(internal.projectScanRuns.addKeywordScanToRunInternal, {
        scanRunId,
        keywordScanId,
      });

      // Update scan run progress synchronously
      await updateScanProgressSynchronously(ctx, scanRunId, totalOperations);

    } catch (error) {
      // Get scan run details for the error case
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (scanRunDetails) {
        // Create failed keyword scan result
        const failedKeywordScanId = await ctx.runMutation(internal.keywordScans.createKeywordScanInternal, {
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

        // Add failed keyword scan ID to the scan run's results array
        await ctx.runMutation(internal.projectScanRuns.addKeywordScanToRunInternal, {
          scanRunId,
          keywordScanId: failedKeywordScanId,
        });

        // Update scan run progress even on error
        await updateScanProgressSynchronously(ctx, scanRunId, totalOperations);
      }
    }
  },
});

// DataForSEO API call function with resilient error handling
const callDataForSEOAPI = async (
  engine: AIEngine,
  prompt: string,
  config: typeof AI_ENGINE_CONFIGS[AIEngine]
): Promise<{ success: boolean; data?: any; error?: string; cost?: number }> => {
  try {
    // Map our engine names to DataForSEO API paths
    const enginePaths = {
      chatgpt: "chat_gpt",
      claude: "claude",
      gemini: "gemini", 
      perplexity: "perplexity"
    } as const;
    
    const enginePath = enginePaths[engine];
    const endpoint = `${DATAFORSEO_CONFIG.baseURL}/${enginePath}/llm_responses/live`;
    
    const credentials = btoa(
      `${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`
    );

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
      const errorText = await response.text().catch(() => 'Unknown response error');
      return {
        success: false,
        error: `DataForSEO API Error: ${response.status} ${response.statusText} - ${errorText}`,
        cost: 0
      };
    }

    const data = await response.json();
    
    // Validate basic response structure with graceful handling
    if (!data.tasks?.[0]) {
      return {
        success: false,
        error: "DataForSEO API returned no tasks",
        cost: data.cost || 0
      };
    }

    const task = data.tasks[0];
    
    // Check for API-level errors
    if (task.status_code !== 20000) {
      return {
        success: false,
        error: `DataForSEO API task failed: ${task.status_message || 'Unknown error'}`,
        cost: task.cost || 0
      };
    }

    // Validate result structure
    if (!task.result?.[0]?.items?.[0]?.sections) {
      return {
        success: false,
        error: "DataForSEO API returned empty or invalid response structure",
        cost: task.cost || 0
      };
    }

    return {
      success: true,
      data: data,
      cost: task.cost || 0
    };

  } catch (error) {
    console.error(`DataForSEO API call failed for ${engine}:`, error);
    return {
      success: false,
      error: `Network or parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      cost: 0
    };
  }
};

// Parse company rankings from DataForSEO response
const parseCompanyRankings = (apiResponse: any) => {
  const sections = apiResponse.tasks[0].result[0].items[0].sections;
  
  // Combine all text sections for Claude's multi-section responses
  const responseText = sections
    .map((section: any) => section.text)
    .join('');
  
  // Collect all annotations from all sections
  const annotations = sections
    .flatMap((section: any) => section.annotations || []);
  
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
      
      if (rank && company && rank <= 20 && !rankings[rank - 1]) {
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

// Find project's rank in rankings array using LLM-based detection (resilient)
const findProjectRank = async (rankings: string[], projectName: string): Promise<{ position: number | null; error?: string }> => {
  try {
    const llmResponse = await callOpenRouterForCompanyDetection(rankings, projectName);
    
    if (llmResponse.success) {
      return {
        position: llmResponse.position || null,
        error: undefined
      };
    } else {
      console.log(`LLM detection failed: ${llmResponse.error}, falling back to regex`);
      // Fallback to regex when LLM fails
      const regexPosition = findProjectRankRegex(rankings, projectName);
      return {
        position: regexPosition,
        error: `LLM detection failed (${llmResponse.error}), used regex fallback`
      };
    }
  } catch (error) {
    console.error("Unexpected error in company detection, falling back to regex:", error);
    // Fallback to original regex approach
    const regexPosition = findProjectRankRegex(rankings, projectName);
    return {
      position: regexPosition,
      error: `Unexpected error in LLM detection, used regex fallback: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

// Fallback regex-based detection (original implementation)
const findProjectRankRegex = (rankings: string[], projectName: string): number | null => {
  const lowerProjectName = projectName.toLowerCase();
  
  for (let i = 0; i < rankings.length; i++) {
    if (rankings[i].toLowerCase().includes(lowerProjectName) ||
        lowerProjectName.includes(rankings[i].toLowerCase())) {
      return i + 1; // 1-based ranking
    }
  }
  
  return null; // Not found in rankings
};

// Call OpenRouter with Gemini 2.0 Flash for company detection (resilient)
const callOpenRouterForCompanyDetection = async (
  rankings: string[], 
  projectName: string
): Promise<{ success: boolean; position?: number; error?: string; reasoning?: string }> => {
  try {
    const prompt = `You are an expert at identifying company mentions in search result lists. 
I will provide you with:
1. A list of companies/websites/tools from search results
2. A target company name to find

Your task is to determine if the target company is mentioned in the list and return its position.

Company list (1-indexed):
${rankings.map((company, index) => `${index + 1}. ${company}`).join('\n')}

Target company to find: "${projectName}"

Look for exact matches, partial matches, abbreviations, or any reasonable variation of the company name.`;

    const tools = [
      {
        type: "function",
        function: {
          name: "report_company_position",
          description: "Report whether the target company was found in the list and its position",
          parameters: {
            type: "object",
            properties: {
              found: {
                type: "boolean",
                description: "Whether the target company was found in the list"
              },
              position: {
                type: "number",
                description: "The 1-based position of the company in the list (only if found is true)"
              },
              reasoning: {
                type: "string", 
                description: "Brief explanation of why you identified this match or why it wasn't found"
              }
            },
            required: ["found", "reasoning"],
            additionalProperties: false
          }
        }
      }
    ];

    const apiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-001',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        tools: tools,
        tool_choice: { type: "function", function: { name: "report_company_position" } },
        temperature: 0.1,
        max_tokens: 1000
      }),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text().catch(() => 'Unknown response error');
      return {
        success: false,
        error: `OpenRouter API Error: ${apiResponse.status} ${apiResponse.statusText} - ${errorText}`
      };
    }

    const data = await apiResponse.json();
    
    // Check for API-level errors
    if (data.error) {
      return {
        success: false,
        error: `OpenRouter API returned error: ${data.error.message || 'Unknown error'}`
      };
    }

    // Extract the function call result
    const message = data.choices?.[0]?.message;
    if (!message?.tool_calls?.[0]?.function?.arguments) {
      return {
        success: false,
        error: "OpenRouter API did not return expected function call response"
      };
    }

    try {
      const result = JSON.parse(message.tool_calls[0].function.arguments);
      console.log(`Company detection for "${projectName}": found=${result.found}, position=${result.position}, reasoning=${result.reasoning}`);
      
      return {
        success: true,
        position: result.found && result.position ? result.position : undefined,
        reasoning: result.reasoning
      };
    } catch (parseError) {
      return {
        success: false,
        error: `Failed to parse OpenRouter function call response: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`
      };
    }

  } catch (error) {
    console.error(`OpenRouter API call failed for "${projectName}":`, error);
    return {
      success: false,
      error: `Network or request error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

// Test function for resilient company detection
export const testCompanyDetection = action({
  args: {
    rankings: v.array(v.string()),
    projectName: v.string(),
  },
  handler: async (_ctx, { rankings, projectName }) => {
    try {
      const result = await findProjectRank(rankings, projectName);
      return {
        success: true,
        found: result.position !== null,
        position: result.position,
        error: result.error,
        message: result.position 
          ? `Found "${projectName}" at position ${result.position}` 
          : `"${projectName}" not found in rankings`,
        details: result.error ? `Warning: ${result.error}` : undefined
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Failed to detect company"
      };
    }
  },
});

// Cleanup function to delete all scan runs for a user
export const deleteAllScanRuns = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, { userId }) => {
    const scanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const scanRun of scanRuns) {
      await ctx.db.delete(scanRun._id);
    }

    return { deleted: scanRuns.length };
  },
});


// Helper function to update scan progress synchronously
const updateScanProgressSynchronously = async (ctx: any, scanRunId: Id<"projectScanRuns">, totalOperations: number) => {
  try {
    // Get current scan run state
    const scanRun = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
      runId: scanRunId,
    });
    
    if (!scanRun) {
      console.log(`Scan run ${scanRunId} not found`);
      return;
    }

    // Count completed keyword scans for this run
    const completedOperations = await ctx.runQuery(internal.projectScanRuns.countCompletedKeywordScansInternal, {
      scanRunId,
    });

    const progress = Math.round((completedOperations / totalOperations) * 100);
    const previousProgress = scanRun.progress || 0;

    // Only update progress if it's a significant change (reduce flicker)
    // Update every 10% or if scan is complete
    const shouldUpdateProgress = 
      progress >= 100 || 
      progress - previousProgress >= 10 ||
      previousProgress === 0; // Always update from 0

    if (shouldUpdateProgress) {
      console.log(`Scan ${scanRunId}: ${completedOperations}/${totalOperations} operations complete (${progress}%)`);
      
      // Update progress
      await ctx.runMutation(internal.projectScanRuns.updateScanRunProgressInternal, {
        runId: scanRunId,
        progress,
        status: "running",
      });
    }

    // Check if scan is complete (only complete once, avoid race conditions)
    if (completedOperations >= totalOperations) {
      // Get fresh scan status to avoid race conditions
      const freshScanRun = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      
      // Only proceed if scan is still running (prevent multiple completion calls)
      if (freshScanRun?.status === "running") {
        console.log(`Scan ${scanRunId} completed! Finalizing...`);
        
        // Mark scan run as completed (atomic operation)
        await ctx.runMutation(internal.projectScanRuns.updateScanRunProgressInternal, {
          runId: scanRunId,
          progress: 100,
          status: "completed",
          completedAt: Date.now(),
        });

        // Update parent scan status (single atomic operation)
        await updateParentScanStatusAtomically(ctx, scanRun.projectScanId);
        
        console.log(`Scan ${scanRunId} finalization complete`);
      } else {
        console.log(`Scan ${scanRunId} already finalized (status: ${freshScanRun?.status})`);
      }
    }
  } catch (error) {
    console.error(`Error updating scan progress for ${scanRunId}:`, error);
    // Don't throw to avoid breaking the keyword scan
  }
};


// Count completed keyword scans for a scan run (internal)
export const countCompletedKeywordScansInternal = internalQuery({
  args: { scanRunId: v.id("projectScanRuns") },
  handler: async (ctx, { scanRunId }): Promise<number> => {
    const allKeywordScans = await ctx.db
      .query("keywordScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();
    
    return allKeywordScans.filter(scan => scan.status !== "pending").length;
  },
});

// Add a keyword scan ID to the scan run's results array (internal)
export const addKeywordScanToRunInternal = internalMutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    keywordScanId: v.id("keywordScans"),
  },
  handler: async (ctx, { scanRunId, keywordScanId }) => {
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun) {
      throw new Error(`Scan run ${scanRunId} not found`);
    }

    const currentResults = scanRun.keywordScanResults || [];
    
    // Only add if not already present (avoid duplicates)
    if (!currentResults.includes(keywordScanId)) {
      await ctx.db.patch(scanRunId, {
        keywordScanResults: [...currentResults, keywordScanId],
      });
    }
  },
});