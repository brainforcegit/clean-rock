/**
 * Reddit Discovery Orchestrator
 * Main workflow controller that reads like English
 */

import { v } from "convex/values";
import { internalAction, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { processSerpForRedditUrls } from "./serpProcessor";
import { hydrateRedditThreads } from "./redditHydrator";

/**
 * Main Reddit Discovery Workflow
 * Orchestrates the entire process in readable steps
 */
export const startRedditDiscovery = internalAction({
  args: {
    projectId: v.id("redditAutomationProjects"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { projectId, keywords }) => {
    try {
      // Step 1: Check if project exists and get test mode
      const project = await ctx.runQuery(internal.redditAutomations.getProjectInternal, {
        projectId,
      });

      if (!project) {
        throw new Error("Project not found");
      }

      const testMode = project.testMode || false;

      // Step 2: Deduplicate keywords before processing
      const uniqueKeywords = [...new Set(keywords.map(k => k.toLowerCase().trim()))];

      await logDiscoveryStep(ctx, projectId, "keyword_deduplication", "info",
        `Deduplicated keywords: ${keywords.length} → ${uniqueKeywords.length}`, {
          originalCount: keywords.length,
          uniqueCount: uniqueKeywords.length
        });

      // Step 3: Update project status to "running"
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 10,
        progressMessage: "Starting Reddit discovery process...",
      });

      // Step 4: Log the start of discovery
      await logDiscoveryStep(ctx, projectId, "reddit_discovery_start", "info",
        `Starting Reddit discovery for ${uniqueKeywords.length} unique keywords`, { keywordCount: uniqueKeywords.length });

      // Step 5: Search Google SERP for Reddit URLs
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 20,
        progressMessage: `Searching Google SERP for Reddit discussions (${uniqueKeywords.length} keywords)...`,
      });

      const serpResults = await ctx.runAction(internal.reddit.serpProcessor.processSerpForRedditUrls, {
        keywords: uniqueKeywords,
        testMode,
        projectId
      });

      // Step 5: Collect all found Reddit threads
      const allRedditUrlsRaw = serpResults.reduce((acc, result) => {
        return acc + (result.redditUrls?.length || 0);
      }, 0);

      const allRedditUrls = collectAllRedditUrls(serpResults);
      const totalThreadsFound = allRedditUrls.length;

      await logDiscoveryStep(ctx, projectId, "serp_processing_complete", "info",
        `Found ${totalThreadsFound} unique Reddit threads (${allRedditUrlsRaw} total before deduplication) across ${uniqueKeywords.length} keywords`,
        {
          totalThreadsFound,
          totalBeforeDedup: allRedditUrlsRaw,
          keywordsProcessed: uniqueKeywords.length,
          totalKeywords: uniqueKeywords.length
        });

      if (totalThreadsFound === 0) {
        await updateProjectProgressInternal(ctx, projectId, {
          status: "completed",
          progress: 100,
          progressMessage: "No Reddit threads found in search results",
          totalRedditThreads: 0,
          totalComments: 0,
        });
        return;
      }

      // Step 6: Hydrate Reddit threads with detailed data
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 50,
        progressMessage: `Fetching detailed data for ${totalThreadsFound} Reddit threads...`,
      });

      const threadIds = allRedditUrls.map(url => url.threadId);
      const hydratedThreads = await ctx.runAction(internal.reddit.redditHydrator.hydrateRedditThreads, { threadIds, testMode });

      // Step 7: Estimate traffic for Reddit threads
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 70,
        progressMessage: `Estimating traffic for ${totalThreadsFound} Reddit threads...`,
      });

      // Build Reddit URLs with keyword data for traffic estimation
      const keywordSearchVolumeMap = new Map<string, number>();
      project.keywords.forEach(kw => {
        keywordSearchVolumeMap.set(kw.keyword.toLowerCase().trim(), kw.searchVolume);
      });

      const redditUrlsWithData = allRedditUrls.map(url => {
        const searchVolume = keywordSearchVolumeMap.get(url.keyword.toLowerCase().trim()) || 0;
        return {
          url: `https://www.reddit.com${url.url}`,
          keyword: url.keyword,
          searchVolume,
          serpPosition: url.serpPosition,
        };
      });

      console.log(`Estimating traffic for ${redditUrlsWithData.length} Reddit URLs using SERP position calculation:`);
      redditUrlsWithData.slice(0, 3).forEach(item =>
        console.log(`- ${item.url} (keyword: "${item.keyword}", volume: ${item.searchVolume}, position: ${item.serpPosition})`)
      );

      const trafficData = await ctx.runAction(internal.reddit.trafficEstimator.estimateRedditTraffic, {
        redditUrlsWithData,
        testMode
      });

      // Calculate total estimated traffic
      const totalEstimatedTraffic = trafficData.reduce((sum, item) => sum + item.totalTraffic, 0);

      await logDiscoveryStep(ctx, projectId, "traffic_estimation_complete", "info",
        `Estimated total monthly traffic: ${totalEstimatedTraffic.toLocaleString()} visits`,
        { totalEstimatedTraffic, threadsAnalyzed: trafficData.length });

      // Step 8: Store all the data in database
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 85,
        progressMessage: "Storing Reddit threads and comments...",
      });

      const storedCounts = await storeRedditData(ctx, projectId, allRedditUrls, hydratedThreads, trafficData);

      // Step 9: Complete the discovery process
      await updateProjectProgressInternal(ctx, projectId, {
        status: "completed",
        progress: 100,
        progressMessage: `Discovery complete! Found ${storedCounts.threads} threads with ${storedCounts.comments} comments`,
        totalRedditThreads: storedCounts.threads,
        totalComments: storedCounts.comments,
        estimatedMonthlyTraffic: totalEstimatedTraffic,
      });

      await logDiscoveryStep(ctx, projectId, "reddit_discovery_complete", "info",
        `Reddit discovery completed successfully`, storedCounts);

    } catch (error) {
      // Handle any errors in the discovery process
      await handleDiscoveryError(ctx, projectId, error);
    }
  },
});

/**
 * Collect all Reddit URLs from SERP results
 */
function collectAllRedditUrls(serpResults: any[]) {
  const allUrls: any[] = [];
  const threadKeywordMap = new Map<string, string[]>(); // Track which keywords found each thread

  serpResults.forEach(result => {
    if (result.redditUrls && Array.isArray(result.redditUrls)) {
      result.redditUrls.forEach((url: any) => {
        // Track keywords for each thread
        if (!threadKeywordMap.has(url.threadId)) {
          threadKeywordMap.set(url.threadId, []);
        }
        threadKeywordMap.get(url.threadId)!.push(result.keyword);

        // Add the URL with the keyword
        allUrls.push({
          ...url,
          keyword: result.keyword
        });
      });
    }
  });

  // Remove duplicates based on threadId, keeping the first occurrence
  // But merge keywords to show which keywords discovered this thread
  const seen = new Set();
  const dedupedUrls: any[] = [];

  allUrls.forEach(url => {
    if (!seen.has(url.threadId)) {
      seen.add(url.threadId);
      // Add all keywords that found this thread
      const keywords = threadKeywordMap.get(url.threadId) || [url.keyword];
      dedupedUrls.push({
        ...url,
        keyword: url.keyword, // Keep primary keyword for storage
        allKeywords: keywords // Track all keywords for logging
      });
    }
  });

  console.log(`Deduplication: ${allUrls.length} total URLs → ${dedupedUrls.length} unique threads`);

  return dedupedUrls;
}

/**
 * Store Reddit data in database
 */
async function storeRedditData(ctx: any, projectId: Id<"redditAutomationProjects">, dedupedUrls: any[], hydratedThreads: any[], trafficData?: any[]) {
  let threadsStored = 0;
  let commentsStored = 0;

  // Create a map of threadId to hydrated data for easy lookup
  const hydratedMap = new Map();
  hydratedThreads.forEach(ht => {
    hydratedMap.set(ht.thread.threadId, ht);
  });

  // Create a map of URL to traffic data
  const trafficMap = new Map();
  if (trafficData) {
    console.log(`Mapping traffic data for ${trafficData.length} URLs`);
    trafficData.forEach(td => {
      // Extract thread ID from full Reddit URL
      const match = td.url.match(/\/r\/\w+\/comments\/(\w+)/);
      if (match) {
        console.log(`Mapped traffic ${td.totalTraffic} for thread ${match[1]}`);
        trafficMap.set(match[1], td);
      } else {
        console.log(`Failed to extract thread ID from URL: ${td.url}`);
      }
    });
  }

  // Process each deduplicated Reddit URL (no duplicates!)
  for (const redditUrl of dedupedUrls) {
    const hydratedData = hydratedMap.get(redditUrl.threadId);
    const threadTrafficData = trafficMap.get(redditUrl.threadId);

    if (hydratedData && !hydratedData.error) {
      // Store the thread with traffic data
      const threadId = await ctx.runMutation(internal.redditAutomations.createRedditThread, {
        projectId,
        keyword: redditUrl.keyword, // Use keyword from deduplicated URL
        serpPosition: redditUrl.serpPosition,
        serpSnippet: redditUrl.serpSnippet,
        threadData: hydratedData.thread,
        estimatedTraffic: threadTrafficData?.totalTraffic || 0,
      });

      threadsStored++;

      // Store the comments
      for (const comment of hydratedData.comments) {
        await ctx.runMutation(internal.redditAutomations.createRedditComment, {
          projectId,
          threadId,
          commentData: comment,
        });
        commentsStored++;
      }
    }
  }

  return { threads: threadsStored, comments: commentsStored };
}

/**
 * Update project progress and status
 */
async function updateProjectProgressInternal(ctx: any, projectId: Id<"redditAutomationProjects">, updates: any) {
  await ctx.runMutation(internal.redditAutomations.updateProjectProgressInternal, {
    projectId,
    ...updates,
  });
}

/**
 * Log discovery step
 */
async function logDiscoveryStep(ctx: any, projectId: Id<"redditAutomationProjects">, step: string, level: string, message: string, data?: any) {
  await ctx.runMutation(internal.redditAutomations.createRedditLog, {
    projectId,
    step,
    level,
    message,
    data: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * Handle discovery errors
 */
async function handleDiscoveryError(ctx: any, projectId: Id<"redditAutomationProjects">, error: any) {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error during Reddit discovery';

  await updateProjectProgressInternal(ctx, projectId, {
    status: "failed",
    progress: 0,
    progressMessage: `Discovery failed: ${errorMessage}`,
    errorMessage,
  });

  await logDiscoveryStep(ctx, projectId, "reddit_discovery_error", "error", errorMessage, {
    error: errorMessage,
    stack: error instanceof Error ? error.stack : undefined,
  });
}

/**
 * Update project progress (exported for use by serpProcessor)
 */
export const updateProjectProgress = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    progress: v.optional(v.number()),
    progressMessage: v.optional(v.string()),
  },
  handler: async (ctx, { projectId, progress, progressMessage }) => {
    const updateData: any = {};
    if (progress !== undefined) updateData.progress = progress;
    if (progressMessage !== undefined) updateData.progressMessage = progressMessage;

    await ctx.db.patch(projectId, updateData);
  },
});

/**
 * Log progress step (exported for use by serpProcessor)
 */
export const logProgressStep = internalMutation({
  args: {
    projectId: v.id("redditAutomationProjects"),
    step: v.string(),
    message: v.string(),
    data: v.optional(v.string()),
  },
  handler: async (ctx, { projectId, step, message, data }) => {
    // Get project to find userId
    const project = await ctx.db.get(projectId);
    if (!project) throw new Error("Project not found");

    await ctx.db.insert("redditAutomationLogs", {
      userId: project.userId,
      projectId,
      step,
      level: "info",
      message,
      data,
      createdAt: Date.now(),
    });
  },
});

