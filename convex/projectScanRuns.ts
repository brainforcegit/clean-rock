import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { projectScanRunsTableFields } from "./schema";
import type { Doc, Id } from "./_generated/dataModel";
import { CREDITS_PER_KEYWORD } from "./const";
import { logAudit, logError, logInfo } from "./utils/logger";
import { generateCreditDescription } from "./creditLedger";

// DataForSEO API configuration
const DATAFORSEO_CONFIG = {
  baseURL: "https://api.dataforseo.com/v3/ai_optimization",
  timeout: 120000, // 2 minutes
};

// AI Engine configurations for DataForSEO
// EXHAUSTIVE TESTING RESULTS (Documentation vs Reality):
// - ChatGPT: ✅ DOCS + REALITY: Both web_search_country_iso_code AND web_search_city work perfectly
// - Claude: ❌ DOCS LIE: Country/city parameters do not work despite documentation
// - Gemini: ✅ DOCS + REALITY: Only basic web_search boolean (no country/city parameters)
// - Perplexity: ✅ DOCS + REALITY: web_search_country_iso_code works, excellent localized results!
const AI_ENGINE_CONFIGS = {
  chatgpt: {
    model_name: "gpt-4o-mini" as const,
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    force_web_search: true,
    supportsCountry: true,
    supportsCity: true,
  },
  claude: {
    model_name: "claude-sonnet-4-0" as const, // Claude Sonnet 4.0 (matches DataForSEO docs format)
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    force_web_search: true,
    // CONCLUSIVE: Claude models DO NOT support country/city parameters despite docs claiming they do
    supportsCountry: false,
    supportsCity: false,
  },
  gemini: {
    model_name: "gemini-2.5-flash" as const,
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    supportsCountry: false,
    supportsCity: false,
  },
  perplexity: {
    model_name: "sonar-pro" as const,
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    // Confirmed working with country parameter, shows localized results
    supportsCountry: true,
    supportsCity: false,
  },
  google_ai_overview: {
    // Different API endpoint - uses SERP API instead of AI Optimization
    endpoint: "serp/google/organic/live/advanced" as const,
    location_code: 2840, // United States
    language_code: "en",
    device: "desktop" as const,
    os: "windows" as const,
    load_async_ai_overview: true, // Enable async AI Overview (extra cost)
    supportsCountry: true,
    supportsCity: true,
  },
};

// Rate limiting configuration
// DRASTICALLY INCREASED LIMITS - DataForSEO handles rate limiting on their end
// Our internal limits were too conservative and causing unnecessary failures
// These are now set very high to effectively disable internal rate limiting
const RATE_LIMITS = {
  chatgpt: { maxConcurrent: 100, delayMs: 100 },      // Was 5/1000 - increased 20x
  claude: { maxConcurrent: 100, delayMs: 100 },       // Was 3/2000 - increased 33x
  gemini: { maxConcurrent: 100, delayMs: 100 },       // Was 4/1000 - increased 25x
  perplexity: { maxConcurrent: 100, delayMs: 100 },   // Was 5/1000 - increased 20x
  google_ai_overview: { maxConcurrent: 100, delayMs: 100 }, // Was 3/1500 - increased 33x
  google_organic: { maxConcurrent: 100, delayMs: 100 },     // Was 3/1500 - increased 33x
} as const;

// Type definition for AI engines
type AIEngine = "chatgpt" | "claude" | "gemini" | "perplexity" | "google_ai_overview" | "google_organic";

// Helper function to get interval in milliseconds
const getIntervalMs = (interval: "daily" | "weekly" | "monthly"): number => {
  const intervals = {
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000,
  } as const;
  
  return intervals[interval];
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
      keywordEngineResults: [],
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
    // Get the parent scan to inherit scanType
    const parentScan = await ctx.db.get(args.projectScanId);
    if (!parentScan) {
      throw new Error(`Parent scan ${args.projectScanId} not found`);
    }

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
      scanType: parentScan.scanType || "broad_mention", // Inherit from parent scan
      runNumber,
      progress: 0,
      status: "pending",
      startedAt: currentTime,
      keywordEngineResults: [],
    });

    // Update parent scan to add this run to the runs array
    const currentRuns = parentScan.runs || [];
    await ctx.db.patch(args.projectScanId, {
      runs: [...currentRuns, runId],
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
    // Get all scan runs for this project scan ID, filtered by user
    const scanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q) => q.eq("projectScanId", projectScanId))
      .filter((q) => q.eq(q.field("userId"), userId)) // Filter by user FIRST
      .order("desc") // Then order consistently 
      .collect();

    return scanRuns;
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

// Get all scan runs for a project
export const getProjectScanRuns = query({
  args: {
    projectId: v.id("projects"),
    userId: v.optional(v.id("users")),
    isShareMode: v.optional(v.boolean()),
  },
  handler: async (ctx, { projectId, userId, isShareMode }): Promise<Doc<"projectScanRuns">[]> => {
    // If not in share mode, verify project access
    if (!isShareMode) {
      if (!userId) {
        throw new Error("User ID required when not in share mode");
      }
      const project = await ctx.db.get(projectId);
      if (!project || project.userId !== userId) {
        throw new Error("Project not found or access denied");
      }
    }

    return await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .collect();
  },
});

// Check if user has any scan runs (for onboarding)
export const hasUserScanRuns = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, { userId }): Promise<boolean> => {
    const scanRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    
    return scanRun !== null;
  },
});

// Update scan run progress - simplified version
export const updateScanRunProgress = internalMutation({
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

      // Get project details to check for test mode
      const project = await ctx.runQuery(internal.projects.getProjectInternal, {
        projectId: scanRun.projectId,
      });
      if (!project) {
        throw new Error("Project not found");
      }

      // Check user credits before starting scan (skip for test mode projects)
      if (!project.testMode) {
        // Get keywords from parent scan
        const parentScan = await ctx.runQuery(internal.projectScans.getProjectScanInternal, {
          scanId: scanRun.projectScanId,
        });
        if (!parentScan) {
          throw new Error("Parent scan not found");
        }
        logAudit("scan.run.start", { convexUserId: scanRun.userId }, {
          scanRunId,
          projectId: scanRun.projectId,
          projectScanId: scanRun.projectScanId,
          testMode: project.testMode,
          keywordCount: parentScan.keywords.length,
        });
        
        const creditsNeeded = parentScan.keywords.length * CREDITS_PER_KEYWORD;
        const creditsCheck = await ctx.runQuery(internal.users.checkUserCredits, {
          userId: scanRun.userId,
          creditsNeeded,
        });

        if (!creditsCheck.hasCredits) {
          const errorMessage = `Insufficient credits. Need ${creditsNeeded} credits (${parentScan.keywords.length} keywords × ${CREDITS_PER_KEYWORD} credits), have ${creditsCheck.availableCredits || 0}`;
          
          // Mark scan run as failed with error message
          await ctx.runMutation(internal.projectScanRuns.updateScanRunProgress, {
            runId: scanRunId,
            progress: 0,
            status: "failed",
            errorMessage,
            completedAt: Date.now(),
          });

          // Update parent scan status with error message
          await ctx.runMutation(internal.projectScans.updateScanStatusInternal, {
            scanId: scanRun.projectScanId,
            status: "failed",
          });

          logAudit("scan.insufficient_credits", { convexUserId: scanRun.userId }, {
            scanRunId,
            projectId: scanRun.projectId,
            needed: creditsNeeded,
            available: creditsCheck.availableCredits || 0,
            keywordsRequested: parentScan.keywords.length,
          });
          return; // Exit gracefully instead of throwing
        }
        logInfo("scan.credits_check.pass", { convexUserId: scanRun.userId }, {
          scanRunId,
          projectId: scanRun.projectId,
          needed: creditsNeeded,
          available: creditsCheck.availableCredits || 0,
        });
      }

      // Initialize scan run as running
      await ctx.runMutation(internal.projectScanRuns.updateScanRunProgress, {
        runId: scanRunId,
        progress: 0,
        status: "running",
      });

      // Get parent scan to get keywords
      const parentScan = await ctx.runQuery(internal.projectScans.getProjectScanInternal, {
        scanId: scanRun.projectScanId,
      });
      if (!parentScan) {
        throw new Error("Parent scan not found");
      }

      const keywords = parentScan.keywords;
      const totalOperations = keywords.length * 6; // 6 engines per keyword (AI overview + Organic from one SERP call)

      // Check if this is a test mode project
      if (project.testMode) {
        // For test mode, immediately populate with sample data instead of real API calls
        await ctx.runMutation(internal.projectScanRuns.populateTestModeData, {
          scanRunId,
          keywords,
          projectName: project.name,
          totalOperations,
        });
      } else {
        // Schedule all keyword-engine processing tasks asynchronously for real scans
        // with proper concurrent request limiting per engine

        // Conservative estimate of maximum request duration (in milliseconds)
        // This should be longer than the typical request to ensure batches don't overlap
        const ESTIMATED_REQUEST_DURATION = 6000; // 6 seconds

        for (let i = 0; i < keywords.length; i++) {
          const keyword = keywords[i];

          // Schedule all AI engines for this keyword with proper rate limiting
          const engines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview"];
          for (let j = 0; j < engines.length; j++) {
            const engine = engines[j];
            const { maxConcurrent, delayMs } = RATE_LIMITS[engine];

            // Calculate which batch this keyword belongs to for this engine
            // Batches ensure we never exceed maxConcurrent requests in-flight
            const batchIndex = Math.floor(i / maxConcurrent);
            const positionInBatch = i % maxConcurrent;

            // Calculate delay with proper batching:
            // 1. Each batch waits for the previous batch to complete (batchIndex * duration)
            // 2. Within a batch, requests are staggered by delayMs to avoid thundering herd
            // 3. Across engines, add small stagger to spread load (j * 500ms)
            const delay =
              (batchIndex * ESTIMATED_REQUEST_DURATION) +  // Wait for previous batches
              (positionInBatch * delayMs) +                // Stagger within batch
              (j * 500);                                   // Stagger across engines

            await ctx.scheduler.runAfter(
              delay,
              internal.projectScanRuns.processKeywordForEngine,
              {
                scanRunId,
                keyword,
                engine,
                projectName: project.name,
                totalOperations,
              }
            );
          }
        }
      }

      if (project.testMode) {
        logInfo("scan.run.testmode_populated", undefined, { scanRunId });
      } else {
        logInfo("scan.run.tasks_scheduled", undefined, { scanRunId, totalOperations });
      }

    } catch (error) {
      // Mark scan run as failed
      await ctx.runMutation(internal.projectScanRuns.updateScanRunProgress, {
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

// Process individual keyword with specific AI engine - SIMPLIFIED
export const processKeywordForEngine = internalAction({
  args: {
    scanRunId: v.id("projectScanRuns"),
    keyword: v.string(),
    engine: v.string(),
    projectName: v.string(),
    totalOperations: v.number(),
  },
  handler: async (ctx, { scanRunId, keyword, engine, projectName, totalOperations }) => {
    const aiEngine = engine as AIEngine;

    // GLOBAL RATE LIMITING: Try to acquire a slot for this engine
    // If at capacity, retry after a delay with jitter to prevent thundering herd
    const MAX_RETRIES = 5;
    const RETRY_DELAY_BASE_MS = 2000; // 2 seconds base delay

    let acquired = false;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      acquired = await ctx.runMutation(internal.projectScanRuns.tryAcquireEngineSlot, {
        engine: aiEngine,
        scanRunId,
        keyword,
      });

      if (acquired) {
        break; // Got a slot!
      }

      // At capacity, wait and retry with exponential backoff + jitter
      if (attempt < MAX_RETRIES - 1) {
        const exponentialDelay = RETRY_DELAY_BASE_MS * Math.pow(1.5, attempt);
        const jitter = Math.random() * 1000; // 0-1000ms random jitter
        const totalDelay = exponentialDelay + jitter;
        await new Promise(resolve => setTimeout(resolve, totalDelay));
      }
    }

    if (!acquired) {
      // Failed to acquire after all retries - treat as failed
      console.error(`Failed to acquire slot for ${aiEngine} after ${MAX_RETRIES} attempts (keyword: "${keyword}")`);
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (scanRunDetails) {
        const failedEngineId = await ctx.runMutation(internal.keywordEngineScans.createKeywordEngineScan, {
          userId: scanRunDetails.userId,
          projectId: scanRunDetails.projectId,
          projectScanId: scanRunDetails.projectScanId,
          projectScanRunId: scanRunId,
          keyword,
          engine: aiEngine,
          rankings: [],
          projectRank: undefined,
          sources: [],
          cost: 0,
          status: "failed",
          error: "Global rate limit: Could not acquire slot after retries",
        });
        await ctx.runMutation(internal.projectScanRuns.addEngineResultToRun, {
          scanRunId,
          keywordEngineId: failedEngineId,
        });
        await ctx.runMutation(internal.projectScanRuns.checkScanRunCompletion, {
          scanRunId,
          totalOperations,
        });
      }
      return; // Exit early
    }

    try {
      // Get scan run and project details to access country/city settings
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (!scanRunDetails) {
        throw new Error("Scan run not found");
      }

      const project = await ctx.runQuery(internal.projects.getProjectInternal, {
        projectId: scanRunDetails.projectId,
      });
      if (!project) {
        throw new Error("Project not found");
      }

      // Get base config for API call when using LLM engines only
      let apiConfig: any = {};
      if (aiEngine !== "google_ai_overview" && aiEngine !== "google_organic") {
        const baseConfig = AI_ENGINE_CONFIGS[aiEngine as Exclude<AIEngine, "google_ai_overview" | "google_organic">];
        const { supportsCountry, supportsCity, ...rest } = baseConfig as any;
        apiConfig = rest;
      }

      // Determine scan type from scan run (defaults to broad_mention for backward compatibility)
      const scanType = scanRunDetails.scanType || "broad_mention";

      // Rankings can be either string[] (broad_mention) or object[] (exact_url)
      let rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}> = [];
      let sources: Array<{title: string, url: string}> = [];
      let aiOverviewData: any = undefined;
      let apiCost = 0;
      
      if (aiEngine === "google_ai_overview") {
        // Handle Google AI Overview using SERP API
        const serpResponse = await callGoogleSerpAPI(keyword, apiConfig);
        
        apiCost = serpResponse.cost || 0;

        // Always attempt to extract Google Organic first (even if AI Overview missing)
        try {
          const organic = await extractGoogleOrganicData(serpResponse.data, scanType);

          // Determine project rank based on scanType
          let organicProjectRank: number | undefined = undefined;
          let organicRankError: string | undefined = undefined;

          if (scanType === "exact_url") {
            const urlRankings = organic.rankings as Array<{position: number, company: string, url?: string, title?: string}>;
            const exactRank = findProjectExactURLRank(urlRankings, project.website);
            organicProjectRank = exactRank ?? undefined;
          } else {
            const companyRankings = organic.rankings as string[];
            const organicRankResult = await findProjectRank(companyRankings, projectName, project.website);
            organicProjectRank = organicRankResult.position ?? undefined;
            organicRankError = organicRankResult.error;
          }

          const organicId = await ctx.runMutation(internal.keywordEngineScans.createKeywordEngineScan, {
            userId: scanRunDetails.userId,
            projectId: scanRunDetails.projectId,
            projectScanId: scanRunDetails.projectScanId,
            projectScanRunId: scanRunId,
            keyword,
            engine: "google_organic" as AIEngine,
            rankings: organic.rankings,
            projectRank: organicProjectRank,
            sources: organic.sources,
            cost: apiCost,
            status: "completed",
            error: organicRankError,
          });

          await ctx.runMutation(internal.projectScanRuns.addEngineResultToRun, {
            scanRunId,
            keywordEngineId: organicId,
          });
        } catch (organicError) {
          console.log(`Failed to extract Google Organic for "${keyword}":`, organicError);
          const failedOrganicId = await ctx.runMutation(internal.keywordEngineScans.createKeywordEngineScan, {
            userId: scanRunDetails.userId,
            projectId: scanRunDetails.projectId,
            projectScanId: scanRunDetails.projectScanId,
            projectScanRunId: scanRunId,
            keyword,
            engine: "google_organic" as AIEngine,
            rankings: [],
            projectRank: undefined,
            sources: [],
            cost: apiCost,
            status: "failed",
            error: organicError instanceof Error ? organicError.message : "Organic extraction failed",
          });
          await ctx.runMutation(internal.projectScanRuns.addEngineResultToRun, {
            scanRunId,
            keywordEngineId: failedOrganicId,
          });
        }

        // Then try to extract AI Overview (may not exist)
        try {
          const overviewResult = await extractAIOverviewData(serpResponse.data, projectName, project.website, scanType);
          rankings = overviewResult.rankings;
          sources = overviewResult.sources;
          aiOverviewData = overviewResult.aiOverviewData;
        } catch (extractError) {
          console.log(`Failed to extract AI Overview data for keyword "${keyword}":`, extractError);
          rankings = [];
          sources = [];
          aiOverviewData = undefined;
        }
        
      } else {
        // Handle regular AI engines with existing logic
        const currentYear = new Date().getFullYear();
        let locationContext = "";
        if (project.city && project.country) {
          // Use both city and country
          locationContext = ` in ${project.city}, ${project.country}`;
        } else if (project.country) {
          // Use country only
          locationContext = ` in ${project.country}`;
        }
        
        const prompt = `Do a search for "${keyword}" in ${currentYear}. Please provide a numbered list of results like you were ranking etc based on the user's query. Make the results bolded so they appear bold.`;

        // Call DataForSEO API (only for LLM engines)
        if (aiEngine === "google_organic") {
          throw new Error("google_organic should not call DataForSEO API directly");
        }
        const apiResponse = await callDataForSEOAPI(aiEngine as RegularAIEngine, prompt, apiConfig);

        if (!apiResponse.success) {
          throw new Error(`DataForSEO API failed: ${apiResponse.error}`);
        }

        // Conditional parsing based on scanType
        if (scanType === "exact_url") {
          // Parse URL-level rankings
          const parseResult = await parseCompanyRankings(apiResponse.data);
          sources = parseResult.sources;
          // Convert string[] rankings to URL format
          const urlRankings = await parseURLRankings(apiResponse.data, sources);
          rankings = urlRankings;
        } else {
          // Parse company rankings (default/legacy behavior)
          const parseResult = await parseCompanyRankings(apiResponse.data);
          rankings = parseResult.rankings;
          sources = parseResult.sources;
        }
        apiCost = apiResponse.cost || 0;
      }

      // Determine project's rank - conditional based on scanType
      let projectRankValue: number | undefined = undefined;
      let projectRankError: string | undefined = undefined;

      if (rankings && rankings.length > 0) {
        if (scanType === "exact_url") {
          // Find exact URL match
          const urlRankings = rankings as Array<{position: number, company: string, url?: string, title?: string}>;
          const exactRank = findProjectExactURLRank(urlRankings, project.website);
          projectRankValue = exactRank ?? undefined;
        } else {
          // Find single broad mention rank (legacy behavior)
          const companyRankings = rankings as string[];
          const rankResult = await findProjectRank(companyRankings, projectName, project.website);
          projectRankValue = rankResult.position ?? undefined;
          projectRankError = rankResult.error;
        }
      }

      // Create keyword engine scan result - SIMPLE INSERT, NO MERGING
      const keywordEngineId = await ctx.runMutation(internal.keywordEngineScans.createKeywordEngineScan, {
        userId: scanRunDetails.userId,
        projectId: scanRunDetails.projectId,
        projectScanId: scanRunDetails.projectScanId,
        projectScanRunId: scanRunId,
        keyword,
        engine: aiEngine,
        rankings: rankings,
        projectRank: projectRankValue, // Works for both broad_mention and exact_url
        sources,
        aiOverviewData,
        cost: apiCost,
        status: "completed",
        error: projectRankError,
      });

      // Add to scan run results
      await ctx.runMutation(internal.projectScanRuns.addEngineResultToRun, {
        scanRunId,
        keywordEngineId,
      });

      // Check if scan run is complete and update progress
      await ctx.runMutation(internal.projectScanRuns.checkScanRunCompletion, {
        scanRunId,
        totalOperations,
      });

      // GLOBAL RATE LIMITING: Release the slot (success)
      try {
        await ctx.runMutation(internal.projectScanRuns.releaseEngineSlot, {
          engine: aiEngine,
          scanRunId,
          keyword,
          success: true,
        });
      } catch (releaseError) {
        console.error(
          `⚠️ Failed to release slot for ${aiEngine} (keyword: "${keyword}"):`,
          releaseError
        );
        // Continue despite release failure - cleanup will handle orphaned slot
      }

    } catch (error) {
      // Get scan run details for the error case
      const scanRunDetails = await ctx.runQuery(internal.projectScanRuns.getScanRunInternal, {
        runId: scanRunId,
      });
      if (scanRunDetails) {
        // Create failed keyword engine scan result
        const failedEngineId = await ctx.runMutation(internal.keywordEngineScans.createKeywordEngineScan, {
          userId: scanRunDetails.userId,
          projectId: scanRunDetails.projectId,
          projectScanId: scanRunDetails.projectScanId,
          projectScanRunId: scanRunId,
          keyword,
          engine: engine as AIEngine,
          rankings: [],
          projectRank: undefined,
          sources: [],
          cost: 0,
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
        });

        // Add to scan run results
        await ctx.runMutation(internal.projectScanRuns.addEngineResultToRun, {
          scanRunId,
          keywordEngineId: failedEngineId,
        });

        // If Google AI Overview failed, also mark Google Organic as failed to keep counts consistent
        if (engine === "google_ai_overview") {
          const failedOrganicId = await ctx.runMutation(internal.keywordEngineScans.createKeywordEngineScan, {
            userId: scanRunDetails.userId,
            projectId: scanRunDetails.projectId,
            projectScanId: scanRunDetails.projectScanId,
            projectScanRunId: scanRunId,
            keyword,
            engine: "google_organic" as AIEngine,
            rankings: [],
            projectRank: undefined,
            sources: [],
            cost: 0,
            status: "failed",
            error: error instanceof Error ? error.message : "Google organic unavailable due to SERP error",
          });
          await ctx.runMutation(internal.projectScanRuns.addEngineResultToRun, {
            scanRunId,
            keywordEngineId: failedOrganicId,
          });
        }

        // Check completion even on error
        await ctx.runMutation(internal.projectScanRuns.checkScanRunCompletion, {
          scanRunId,
          totalOperations,
        });
      }

      // GLOBAL RATE LIMITING: Release the slot (failure)
      try {
        await ctx.runMutation(internal.projectScanRuns.releaseEngineSlot, {
          engine: aiEngine,
          scanRunId,
          keyword,
          success: false,
        });
      } catch (releaseError) {
        console.error(
          `⚠️ Failed to release slot for ${aiEngine} (keyword: "${keyword}") after error:`,
          releaseError
        );
        // Continue despite release failure - cleanup will handle orphaned slot
      }
    }
  },
});

// Add engine result to scan run
export const addEngineResultToRun = internalMutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    keywordEngineId: v.id("keywordEngineScans"),
  },
  handler: async (ctx, { scanRunId, keywordEngineId }) => {
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun) {
      throw new Error(`Scan run ${scanRunId} not found`);
    }

    const currentResults = scanRun.keywordEngineResults || [];
    
    // Only add if not already present
    if (!currentResults.includes(keywordEngineId)) {
      await ctx.db.patch(scanRunId, {
        keywordEngineResults: [...currentResults, keywordEngineId],
      });
    }
  },
});

// Check if scan run is complete and update status - SIMPLIFIED
export const checkScanRunCompletion = internalMutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    totalOperations: v.number(),
  },
  handler: async (ctx, { scanRunId, totalOperations }) => {
    // Get scan run
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun || scanRun.status !== "running") {
      return; // Already completed or not running
    }

    // Count completed operations
    const completedCount = (scanRun.keywordEngineResults || []).length;
    const progress = Math.round((completedCount / totalOperations) * 100);

    // Update progress (only every 25% to reduce flicker)
    const currentProgress = scanRun.progress || 0;
    if (progress >= 100 || progress - currentProgress >= 25) {
      await ctx.db.patch(scanRunId, { progress });
    }

    // BUG FIX: Aggressive completion detection with multiple failsafes
    const now = Date.now();
    const runDurationMs = now - scanRun.startedAt;

    // Case 1: All expected operations completed successfully
    const allCompleted = completedCount >= totalOperations;

    // Case 2: ULTRA AGGRESSIVE FAILSAFE - Scan has been running for > 10 minutes (FORCE COMPLETE)
    const TEN_MINUTES_MS = 10 * 60 * 1000;
    const isRunningTooLong = runDurationMs > TEN_MINUTES_MS;

    // Case 3: Check if there are any in-flight engine requests still pending
    const inFlightRecords = await ctx.db
      .query("engineRequestTracker")
      .withIndex("by_scan_run", (q) => q.eq("scanRunId", scanRunId))
      .filter((q) => q.eq(q.field("status"), "in_flight"))
      .collect();

    const noTasksInFlight = inFlightRecords.length === 0;

    // Case 4: AGGRESSIVE - High completion rate (>75%) with no pending tasks
    const highCompletionRate = progress >= 75;

    // Case 5: FAILSAFE - Progress stall detection (no new results in last 5 minutes)
    const FIVE_MINUTES_MS = 5 * 60 * 1000;
    const lastResultTime = scanRun.keywordEngineResults && scanRun.keywordEngineResults.length > 0
      ? Math.max(...(await Promise.all(
          scanRun.keywordEngineResults.slice(-5).map(async (id) => {
            const result = await ctx.db.get(id);
            return result?.createdAt || 0;
          })
        )))
      : scanRun.startedAt;
    const noProgressInFiveMinutes = (now - lastResultTime) > FIVE_MINUTES_MS;

    // Determine if scan should complete
    const shouldComplete =
      allCompleted ||
      isRunningTooLong ||
      (highCompletionRate && noTasksInFlight) ||
      (progress >= 50 && noProgressInFiveMinutes && noTasksInFlight);

    // Log completion decision for debugging
    if (shouldComplete) {
      console.log(`🎯 Scan completion triggered:`, {
        scanRunId,
        allCompleted,
        isRunningTooLong,
        highCompletionRate,
        noTasksInFlight,
        progress,
        runDurationMinutes: Math.round(runDurationMs / 60000),
        completedCount,
        totalOperations,
      });
    }

    // Check if complete or should fail
    if (shouldComplete) {
      // BUG FIX: Determine if scan should be marked as "completed" or "failed" based on results
      // Get all engine results for this run to check success rate
      const engineResults = await ctx.db
        .query("keywordEngineScans")
        .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
        .collect();

      // Count unique keywords with at least one successful engine result
      const successfulKeywords = new Set<string>();
      for (const r of engineResults) {
        if (r.status === "completed") {
          successfulKeywords.add(r.keyword);
        }
      }

      const successfulCount = successfulKeywords.size;
      const hadAnySuccess = successfulCount > 0;

      // Determine final status
      const finalStatus = hadAnySuccess ? "completed" : "failed";
      const finalErrorMessage = hadAnySuccess
        ? undefined
        : `Scan failed: ${completedCount} tasks completed, but 0 keywords had successful results. Check DataForSEO API rate limits.`;

      logInfo(
        hadAnySuccess ? "scan.run.completed" : "scan.run.failed_no_success",
        undefined,
        {
          scanRunId,
          completedCount,
          totalOperations,
          successfulKeywords: successfulCount,
          finalStatus,
        }
      );

      // Mark as completed or failed - ATOMIC OPERATION
      await ctx.db.patch(scanRunId, {
        status: finalStatus,
        progress: 100,
        completedAt: Date.now(),
        ...(finalErrorMessage && { errorMessage: finalErrorMessage }),
      });

      // Deduct credits based on successfully processed keywords (skip for test mode projects)
      const project = await ctx.db.get(scanRun.projectId);
      if (project && !project.testMode && hadAnySuccess) {
        try {
          if (successfulCount <= 0) {
            // Nothing succeeded, don't deduct any credits
            logInfo("scan.credits.skip_no_success", { convexUserId: scanRun.userId }, { scanRunId });
          } else {
            const creditsToDeduct = successfulCount * CREDITS_PER_KEYWORD;

            // Count unique engines used in successful scans
            const successfulEngines = new Set<string>();
            for (const r of engineResults) {
              if (r.status === "completed") {
                successfulEngines.add(r.engine);
              }
            }

            // Generate user-friendly description
            const description = generateCreditDescription("ai_rank_tracker_scan", {
              keywordCount: successfulCount,
              engineCount: successfulEngines.size,
            });

            // Create metadata with keyword list
            const keywordList = Array.from(successfulKeywords);
            const metadata = JSON.stringify({
              keywords: keywordList,
              engines: Array.from(successfulEngines),
              projectId: scanRun.projectId,
              scanId: scanRun.projectScanId,
            });

            // Deduct credits and record in ledger
            await ctx.runMutation(internal.users.deductUserCreditsAndRecord, {
              userId: scanRun.userId,
              creditsToDeduct,
              operation: "ai_rank_tracker_scan",
              description,
              resourceId: scanRunId,
              resourceType: "projectScanRun",
              metadata,
            });

            logAudit("scan.credits.deduct", { convexUserId: scanRun.userId }, {
              scanRunId,
              creditsToDeduct,
              successfulKeywords: successfulCount,
              creditsPerKeyword: CREDITS_PER_KEYWORD,
            });
          }
        } catch (creditError) {
          logError("scan.credits.deduct_failed", { convexUserId: scanRun.userId }, { scanRunId, error: creditError instanceof Error ? creditError.message : String(creditError) });
          // Don't fail the scan completion if credit deduction fails
        }
      }

      // Update parent scan status - SIMPLIFIED
      await updateParentScanStatus(ctx, scanRun.projectScanId);
    }
  },
});

// ===== GLOBAL RATE LIMITING FUNCTIONS =====
// These functions enforce rate limits across ALL scans running simultaneously

// Try to acquire a slot for an engine request (returns true if acquired, false if at limit)
export const tryAcquireEngineSlot = internalMutation({
  args: {
    engine: v.union(
      v.literal("chatgpt"),
      v.literal("claude"),
      v.literal("gemini"),
      v.literal("perplexity"),
      v.literal("google_ai_overview"),
      v.literal("google_organic"),
    ),
    scanRunId: v.id("projectScanRuns"),
    keyword: v.string(),
  },
  handler: async (ctx, { engine, scanRunId, keyword }): Promise<boolean> => {
    const now = Date.now();
    const ORPHAN_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
    const orphanThreshold = now - ORPHAN_TIMEOUT_MS;

    // Count ONLY current in-flight requests that are NOT orphaned
    // Orphaned = started > 10 minutes ago (likely crashed/timed out)
    const inFlightRequests = await ctx.db
      .query("engineRequestTracker")
      .withIndex("by_engine_status", (q) =>
        q.eq("engine", engine).eq("status", "in_flight")
      )
      .collect();

    // Filter out orphaned requests (auto-cleanup)
    const activeRequests = inFlightRequests.filter(
      (r) => r.startedAt >= orphanThreshold
    );

    const currentCount = activeRequests.length;
    const maxConcurrent = RATE_LIMITS[engine].maxConcurrent;

    // Check if we've hit the limit (excluding orphans)
    if (currentCount >= maxConcurrent) {
      return false; // At capacity, cannot acquire
    }

    // Optimistic insert: Try to acquire slot
    await ctx.db.insert("engineRequestTracker", {
      engine,
      scanRunId,
      keyword,
      status: "in_flight",
      startedAt: now,
    });

    // RACE CONDITION MITIGATION: Re-check count after insert
    // If we exceeded due to concurrent inserts, we accept it (minor overrun)
    // DataForSEO rate limits have some buffer, and this is rare
    // Perfect atomicity would require distributed locks (too complex)

    // Log potential race condition for monitoring
    const afterInsertCount = await ctx.db
      .query("engineRequestTracker")
      .withIndex("by_engine_status", (q) =>
        q.eq("engine", engine).eq("status", "in_flight")
      )
      .collect();

    const activeAfterInsert = afterInsertCount.filter(
      (r) => r.startedAt >= orphanThreshold
    );

    if (activeAfterInsert.length > maxConcurrent) {
      console.warn(
        `⚠️ Race condition detected: ${engine} has ${activeAfterInsert.length} in-flight ` +
        `(limit: ${maxConcurrent}). Minor overrun accepted.`
      );
    }

    return true; // Successfully acquired
  },
});

// Release a slot after engine request completes
export const releaseEngineSlot = internalMutation({
  args: {
    engine: v.union(
      v.literal("chatgpt"),
      v.literal("claude"),
      v.literal("gemini"),
      v.literal("perplexity"),
      v.literal("google_ai_overview"),
      v.literal("google_organic"),
    ),
    scanRunId: v.id("projectScanRuns"),
    keyword: v.string(),
    success: v.boolean(),
  },
  handler: async (ctx, { engine, scanRunId, keyword, success }) => {
    // Find the tracking record
    const trackingRecords = await ctx.db
      .query("engineRequestTracker")
      .withIndex("by_scan_run", (q) => q.eq("scanRunId", scanRunId))
      .collect();

    const record = trackingRecords.find(
      (r) => r.engine === engine && r.keyword === keyword && r.status === "in_flight"
    );

    if (record) {
      // Mark as completed or failed
      await ctx.db.patch(record._id, {
        status: success ? "completed" : "failed",
        completedAt: Date.now(),
      });
    }
  },
});

// Cleanup old tracking records (called periodically to prevent table bloat)
// CRITICAL: Also removes orphaned "in_flight" records to prevent deadlock
export const cleanupOldTrackingRecords = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000; // 1 hour for completed/failed
    const tenMinutesAgo = now - 10 * 60 * 1000; // 10 minutes for in-flight (orphaned)

    // Find all records
    const allRecords = await ctx.db
      .query("engineRequestTracker")
      .collect();

    const toDelete = allRecords.filter((r) => {
      // Delete completed/failed records older than 1 hour
      if ((r.status === "completed" || r.status === "failed") && r.completedAt) {
        return r.completedAt < oneHourAgo;
      }

      // Delete ORPHANED in-flight records older than 10 minutes
      // These are requests that crashed/timed out without releasing
      if (r.status === "in_flight") {
        return r.startedAt < tenMinutesAgo;
      }

      return false;
    });

    // Delete old/orphaned records
    let deleted = 0;
    let orphanedCleaned = 0;
    for (const record of toDelete) {
      await ctx.db.delete(record._id);
      deleted++;
      if (record.status === "in_flight") {
        orphanedCleaned++;
        console.warn(
          `🧹 Cleaned orphaned slot: ${record.engine} (keyword: "${record.keyword}", ` +
          `started: ${new Date(record.startedAt).toISOString()})`
        );
      }
    }

    return { deleted, orphanedCleaned };
  },
});

// Simplified parent scan status update - NO MORE 117 LINES!
const updateParentScanStatus = async (ctx: any, scanId: Id<"projectScans">) => {
  try {
    const scan = await ctx.db.get(scanId);
    if (!scan) return;

    // Get latest run
    const latestRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project_scan", (q: any) => q.eq("projectScanId", scanId))
      .order("desc")
      .first();

    if (!latestRun) return;

    // BUG FIX: Handle both completed AND failed runs
    if (latestRun.status === "completed") {
      // Determine target status for completed runs
      const targetStatus = scan.type === "recurring" ? "scheduled" : "completed";
      const completionTime = latestRun.completedAt || Date.now();

      // Calculate next run time for recurring scans
      const nextRunAt = scan.type === "recurring" && scan.recurringInterval
        ? completionTime + getIntervalMs(scan.recurringInterval)
        : undefined;

      // Single atomic update
      await ctx.db.patch(scanId, {
        status: targetStatus,
        lastRunCompletedAt: completionTime,
        ...(nextRunAt && { nextRunAt }),
      });

      console.log(`Parent scan ${scanId} updated to ${targetStatus}`);
    } else if (latestRun.status === "failed") {
      // BUG FIX: Update parent scan to failed status
      const completionTime = latestRun.completedAt || Date.now();

      await ctx.db.patch(scanId, {
        status: "failed",
        lastRunCompletedAt: completionTime,
      });

      console.log(`Parent scan ${scanId} updated to failed`);
    }
    // If status is still "running" or "pending", don't update parent yet
  } catch (error) {
    console.error(`Error updating parent scan ${scanId}:`, error);
  }
};

// DataForSEO API call function (unchanged from original)
type RegularAIEngine = "chatgpt" | "claude" | "gemini" | "perplexity";
const callDataForSEOAPI = async (
  engine: RegularAIEngine,
  prompt: string,
  config: any
): Promise<{ success: boolean; data?: any; error?: string; cost?: number }> => {
  try {
    const enginePaths = {
      chatgpt: "chat_gpt",
      claude: "claude",
      gemini: "gemini", 
      perplexity: "perplexity",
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
    
    if (!data.tasks?.[0]) {
      return {
        success: false,
        error: "DataForSEO API returned no tasks",
        cost: data.cost || 0
      };
    }

    const task = data.tasks[0];
    
    if (task.status_code !== 20000) {
      return {
        success: false,
        error: `DataForSEO API task failed: ${task.status_message || 'Unknown error'}`,
        cost: task.cost || 0
      };
    }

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

// Google SERP API call function for AI Overview
const callGoogleSerpAPI = async (
  keyword: string,
  config: any
): Promise<{ success: boolean; data?: any; error?: string; cost?: number }> => {
  try {
    const endpoint = 'https://api.dataforseo.com/v3/serp/google/organic/live/advanced';
    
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
        keyword: keyword, // Use raw keyword, not modified prompt
        location_code: config.location_code || 2840,
        language_code: config.language_code || "en",
        device: config.device || "desktop",
        os: config.os || "windows",
        load_async_ai_overview: config.load_async_ai_overview || true,
        depth: 20, // Request up to ~20 organic results to reuse for Google Organic engine
      }]),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown response error');
      return {
        success: false,
        error: `Google SERP API Error: ${response.status} ${response.statusText} - ${errorText}`,
        cost: 0
      };
    }

    const data = await response.json();
    
    if (!data.tasks?.[0]) {
      return {
        success: false,
        error: "Google SERP API returned no tasks",
        cost: data.cost || 0
      };
    }

    const task = data.tasks[0];
    
    if (task.status_code !== 20000) {
      return {
        success: false,
        error: `Google SERP API task failed: ${task.status_message || 'Unknown error'}`,
        cost: task.cost || 0
      };
    }

    return {
      success: true,
      data: data,
      cost: task.cost || 0
    };

  } catch (error) {
    console.error(`Google SERP API call failed for keyword "${keyword}":`, error);
    return {
      success: false,
      error: `Network or parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      cost: 0
    };
  }
};

// Parse company rankings from DataForSEO response with inline URL resolution (defensive)
const parseCompanyRankings = async (apiResponse: any) => {
  const rawSections = apiResponse?.tasks?.[0]?.result?.[0]?.items?.[0]?.sections;
  const sections = Array.isArray(rawSections) ? rawSections : [];
  
  const responseText = sections
    .map((section: any) => section?.text || '')
    .join('');
  
  const annotations = sections
    .flatMap((section: any) => section?.annotations || []);
  
  const rankings: string[] = [];

  // First, try extracting companies using LLM (preferred over regex)
  try {
    const llmExtraction = await callOpenRouterForCompanyList(responseText);
    if (llmExtraction.success && llmExtraction.rankings && llmExtraction.rankings.length > 0) {
      // Limit to top 20 and clean names
      const cleaned = llmExtraction.rankings
        .map((c) => cleanCompanyName(c))
        .filter(Boolean)
        .slice(0, 20);
      if (cleaned.length > 0) {
        rankings.push(...cleaned);
      }
    }
  } catch {
    // Swallow and fall back to regex parsing below
  }
  
  const patterns = [
    /(\d+)\.\s*\*?\*?([^*\n]+)\*?\*?/g,
    /(\d+)\)\s*([^)\n]+)/g,
    /#(\d+):\s*([^\n:]+)/g
  ];
  
  // If LLM did not produce rankings, fall back to regex patterns
  if (rankings.length === 0) {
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
      
      if (rankings.filter(Boolean).length > 0) break;
    }
  }
  
  // Helpers kept local to avoid another action/file
  const isHttpUrl = (url: unknown): url is string =>
    typeof url === 'string' && /^https?:\/\//i.test(url);

  const isVertexRedirect = (url: unknown) =>
    isHttpUrl(url) && (url.includes('grounding-api-redirect') || url.includes('vertexaisearch.cloud.google.com'));

  const resolveRedirect = async (url: string) => {
    // Try HEAD first (cheap); if not allowed, fallback to GET
    const attempt = async (method: 'HEAD' | 'GET') => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(url, {
          method,
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TrackingsAI-URLResolver/1.0)' },
          signal: controller.signal,
        });
        // If server disallows HEAD, try GET
        if (method === 'HEAD' && res.status === 405) {
          return attempt('GET');
        }
        return res.url || url;
      } catch {
        if (method === 'HEAD') return attempt('GET');
        return url; // graceful fallback
      } finally {
        clearTimeout(timeout);
      }
    };
    return attempt('HEAD');
  };

  // Guard against missing or malformed annotations
  const sourceAnnotations: any[] = Array.isArray(annotations) ? annotations : [];
  const MAX_TO_RESOLVE = 25; // avoid storms on huge responses

  // Resolve sources concurrently; each item handles its own failure
  const rawSources = await Promise.all(
    sourceAnnotations.slice(0, MAX_TO_RESOLVE).map(async (a: any) => {
      const title = typeof a?.title === 'string' ? a.title : '';
      const rawUrl = a?.url;
      if (!isHttpUrl(rawUrl)) {
        return { title, url: undefined as string | undefined };
      }

      let finalUrl = rawUrl;

      // Try to resolve Vertex redirects via HTTP
      if (isVertexRedirect(rawUrl)) {
        finalUrl = await resolveRedirect(rawUrl);

        // VERTEX WORKAROUND: If HTTP resolution failed (URL unchanged),
        // check if the title looks like a domain and construct URL from it
        if (finalUrl === rawUrl && title) {
          const titleLower = title.toLowerCase().trim();
          // Check if title looks like a domain (has dot, no spaces, no slashes)
          if (titleLower.includes('.') && !titleLower.includes(' ') && !titleLower.includes('/')) {
            // Title looks like a domain - use it to construct the actual URL
            const cleanDomain = titleLower.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0];
            finalUrl = `https://${cleanDomain}`;
            console.log(`[SCAN] Resolved Vertex URL using title: ${rawUrl} -> ${finalUrl} (title: ${title})`);
          }
        }
      }

      return { title, url: finalUrl };
    })
  );

  // De-duplicate while preserving order and filter out undefined URLs
  const seen = new Set<string>();
  const sources = rawSources
    .filter((s) => s.url !== undefined) // Filter out undefined URLs
    .filter((s) => {
      const key = `${s.title}|${s.url}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }) as { title: string; url: string }[]; // Type assertion since we filtered out undefined URLs
  
  return {
    rankings: rankings.filter(Boolean),
    sources,
  };
};

// OpenRouter LLM extraction for company list using function calling
const callOpenRouterForCompanyList = async (
  responseText: string
): Promise<{ success: boolean; rankings?: string[]; error?: string }> => {
  try {
    const prompt = `You are given text from an AI-generated search summary that includes a ranked/numbered list of companies, websites, tools, or services.

Task: Extract ONLY the company/product/service names in the exact order they appear in the list.

Rules:
- Return the result exclusively as a function call to report_company_list.
- Do not include any additional text or commentary.
- Companies array must be ordered to reflect rank (first item is rank 1).
- Each item should be a clean name only (strip bold/markdown, numbering, trailing descriptions, and punctuation).

Examples:
Input:
1. **Ahrefs** — All-in-one SEO tool
2) Surfer SEO (content optimization)
#3: SEMrush: Keyword & competitor research

Function call:
report_company_list({"companies":["Ahrefs","Surfer SEO","SEMrush"]})

Input:
1. www.acme.com/pricing — ACME suite
2. IBM — www.ibm.com

Function call:
report_company_list({"companies":["ACME suite","IBM"]})

Now extract from this text:
${responseText}`;

    const apiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You extract clean company names and respond only via the specified function call.' },
          { role: 'user', content: prompt },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'report_company_list',
              description: 'Report the ordered list of extracted company names (rank order).',
              parameters: {
                type: 'object',
                properties: {
                  companies: {
                    type: 'array',
                    description: 'Ordered list of company/product/service names. Order reflects rank.',
                    items: { type: 'string' }
                  }
                },
                required: ['companies'],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'report_company_list' } },
        temperature: 0,
      }),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text().catch(() => 'Unknown response error');
      return { success: false, error: `OpenRouter API Error: ${apiResponse.status} ${apiResponse.statusText} - ${errorText}` };
    }

    const data = await apiResponse.json();
    const message = data?.choices?.[0]?.message;
    const argsStr = message?.tool_calls?.[0]?.function?.arguments;
    if (!argsStr) {
      return { success: false, error: 'OpenRouter did not return expected function call' };
    }

    let args: any;
    try {
      args = JSON.parse(argsStr);
    } catch (e) {
      return { success: false, error: 'Failed to parse function call arguments' };
    }

    const companies: string[] | undefined = Array.isArray(args?.companies) ? args.companies : undefined;
    if (!companies || companies.length === 0) {
      return { success: false, error: 'Empty or invalid companies list from function call' };
    }

    const lines = companies
      .map((l: string) => (typeof l === 'string' ? l.trim() : ''))
      .filter((l: string) => l.length > 0);

    return { success: true, rankings: lines };
  } catch (error) {
    return { success: false, error: `Network or request error: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
};

const cleanCompanyName = (name: string): string => {
  return name
    .replace(/\*\*/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[-–—].*/g, '')
    .trim();
};

// Extract root domain from a URL string
const extractRootDomain = (url: string): string => {
  try {
    const cleanUrl = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
    return cleanUrl.split('/')[0];
  } catch {
    return url;
  }
};

// Parse URL-level rankings from DataForSEO response using LLM with URL extraction
const parseURLRankings = async (
  apiResponse: any,
  sources: Array<{ title: string; url: string }>
): Promise<Array<{position: number, company: string, url?: string, title?: string}>> => {
  const rawSections = apiResponse?.tasks?.[0]?.result?.[0]?.items?.[0]?.sections;
  const sections = Array.isArray(rawSections) ? rawSections : [];

  const responseText = sections
    .map((section: any) => section?.text || '')
    .join('');

  // Use LLM to extract URL-level rankings
  try {
    const llmExtraction = await callOpenRouterForURLRankings(responseText, sources);
    if (llmExtraction.success && llmExtraction.rankings && llmExtraction.rankings.length > 0) {
      return llmExtraction.rankings.slice(0, 20); // Limit to top 20
    }
  } catch (error) {
    console.error('URL extraction LLM failed:', error);
  }

  // Fallback: return empty array if extraction fails
  return [];
};

// OpenRouter LLM extraction for URL-level rankings using function calling
const callOpenRouterForURLRankings = async (
  responseText: string,
  sources: Array<{ title: string; url: string }>
): Promise<{ success: boolean; rankings?: Array<{position: number, company: string, url?: string, title?: string}>; error?: string }> => {
  try {
    const sourcesText = sources
      .map((s, i) => `${i + 1}. "${s.title}" - ${s.url}`)
      .join('\n');

    const prompt = `You are extracting a RANKED LIST of specific URLs/pages from an AI search response.

GOAL: For each result mentioned, extract:
1. Position (1, 2, 3...) in ranked order
2. Company/brand name
3. Specific URL or page path (if mentioned)
4. Page title or description (if mentioned)

AI RESPONSE:
"""
${responseText}
"""

AVAILABLE SOURCES (for URL reference):
${sourcesText}

INSTRUCTIONS:
- Extract ALL URLs mentioned in ranked order
- If the same domain appears multiple times with different pages, list them separately
- If URL is not explicit, try to infer from context or sources
- Use the sources list to match companies to their URLs
- Position must be sequential (1, 2, 3, 4...)

EXAMPLES:
Input: "1. Ahrefs SEO Tools (ahrefs.com/tools) 2. Semrush Features 3. Ahrefs Backlink Checker (ahrefs.com/backlinks)"
Output: [
  {position: 1, company: "Ahrefs", url: "ahrefs.com/tools", title: "SEO Tools"},
  {position: 2, company: "Semrush", url: "semrush.com/features", title: "Features"},
  {position: 3, company: "Ahrefs", url: "ahrefs.com/backlinks", title: "Backlink Checker"}
]

Extract the URL rankings now.`;

    const apiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You extract ranked URL lists and respond only via the specified function call.' },
          { role: 'user', content: prompt },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'report_url_rankings',
              description: 'Report ranked list of URLs with positions',
              parameters: {
                type: 'object',
                properties: {
                  results: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        position: { type: 'number', description: '1-indexed rank position' },
                        company: { type: 'string', description: 'Company or brand name' },
                        url: { type: 'string', description: 'URL or domain path' },
                        title: { type: 'string', description: 'Page title or description' }
                      },
                      required: ['position', 'company']
                    }
                  }
                },
                required: ['results']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'report_url_rankings' } },
        temperature: 0,
      }),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text().catch(() => 'Unknown response error');
      return { success: false, error: `OpenRouter API Error: ${apiResponse.status} ${apiResponse.statusText} - ${errorText}` };
    }

    const data = await apiResponse.json();
    const message = data?.choices?.[0]?.message;
    const argsStr = message?.tool_calls?.[0]?.function?.arguments;
    if (!argsStr) {
      return { success: false, error: 'OpenRouter did not return expected function call' };
    }

    let args: any;
    try {
      args = JSON.parse(argsStr);
    } catch (e) {
      return { success: false, error: 'Failed to parse function call arguments' };
    }

    const results: Array<{position: number, company: string, url?: string, title?: string}> | undefined =
      Array.isArray(args?.results) ? args.results : undefined;

    if (!results || results.length === 0) {
      return { success: false, error: 'Empty or invalid results from function call' };
    }

    return { success: true, rankings: results };
  } catch (error) {
    return { success: false, error: `Network or request error: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
};

// Find project's exact URL rank in URL-level rankings
const findProjectExactURLRank = (
  rankings: Array<{position: number, company: string, url?: string, title?: string}>,
  website: string | undefined
): number | null => {
  if (!website) return null;

  // Normalize the website URL for comparison - includes full path for sub-route matching
  const normalizedWebsite = normalizeUrl(website);

  for (const result of rankings) {
    if (!result.url) continue;

    const normalizedResultUrl = normalizeUrl(result.url);

    // Exact URL match - compares down to sub-URL level route
    if (normalizedResultUrl === normalizedWebsite) {
      return result.position;
    }
  }

  return null;
};

// Normalize URL for comparison (remove protocol, www, trailing slashes, query params, hash)
const normalizeUrl = (url: string): string => {
  try {
    let normalized = url.toLowerCase().trim();

    // Add protocol if missing for URL parsing
    if (!normalized.match(/^https?:\/\//)) {
      normalized = `https://${normalized}`;
    }

    const urlObj = new URL(normalized);

    // Combine hostname (without www) and pathname (without trailing slash)
    // This excludes query params, hash, and port
    const hostname = urlObj.hostname.replace(/^www\./, '');
    const pathname = urlObj.pathname.replace(/\/$/, '');

    return hostname + pathname;
  } catch (error) {
    // Fallback to simple normalization if URL parsing fails
    return url
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//, '') // Remove protocol
      .replace(/^www\./, '') // Remove www
      .replace(/\/$/, '') // Remove trailing slash
      .split('?')[0] // Remove query params
      .split('#')[0]; // Remove hash
  }
};

// Extract AI Overview data and companies using OpenRouter
const extractAIOverviewData = async (
  serpData: any,
  projectName: string,
  projectWebsite?: string,
  scanType: "broad_mention" | "exact_url" = "broad_mention"
): Promise<{
  rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
  sources: Array<{title: string, url: string}>;
  aiOverviewData: {
    summaryText: string;
    hasAsyncContent: boolean;
    referenceCount: number;
  };
}> => {
  try {
    // Find AI Overview item in SERP results
    const aiOverviewItem = serpData?.tasks?.[0]?.result?.[0]?.items?.find(
      (item: any) => item.type === "ai_overview"
    );

    if (!aiOverviewItem) {
      throw new Error("No AI Overview found in SERP data");
    }

    // Extract summary text and metadata
    const summaryText = aiOverviewItem.items?.[0]?.text || "";
    const hasAsyncContent = aiOverviewItem.asynchronous_ai_overview || false;
    
    // Extract references/sources for company extraction
    const references: Array<{source: string, title: string, url: string}> = [];
    aiOverviewItem.items?.forEach((element: any) => {
      if (element.references && Array.isArray(element.references)) {
        element.references.forEach((ref: any) => {
          references.push({
            source: ref.source || "",
            title: ref.title || "",
            url: ref.url || ""
          });
        });
      }
    });

    // Convert references to sources format
    const sources = references.map(ref => ({
      title: ref.title,
      url: ref.url
    }));

    const aiOverviewData = {
      summaryText: summaryText,
      hasAsyncContent: hasAsyncContent,
      referenceCount: references.length
    };

    if (scanType === "exact_url") {
      // For exact_url mode, return URL-based rankings
      const urlRankings: Array<{position: number, company: string, url?: string, title?: string}> = [];

      for (let i = 0; i < Math.min(references.length, 20); i++) {
        const ref = references[i];
        const company = cleanCompanyName(ref.source) || ref.source || "";

        if (company) {
          urlRankings.push({
            position: i + 1,
            company: company,
            url: ref.url || undefined,
            title: ref.title || undefined
          });
        }
      }

      return {
        rankings: urlRankings,
        sources,
        aiOverviewData
      };
    } else {
      // For broad_mention mode, extract company names
      const companyExtraction = await callOpenRouterForCompanyList(summaryText);

      let rankings: string[] = [];
      if (companyExtraction.success && companyExtraction.rankings) {
        rankings = companyExtraction.rankings.slice(0, 20); // Limit to 20
      } else {
        // Fallback: use reference sources as companies
        rankings = references
          .map(ref => cleanCompanyName(ref.source))
          .filter(Boolean)
          .slice(0, 20);
      }

      return {
        rankings,
        sources,
        aiOverviewData
      };
    }

  } catch (error) {
    console.error("Error extracting AI Overview data:", error);
    return {
      rankings: [],
      sources: [],
      aiOverviewData: {
        summaryText: "",
        hasAsyncContent: false,
        referenceCount: 0
      }
    };
  }
};

// Extract Google Organic results from SERP data
const extractGoogleOrganicData = async (
  serpData: any,
  scanType: "broad_mention" | "exact_url" = "broad_mention"
): Promise<{
  rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
  sources: Array<{ title: string; url: string }>;
}> => {
  const items = serpData?.tasks?.[0]?.result?.[0]?.items || [];
  const organicItems = items
    .filter((i: any) => i && i.type === "organic")
    .sort((a: any, b: any) => {
      const ra = Number(a?.rank_absolute ?? a?.rank_group ?? 99999);
      const rb = Number(b?.rank_absolute ?? b?.rank_group ?? 99999);
      return ra - rb;
    });

  const toDomain = (url: string | undefined): string => {
    try {
      if (!url) return "";
      const u = new URL(url);
      return u.hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  };

  // Build a numbered plain-text list for LLM extraction to preserve rank order
  const responseText = organicItems
    .slice(0, 50)
    .map((it: any, idx: number) => {
      const domain = toDomain(it.url);
      const title = typeof it.title === "string" ? it.title : "";
      const label = title || domain;
      return `${idx + 1}. ${label}${domain ? ` — ${domain}` : ''}`;
    })
    .join('\n');

  const sources = organicItems.slice(0, 20).map((it: any) => ({
    title: typeof it.title === "string" ? it.title : (toDomain(it.url) || ""),
    url: typeof it.url === "string" ? it.url : "",
  }));

  if (scanType === "exact_url") {
    // Return URL-based rankings with position, company, url, title
    const urlRankings: Array<{position: number, company: string, url?: string, title?: string}> = [];

    for (let i = 0; i < Math.min(organicItems.length, 20); i++) {
      const item = organicItems[i];
      const domain = toDomain(item.url);
      const title = typeof item.title === "string" ? item.title : "";
      const url = typeof item.url === "string" ? item.url : "";

      if (domain || title) {
        urlRankings.push({
          position: i + 1,
          company: domain || title,
          url: url || undefined,
          title: title || undefined
        });
      }
    }

    return { rankings: urlRankings, sources };
  } else {
    // Return company name rankings (broad_mention mode)
    let rankings: string[] = [];
    try {
      const llm = await callOpenRouterForCompanyList(responseText);
      if (llm.success && llm.rankings && llm.rankings.length > 0) {
        rankings = llm.rankings.slice(0, 20);
      }
    } catch {}

    // Fallback to domain/title extraction preserving sorted order
    if (rankings.length === 0) {
      rankings = organicItems
        .map((it: any) => toDomain(it.url) || (typeof it.title === "string" ? it.title : ""))
        .map((name: string) => name?.trim())
        .filter((name: string) => !!name)
        .slice(0, 20);
    }

    return { rankings, sources };
  }
};

// Find project's rank using LLM detection (unchanged from original)
const findProjectRank = async (
  rankings: string[],
  projectName: string,
  projectWebsite?: string
): Promise<{ position: number | null; error?: string }> => {
  try {
    const llmResponse = await callOpenRouterForCompanyDetection(rankings, projectName, projectWebsite);
    
    if (llmResponse.success) {
      return {
        position: llmResponse.position || null,
        error: undefined
      };
    } else {
      const regexPosition = findProjectRankRegex(rankings, projectName);
      return {
        position: regexPosition,
        error: `LLM detection failed (${llmResponse.error}), used regex fallback`
      };
    }
  } catch (error) {
    const regexPosition = findProjectRankRegex(rankings, projectName);
    return {
      position: regexPosition,
      error: `Unexpected error in LLM detection, used regex fallback: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

const findProjectRankRegex = (rankings: string[], projectName: string): number | null => {
  const lowerProjectName = projectName.toLowerCase();
  
  for (let i = 0; i < rankings.length; i++) {
    if (rankings[i].toLowerCase().includes(lowerProjectName) ||
        lowerProjectName.includes(rankings[i].toLowerCase())) {
      return i + 1;
    }
  }
  
  return null;
};

// OpenRouter LLM detection (unchanged from original)
const callOpenRouterForCompanyDetection = async (
  rankings: string[], 
  projectName: string,
  projectWebsite?: string
): Promise<{ success: boolean; position?: number; error?: string; reasoning?: string }> => {
  try {
    const prompt = `Goal: Find the target brand's exact position (1-indexed) in the list. Be strict to avoid false positives.

My Company: "${projectName}"
My Company Website: ${projectWebsite ? `"${projectWebsite}"` : '""'}

List of Companies:
${rankings.map((company, index) => `${index + 1}. ${company}`).join('\n')}

Rules:
- Match names case-insensitively and ignore minor punctuation (dashes, dots, commas).
- Allow simple variants: spacing changes ("SurferSEO" ≈ "Surfer SEO"), common suffixes (Inc, LLC, Ltd), generic add-ons (Solutions, Tools, Software).
- If a website/domain for the target is present in an item (with/without http/https, with/without www, with paths), treat it as a match (e.g., acme.com, www.acme.com/pricing).
- Avoid substring-only matches. Example: "Dia" ≠ "Diageo". Prefer whole-word/token boundary matches.
- Acronyms: Accept an ALL-CAPS acronym only if it exactly matches the initials of the target words (e.g., "International Business Machines" → "IBM").
- Products vs companies: Only count if the line clearly refers to the brand/company itself (name or its domain). Ignore unrelated agencies/services using similar words.
- If multiple variants for the same brand appear, pick the best canonical entry (usually the first/cleanest mention) and return that position.
- If not found, return found=false (no position).

Examples (positives):
- Target "Ahrefs", Website ahrefs.com; List: "1. ahrefs.com" → position 1
- Target "SurferSEO"; List: "3. Surfer SEO Tools" → position 3
- Target "International Business Machines", Website ibm.com; List: "4. IBM" → position 4
- Target "Dia Browser"; List: "7. Dia" → position 7
- Target "Acme Corp", Website acme.com; List: "5. www.acme.com/pricing" → position 5

Examples (negatives):
- Target "Dia Browser"; List: "2. Diageo PLC" → not found
- Target "SurferSEO"; List: "8. Surf SEO Agency" → not found
- Target "Acme Corp"; List: "9. ACME Tools" → not found

Return only a function call: {found: boolean, position?: number, reasoning?: string}.`;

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
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'You are a precise company-matching agent. Output only the requested function call.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        tools: tools,
        tool_choice: { type: "function", function: { name: "report_company_position" } },
        // temperature: 0,
        // max_tokens: 1000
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
    
    if (data.error) {
      return {
        success: false,
        error: `OpenRouter API returned error: ${data.error.message || 'Unknown error'}`
      };
    }

    const message = data.choices?.[0]?.message;
    if (!message?.tool_calls?.[0]?.function?.arguments) {
      return {
        success: false,
        error: "OpenRouter API did not return expected function call response"
      };
    }

    try {
      const result = JSON.parse(message.tool_calls[0].function.arguments);
      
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
    return {
      success: false,
      error: `Network or request error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

// Test mode data population - creates sample data instantly with zero cost
export const populateTestModeData = internalMutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    keywords: v.array(v.string()),
    projectName: v.string(),
    totalOperations: v.number(),
  },
  handler: async (ctx, { scanRunId, keywords, projectName, totalOperations }) => {
    const now = Date.now();

    // Get scan run details once at the beginning
    const scanRunDetails = await ctx.db.get(scanRunId);
    if (!scanRunDetails) {
      throw new Error("Scan run not found");
    }

    // Determine scan type (defaults to broad_mention for backward compatibility)
    const scanType = scanRunDetails.scanType || "broad_mention";

    // Sample company rankings that rotate based on keyword
    const sampleCompanies = [
      "OpenAI", "Anthropic", "Google", "Microsoft", "Meta",
      "DeepMind", "Hugging Face", "Cohere", "Perplexity AI", "Scale AI",
      "Pinecone", "Weaviate", "LangChain", "Replicate", "Together AI",
      "Mistral AI", "Stability AI", "Runway ML", "DataBricks", "Snowflake"
    ];

    // Sample URLs for exact_url mode
    const sampleUrls = [
      "/platform", "/docs", "/api", "/pricing", "/blog", "/about",
      "/features", "/tools", "/solutions", "/products", "/enterprise"
    ];

    const engines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview", "google_organic"];
    let completedOperations = 0;
    const keywordEngineIds: Id<"keywordEngineScans">[] = [];

    // Create keyword engine scan records for each keyword and engine
    for (let i = 0; i < keywords.length; i++) {
      const keyword = keywords[i];

      for (const engine of engines) {
        // Create realistic rankings by shuffling companies and selecting a subset
        const shuffled = [...sampleCompanies].sort(() => Math.random() - 0.5);
        const numResults = 15 + Math.floor(Math.random() * 5); // 15-20 companies

        // Determine if the project should appear in results
        const shouldIncludeProject = Math.random() > 0.3; // 70% chance to appear

        let rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
        let projectRank: number | undefined;

        if (scanType === "exact_url") {
          // Generate URL-format rankings
          const urlRankings: Array<{position: number, company: string, url?: string, title?: string}> = [];

          // Get project details to check website URL
          const project = await ctx.db.get(scanRunDetails.projectId);
          const websiteUrl = project?.website;

          for (let j = 0; j < numResults; j++) {
            const company = shuffled[j];
            const domain = company.toLowerCase().replace(/\s+/g, '') + '.com';
            const path = sampleUrls[Math.floor(Math.random() * sampleUrls.length)];
            urlRankings.push({
              position: j + 1,
              company,
              url: `${domain}${path}`,
              title: `${company} - ${path.slice(1).charAt(0).toUpperCase() + path.slice(2)}`
            });
          }

          // Insert exact website URL at random position if it should appear and website is set
          if (shouldIncludeProject && websiteUrl) {
            const position = Math.floor(Math.random() * 8) + 1; // Random rank 1-8

            // Insert the exact website URL at this position
            urlRankings.splice(position - 1, 0, {
              position,
              company: projectName,
              url: websiteUrl,
              title: `${projectName} - Tracked URL`
            });

            // Adjust positions for items after insertion
            for (let j = position; j < urlRankings.length; j++) {
              urlRankings[j].position = j + 1;
            }

            projectRank = position;
          }

          rankings = urlRankings;
        } else {
          // Generate broad_mention format (string array)
          rankings = shuffled.slice(0, numResults);
          projectRank = shouldIncludeProject ? Math.floor(Math.random() * 8) + 1 : undefined;
        }

        // Do not inject the project name; just record projectRank/projectRanks for analysis

        // Create sample sources
        const sources = [
          { title: `${engine.toUpperCase()} Search Results for "${keyword}"`, url: `https://${engine}.example.com/search?q=${encodeURIComponent(keyword)}` },
          { title: "AI Industry Report 2024", url: "https://example.com/ai-report" },
          { title: "Technology Company Rankings", url: "https://example.com/rankings" }
        ];

        // Add AI Overview specific data for google_ai_overview engine
        const aiOverviewData = engine === "google_ai_overview" ? {
          summaryText: `AI-generated summary for "${keyword}": Based on the latest research and analysis, here are the top companies and solutions in this space. This overview synthesizes information from multiple trusted sources to provide a comprehensive view of the market landscape.`,
          hasAsyncContent: Math.random() > 0.5, // Random async content flag
          referenceCount: rankings.length
        } : undefined;

        // Direct database insert (since we're already in an internalMutation context)
        const keywordEngineId = await ctx.db.insert("keywordEngineScans", {
          userId: scanRunDetails.userId,
          projectId: scanRunDetails.projectId,
          projectScanId: scanRunDetails.projectScanId,
          projectScanRunId: scanRunId,
          keyword,
          engine,
          rankings,
          projectRank,
          sources,
          aiOverviewData,
          cost: 0, // Zero cost for test mode
          status: "completed",
          createdAt: now,
          completedAt: now,
        });

        // Add to scan run results array
        keywordEngineIds.push(keywordEngineId);

        completedOperations++;
        
        // Update progress
        const progress = Math.round((completedOperations / totalOperations) * 100);
        await ctx.db.patch(scanRunId, {
          progress,
        });
      }
    }

    // Mark scan run as completed and update keywordEngineResults
    await ctx.db.patch(scanRunId, {
      status: "completed",
      progress: 100,
      completedAt: now,
      keywordEngineResults: keywordEngineIds,
    });

    // Update parent scan status to completed
    const scanRun = await ctx.db.get(scanRunId);
    if (scanRun) {
      await updateParentScanStatus(ctx, scanRun.projectScanId);
    }

    console.log(`Test mode: Created ${completedOperations} sample keyword engine scans for scan run ${scanRunId}`);
  },
});

// Get stale scan runs (running for more than specified hours)
export const getStaleScanRuns = internalQuery({
  args: {
    staleThresholdHours: v.optional(v.number()), // Default: 24 hours
  },
  handler: async (ctx, { staleThresholdHours = 24 }) => {
    const staleThresholdMs = staleThresholdHours * 60 * 60 * 1000;
    const cutoffTime = Date.now() - staleThresholdMs;

    // Find all scan runs that are "running" and started before the cutoff time
    const staleScanRuns = await ctx.db
      .query("projectScanRuns")
      .filter((q) =>
        q.and(
          q.eq(q.field("status"), "running"),
          q.lt(q.field("startedAt"), cutoffTime)
        )
      )
      .collect();

    return staleScanRuns;
  },
});

// Mark stale scan runs as failed
export const markStaleScanRunsAsFailed = internalMutation({
  args: {
    scanRunIds: v.array(v.id("projectScanRuns")),
  },
  handler: async (ctx, { scanRunIds }) => {
    let markedCount = 0;

    for (const scanRunId of scanRunIds) {
      try {
        const scanRun = await ctx.db.get(scanRunId);
        if (!scanRun) continue;

        // Mark as failed
        await ctx.db.patch(scanRunId, {
          status: "failed",
          completedAt: Date.now(),
          errorMessage: "Scan timed out after exceeding maximum runtime",
        });

        // Update parent scan status
        await updateParentScanStatus(ctx, scanRun.projectScanId);

        markedCount++;
      } catch (error) {
        console.error(`Failed to mark scan run ${scanRunId} as failed:`, error);
      }
    }

    return markedCount;
  },
});
