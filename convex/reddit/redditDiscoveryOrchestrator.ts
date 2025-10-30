/**
 * Reddit Discovery Orchestrator
 *
 * What we're implementing:
 * - Take user-provided keywords, expand/rewrite to high‑intent variants,
 *   then discover Google SERP results that point to Reddit discussions.
 * - Hydrate each discovered Reddit thread with metadata + a small, relevant
 *   comment sample to enable fast triage and authentic outreach.
 * - Persist threads and comments in Convex with enough context for reply
 *   generation and follow‑up monitoring.
 *
 * Product rule (important):
 * - Skip any Reddit thread that can't be commented on (archived, locked,
 *   removed, quarantined, or in a gated subreddit such as private,
 *   restricted, premium-only, or employees-only communities). These items are
 *   read-only or inaccessible for most users, so we log and continue.
 */

import { v } from "convex/values";
import { internalAction, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { processSerpForRedditUrls } from "./serpProcessor";
import { api } from "../_generated/api";
import { hydrateRedditThreads } from "./redditHydrator";
import type { RedditThreadData } from "./redditHydrator";
import { getSubredditAccessBlock, isThreadBodyUnavailable } from "./threadAccessGuards";
import {
  openRouterJSONSchema,
  OPENROUTER_MODEL,
  openRouterKeywordWebResearch,
  OpenRouterWebSearchContext,
} from "../utils/openrouter";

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
      const dedupedKeywords = [...new Set(keywords.map(k => k.toLowerCase().trim()))];

      await logDiscoveryStep(ctx, projectId, "keyword_deduplication", "info",
        `📝 Optimized ${keywords.length} search terms`, {
          originalCount: keywords.length,
          uniqueCount: dedupedKeywords.length
        });

      // Step 2.5: Expand keywords to high intent variants before discovery
      const keywordPreparation = await prepareKeywordsForDiscovery(
        ctx,
        projectId,
        project,
        dedupedKeywords,
        testMode
      );

      const preparedKeywords = keywordPreparation.finalKeywords;

      if (preparedKeywords.length === 0) {
        await updateProjectProgressInternal(ctx, projectId, {
          status: "failed",
          progress: 0,
          progressMessage: "⚠️ No suitable keywords found",
          errorMessage: "Keyword expansion returned no results",
        });

        await logDiscoveryStep(ctx, projectId, "keyword_expansion_failed", "error",
          "⚠️ Unable to expand search terms", {
            dedupedKeywordCount: dedupedKeywords.length,
          });

        return;
      }

      // Step 3: Update project status to "running"
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 10,
        progressMessage: "🔍 Starting search for Reddit discussions...",
      });

      // Step 4: Log the start of discovery
      await logDiscoveryStep(ctx, projectId, "reddit_discovery_start", "info",
        `🚀 Beginning search with ${preparedKeywords.length} optimized terms`, {
          keywordCount: preparedKeywords.length,
          originalSeedCount: dedupedKeywords.length,
          expandedKeywords: keywordPreparation.expandedKeywordCount,
          highIntentKeywords: preparedKeywords.length,
        });

      // Step 5: Search Google SERP for Reddit URLs
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 20,
        progressMessage: "🌐 Searching for relevant discussions...",
      });

      const serpResults = await ctx.runAction(internal.reddit.serpProcessor.processSerpForRedditUrls, {
        keywords: preparedKeywords,
        testMode,
        projectId
      });

      // Step 5: Collect all found Reddit threads
      const allRedditUrlsRaw = serpResults.reduce((acc: number, result: any) => {
        return acc + (result.redditUrls?.length || 0);
      }, 0);

      const allRedditUrls = collectAllRedditUrls(serpResults);
      const totalThreadsFound = allRedditUrls.length;

      await logDiscoveryStep(ctx, projectId, "serp_processing_complete", "info",
        `✅ Found ${totalThreadsFound} relevant discussions`,
        {
          totalThreadsFound,
          totalBeforeDedup: allRedditUrlsRaw,
          keywordsProcessed: preparedKeywords.length,
          totalKeywords: preparedKeywords.length
        });

      if (totalThreadsFound === 0) {
        await updateProjectProgressInternal(ctx, projectId, {
          status: "completed",
          progress: 100,
          progressMessage: "😔 No discussions found for your topics",
          totalRedditThreads: 0,
          totalComments: 0,
        });
        return;
      }

      // Step 6: Hydrate Reddit threads with detailed data
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 50,
        progressMessage: "📊 Analyzing discussion quality...",
      });

      const threadIds = allRedditUrls.map(url => url.threadId);
      const hydratedThreads = await ctx.runAction(internal.reddit.redditHydrator.hydrateRedditThreads, { threadIds, testMode });

      // Step 7: Estimate traffic for Reddit threads (single bulk call inside estimator)
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 70,
        progressMessage: "📈 Calculating engagement potential...",
      });

      await logDiscoveryStep(ctx, projectId, "traffic_batch_request", "info",
        `📈 Analyzing engagement for ${allRedditUrls.length} discussions`,
        {
          targets: allRedditUrls.slice(0, 10).map(u => `https://www.reddit.com${u.url}`),
          sampleCount: Math.min(10, allRedditUrls.length),
          totalTargets: allRedditUrls.length,
        }
      );

      // Build Reddit URLs with keyword data for traffic estimation
      const keywordSearchVolumeMap = new Map<string, number>();
      // Use prepared keyword metadata first, fall back to stored project keywords
      keywordPreparation.keywordMetadata.forEach(kw => {
        keywordSearchVolumeMap.set(kw.keyword.toLowerCase().trim(), kw.searchVolume);
      });

      project.keywords.forEach((kw: any) => {
        if (!keywordSearchVolumeMap.has(kw.keyword.toLowerCase().trim())) {
          keywordSearchVolumeMap.set(kw.keyword.toLowerCase().trim(), kw.searchVolume);
        }
      });

      const redditUrlsWithData = allRedditUrls.map(url => {
        const searchVolume = keywordSearchVolumeMap.get(url.keyword.toLowerCase().trim()) || 0;
        const fullUrl = typeof url.url === 'string' && url.url.startsWith('http')
          ? url.url
          : `https://www.reddit.com${url.url}`;
        return {
          url: fullUrl,
          keyword: url.keyword,
          searchVolume,
          serpPosition: url.serpPosition,
        };
      });

      console.log(`Estimating traffic for ${redditUrlsWithData.length} Reddit URLs via DataForSEO Labs bulk traffic estimation:`);
      redditUrlsWithData.slice(0, 3).forEach(item =>
        console.log(`- ${item.url} (keyword: "${item.keyword}", volume: ${item.searchVolume}, position: ${item.serpPosition})`)
      );

      const trafficDataRaw = await ctx.runAction(internal.reddit.trafficEstimator.estimateRedditTraffic, {
        redditUrlsWithData,
        testMode,
        projectId,
      });
      // In-memory de-dup by threadId (prefer max traffic)
      const byTid = new Map<string, any>();
      for (const td of trafficDataRaw) {
        const m = td?.url?.match(/\/comments\/(\w+)\//);
        const tid = m?.[1];
        if (!tid) continue;
        const prev = byTid.get(tid);
        if (!prev || (td.totalTraffic ?? 0) > (prev.totalTraffic ?? 0)) byTid.set(tid, td);
      }
      const trafficData = Array.from(byTid.values());

      // Calculate total estimated traffic
      const totalEstimatedTraffic = trafficData.reduce((sum: number, item: any) => sum + item.totalTraffic, 0);

      const nonZero = trafficData.filter((t: any) => t.totalTraffic > 0).length;
      const zeros = trafficData.length - nonZero;
      await logDiscoveryStep(ctx, projectId, "traffic_batch_result_summary", "info",
        `📊 Found ${nonZero} high-engagement discussions`,
        {
          nonZero,
          zeros,
          totalEstimatedTraffic,
          sample: trafficData.slice(0, 5)
        }
      );

      await logDiscoveryStep(ctx, projectId, "traffic_estimation_complete", "info",
        `🎆 Total monthly reach: ${totalEstimatedTraffic.toLocaleString()} potential views`,
        { totalEstimatedTraffic, threadsAnalyzed: trafficData.length });

      // Step 8: Store all the data in database
      await updateProjectProgressInternal(ctx, projectId, {
        status: "running",
        progress: 85,
        progressMessage: "💾 Organizing your results...",
      });

      const storedCounts = await storeRedditData(ctx, projectId, allRedditUrls, hydratedThreads, trafficData);

      // Step 8.5: Recompute definitive totals from DB to avoid drift
      const allThreads = await ctx.runQuery(api.redditAutomations.getProjectThreads, {
        projectId,
        userId: (await ctx.runQuery(internal.redditAutomations.getProjectInternal, { projectId }))!.userId,
      }).catch(() => [] as any[]);
      const threadsCount = Array.isArray(allThreads) ? allThreads.length : storedCounts.threads;

      // Count comments precisely
      let commentsCount = 0;
      if (Array.isArray(allThreads) && allThreads.length > 0) {
        for (const th of allThreads.slice(0, 500)) {
          // limit counting on very large sets; fallback to storedCounts
          const cs = await ctx.runQuery(api.redditAutomations.getThreadComments, {
            threadId: th._id,
            userId: th.userId,
          }).catch(() => [] as any[]);
          commentsCount += cs.length;
        }
        if (allThreads.length > 500) {
          // If more than 500 threads, keep stored estimate for remainder
          commentsCount = Math.max(commentsCount, storedCounts.comments);
        }
      } else {
        commentsCount = storedCounts.comments;
      }

      // Recalculate estimated traffic from ACTUALLY stored threads (some may have been filtered out)
      const actualEstimatedTraffic = Array.isArray(allThreads) && allThreads.length > 0
        ? allThreads.reduce((sum: number, thread: any) => sum + (thread.estimatedTraffic || 0), 0)
        : totalEstimatedTraffic;

      console.log(`Traffic recalculation: initial=${totalEstimatedTraffic}, actual_stored=${actualEstimatedTraffic}, threads=${threadsCount}`);

      // Step 9: Complete the discovery process using recomputed totals
      await updateProjectProgressInternal(ctx, projectId, {
        status: "completed",
        progress: 100,
        progressMessage: `✅ Search complete! Found ${threadsCount} discussions with ${commentsCount} comments`,
        totalRedditThreads: threadsCount,
        totalComments: commentsCount,
        estimatedMonthlyTraffic: actualEstimatedTraffic,
      });

      await logDiscoveryStep(ctx, projectId, "reddit_discovery_complete", "info",
        `✨ Discovery completed successfully`, { threads: threadsCount, comments: commentsCount });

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
  // Prefer best (lowest) serpPosition per threadId and merge keyword context
  const bestByThread = new Map<string, any>();
  const keywordsByThread = new Map<string, string[]>();

  for (const result of serpResults) {
    const list = Array.isArray(result?.redditUrls) ? result.redditUrls : [];
    for (const u of list) {
      const tid = u?.threadId;
      if (!tid) continue;

      if (!keywordsByThread.has(tid)) keywordsByThread.set(tid, []);
      keywordsByThread.get(tid)!.push(result.keyword);

      const prev = bestByThread.get(tid);
      const rank = typeof u.serpPosition === 'number' && u.serpPosition > 0 ? u.serpPosition : 9999;
      const prevRank = typeof prev?.serpPosition === 'number' && prev.serpPosition > 0 ? prev.serpPosition : 9999;
      if (!prev || rank < prevRank) {
        bestByThread.set(tid, { ...u, keyword: result.keyword });
      }
    }
  }

  const deduped: any[] = [];
  for (const [tid, u] of bestByThread.entries()) {
    deduped.push({ ...u, allKeywords: keywordsByThread.get(tid) || [u.keyword] });
  }

  const total = Array.from(keywordsByThread.values()).reduce((a, c) => a + c.length, 0);
  console.log(`Deduplication: ${total} total URLs → ${deduped.length} unique threads`);
  return deduped;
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
      const skip = getUncommentableThreadReason(hydratedData.thread);
      if (skip) {
        await logDiscoveryStep(
          ctx,
          projectId,
          skip.step,
          "info",
          skip.message,
          skip.meta
        );
        continue;
      }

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

function getUncommentableThreadReason(thread: RedditThreadData | undefined) {
  if (!thread) return null;

  const baseMeta = {
    threadId: thread.threadId,
    url: thread.url,
    subreddit: thread.subreddit,
  };

  if (thread.isRemoved || isThreadBodyUnavailable(thread)) {
    return {
      step: "skip_removed_thread",
      message: "🚫 Skipping removed discussion (content unavailable)",
      meta: {
        ...baseMeta,
        removed: true,
      },
    };
  }

  if (thread.isLocked) {
    return {
      step: "skip_locked_thread",
      message: "🔒 Skipping locked discussion (comments disabled)",
      meta: baseMeta,
    };
  }

  if (thread.isArchived) {
    return {
      step: "skip_archived_thread",
      message: "📋 Skipping archived discussion (no longer active)",
      meta: baseMeta,
    };
  }

  if (thread.isQuarantined) {
    return {
      step: "skip_quarantined_thread",
      message: "⚠️ Skipping quarantined subreddit (requires opt-in)",
      meta: {
        ...baseMeta,
        subredditType: thread.subredditType,
      },
    };
  }

  const accessBlock = getSubredditAccessBlock(thread.subredditType);
  if (accessBlock) {
    return {
      step: accessBlock.step,
      message: accessBlock.message,
      meta: {
        ...baseMeta,
        subredditType: thread.subredditType,
      },
    };
  }

  return null;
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
    progressMessage: `❌ Search failed: ${errorMessage}`,
    errorMessage,
  });

  await logDiscoveryStep(ctx, projectId, "reddit_discovery_error", "error", errorMessage, {
    error: errorMessage,
    stack: error instanceof Error ? error.stack : undefined,
  });
}

type KeywordMetadata = {
  keyword: string;
  searchVolume: number;
};

type KeywordPreparationResult = {
  finalKeywords: string[];
  keywordMetadata: KeywordMetadata[];
  expandedKeywordCount: number;
};

async function fetchKeywordWebContext(
  ctx: any,
  projectId: Id<"redditAutomationProjects">,
  keywords: string[],
  businessDescription?: string | null,
  testMode?: boolean,
): Promise<OpenRouterWebSearchContext | null> {
  const trimmed = keywords
    .map((kw) => kw?.trim())
    .filter((kw): kw is string => !!kw && kw.length > 0);
  if (trimmed.length === 0) {
    return null;
  }

  const limited = trimmed.slice(0, 12);

  await logDiscoveryStep(
    ctx,
    projectId,
    "keyword_web_search_start",
    "info",
    `🌐 Researching live context for ${limited.length} seed terms`,
    { keywords: limited, testMode: !!testMode },
  );

  try {
    const research = await openRouterKeywordWebResearch(limited, businessDescription);

    if (!research.ok || !research.context || research.context.insights.length === 0) {
      await logDiscoveryStep(
        ctx,
        projectId,
        "keyword_web_search_empty",
        "warn",
        research.error || "Web search returned no actionable insights",
        { keywords: limited },
      );
      return null;
    }

    await logDiscoveryStep(
      ctx,
      projectId,
      "keyword_web_search_complete",
      "info",
      "✅ Web search context captured",
      {
        insights: research.context.insights.slice(0, 5),
        sources: research.context.sources?.slice(0, 5),
        cost: research.cost,
      },
    );

    return research.context;
  } catch (error) {
    await logDiscoveryStep(
      ctx,
      projectId,
      "keyword_web_search_error",
      "error",
      error instanceof Error ? error.message : "Unknown error while fetching web search context",
      { keywords: limited },
    );
    return null;
  }
}

async function prepareKeywordsForDiscovery(
  ctx: any,
  projectId: Id<"redditAutomationProjects">,
  project: Doc<"redditAutomationProjects">,
  seedKeywords: string[],
  testMode: boolean,
): Promise<KeywordPreparationResult> {
  if (seedKeywords.length === 0) {
    return { finalKeywords: [], keywordMetadata: [], expandedKeywordCount: 0 };
  }

  await logDiscoveryStep(ctx, projectId, "keyword_expansion_start", "info",
    `📝 Expanding ${seedKeywords.length} search terms`, {
      seedKeywords: seedKeywords.slice(0, 10),
    });

  if (testMode) {
    const simulated = seedKeywords.flatMap((keyword) => {
      const base = keyword.trim();
      return [
        base,
        `best ${base} 2024`,
        `${base} worth it`,
        `${base} reddit recommendations`,
      ];
    });

    const deduped = dedupeKeywords(simulated, 60);
    const metadata = deduped.map((keyword) => ({ keyword, searchVolume: 0 }));

    await logDiscoveryStep(ctx, projectId, "keyword_expansion_complete", "info",
      `✅ Prepared ${metadata.length} search terms`, {
        seedCount: seedKeywords.length,
        expandedCount: metadata.length,
      });

    return {
      finalKeywords: metadata.map((item) => item.keyword),
      keywordMetadata: metadata,
      expandedKeywordCount: Math.max(metadata.length - seedKeywords.length, 0),
    };
  }
  // TEMPORARY: Bypass DFS KFK and go straight to OpenRouter rewrite for testing
  await logDiscoveryStep(
    ctx,
    projectId,
    "dfs_kfk_bypass_temp",
    "info",
    "🔧 Optimizing search terms for better results",
    { seedCount: seedKeywords.length }
  );

  const keywordsForIntentBypass = seedKeywords.map((keyword) => ({ keyword, searchVolume: 0 }));

  const webSearchContext = await fetchKeywordWebContext(
    ctx,
    projectId,
    keywordsForIntentBypass.map((k) => k.keyword),
    project.description,
    testMode,
  );

  const rewriteBypass = await rewriteKeywordsHighIntent(
    keywordsForIntentBypass.map((k) => k.keyword),
    project.description,
    webSearchContext,
  );

  if (!rewriteBypass.success) {
    await logDiscoveryStep(ctx, projectId, "high_intent_rewrite_skipped", "warn",
      "⚠️ Using original search terms", { keywordCount: keywordsForIntentBypass.length });

    return {
      finalKeywords: seedKeywords,
      keywordMetadata: keywordsForIntentBypass,
      expandedKeywordCount: 0,
    };
  }

  await logDiscoveryStep(ctx, projectId, "high_intent_rewrite_complete", "info",
    `✨ Enhanced ${rewriteBypass.items.length} search terms for better targeting`, {
      requestedCount: keywordsForIntentBypass.length,
      returnedCount: rewriteBypass.items.length,
    });

  const volumeMapBypass = new Map<string, number>();
  keywordsForIntentBypass.forEach((item) => volumeMapBypass.set(item.keyword.toLowerCase(), item.searchVolume ?? 0));

  const finalMapBypass = new Map<string, KeywordMetadata>();
  rewriteBypass.items.forEach((entry) => {
    const rewritten = entry.rewritten?.trim();
    if (!rewritten) return;
    const lower = rewritten.toLowerCase();
    const volume = volumeMapBypass.get(entry.original.toLowerCase()) ?? volumeMapBypass.get(lower) ?? 0;
    if (!finalMapBypass.has(lower)) finalMapBypass.set(lower, { keyword: rewritten, searchVolume: volume });
  });

  // Ensure original seeds persist
  seedKeywords.forEach((kw) => {
    const cleaned = kw.trim(); if (!cleaned) return;
    const lower = cleaned.toLowerCase();
    if (!finalMapBypass.has(lower)) finalMapBypass.set(lower, { keyword: cleaned, searchVolume: volumeMapBypass.get(lower) ?? 0 });
  });

  const finalKeywordsBypass = Array.from(finalMapBypass.values()).slice(0, 80);
  return {
    finalKeywords: finalKeywordsBypass.map((i) => i.keyword),
    keywordMetadata: finalKeywordsBypass,
    expandedKeywordCount: rewriteBypass.items.length,
  };

  /* TEMP DISABLED: DFS keywords_for_keywords expansion path
  const expansion = await fetchExpandedKeywords(ctx, projectId, seedKeywords);

  if (!expansion.success) {
    await logDiscoveryStep(ctx, projectId, "keyword_expansion_error", "warn",
      expansion.error || "Keyword expansion failed", {
        seedCount: seedKeywords.length,
      });

    const fallbackMetadata = seedKeywords.map((keyword) => ({ keyword, searchVolume: 0 }));

    return {
      finalKeywords: fallbackMetadata.map((item) => item.keyword),
      keywordMetadata: fallbackMetadata,
      expandedKeywordCount: 0,
    };
  }

  const expansionMetadata = expansion.items;

  await logDiscoveryStep(ctx, projectId, "keyword_expansion_complete", "info",
    `Keyword expansion complete: ${seedKeywords.length} seeds → ${expansionMetadata.length} expanded keywords`, {
      seedCount: seedKeywords.length,
      expandedCount: expansionMetadata.length,
      cost: expansion.cost,
    });

  const keywordsForIntent = expansionMetadata.length > 0
    ? expansionMetadata
    : seedKeywords.map((keyword) => ({ keyword, searchVolume: 0 }));

  const rewrite = await rewriteKeywordsHighIntent(
    keywordsForIntent.map((item) => item.keyword),
    project.description,
  );

  if (!rewrite.success) {
    await logDiscoveryStep(ctx, projectId, "high_intent_rewrite_skipped", "warn",
      rewrite.error || "OpenRouter unavailable", {
        keywordCount: keywordsForIntent.length,
      });

    const fallbackKeywords = keywordsForIntent.map((item) => item.keyword);
    const fallbackMetadata = keywordsForIntent.map((item) => ({
      keyword: item.keyword,
      searchVolume: item.searchVolume,
    }));

    return {
      finalKeywords: fallbackKeywords,
      keywordMetadata: fallbackMetadata,
      expandedKeywordCount: expansionMetadata.length,
    };
  }

  await logDiscoveryStep(ctx, projectId, "high_intent_rewrite_complete", "info",
    `High-intent rewrite complete: produced ${rewrite.items.length} keywords`, {
      requestedCount: keywordsForIntent.length,
      returnedCount: rewrite.items.length,
      cost: rewrite.cost,
    });

  const volumeMap = new Map<string, number>();
  keywordsForIntent.forEach((item) => {
    volumeMap.set(item.keyword.toLowerCase(), item.searchVolume ?? 0);
  });

  const finalMap = new Map<string, KeywordMetadata>();

  rewrite.items.forEach((entry) => {
    const rewritten = entry.rewritten?.trim();
    if (!rewritten) return;
    const lowerRewritten = rewritten.toLowerCase();
    const volume = volumeMap.get(entry.original.toLowerCase())
      ?? volumeMap.get(lowerRewritten)
      ?? 0;
    if (!finalMap.has(lowerRewritten)) {
      finalMap.set(lowerRewritten, {
        keyword: rewritten,
        searchVolume: volume,
      });
    }
  });

  // Ensure we retain original seed keywords as fallback entries
  seedKeywords.forEach((keyword) => {
    const cleaned = keyword.trim();
    if (!cleaned) return;
    const lower = cleaned.toLowerCase();
    if (!finalMap.has(lower)) {
      finalMap.set(lower, {
        keyword: cleaned,
        searchVolume: volumeMap.get(lower) ?? 0,
      });
    }
  });

  const finalKeywords = Array.from(finalMap.values())
    .slice(0, 80); // Keep the list focused

  return {
    finalKeywords: finalKeywords.map((item) => item.keyword),
    keywordMetadata: finalKeywords,
    expandedKeywordCount: expansionMetadata.length,
  };
  */
}

async function fetchExpandedKeywords(
  ctx: any,
  projectId: Id<"redditAutomationProjects">,
  seedKeywords: string[]
): Promise<{
  success: boolean;
  items: KeywordMetadata[];
  cost?: number;
  error?: string;
}> {
  const username = process.env.DATAFORSEO_USERNAME;
  const password = process.env.DATAFORSEO_PASSWORD;

  if (!username || !password) {
    // Log missing credentials for visibility
    await logDiscoveryStep(ctx, projectId, "dfs_kfk_missing_credentials", "error", "Missing DataForSEO credentials for keywords_for_keywords");
    return {
      success: false,
      items: [],
      error: "Missing DataForSEO credentials",
    };
  }

  const chunks = chunkArray(seedKeywords, 20);
  const aggregated: KeywordMetadata[] = [];
  let totalCost = 0;

  // Log the start of DFS expansion
  await logDiscoveryStep(
    ctx,
    projectId,
    "dfs_kfk_start",
    "info",
    `Starting DataForSEO keywords_for_keywords for ${seedKeywords.length} seeds in ${chunks.length} chunk(s)`,
    {
      seeds: seedKeywords.slice(0, 20),
      totalSeeds: seedKeywords.length,
      chunks: chunks.length,
    }
  );

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (chunk.length === 0) continue;

    const body = [
      {
        keywords: chunk,
        location_code: 2840,
        language_code: "en",
        limit: 60,
      },
    ];

    // Log outgoing request metadata (no creds)
  await logDiscoveryStep(
    ctx,
    projectId,
    "dfs_kfk_request",
    "info",
    `Requesting DFS keywords_for_keywords for chunk ${i + 1}/${chunks.length} (${chunk.length} seeds)`,
    {
      chunkIndex: i + 1,
      chunkSize: chunk.length,
      keywordsSample: chunk.slice(0, 20),
    }
  );

    const response = await fetch(
      "https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${toBasicAuth(username, password)}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      await logDiscoveryStep(
        ctx,
        projectId,
        "dfs_kfk_error",
        "error",
        `DFS keywords_for_keywords failed for chunk ${i + 1}/${chunks.length}: ${response.status} ${response.statusText}`,
        {
          status: response.status,
          statusText: response.statusText,
          errorText,
          chunkIndex: i + 1,
          chunkSize: chunk.length,
        }
      );
      return {
        success: false,
        items: [],
        error: `DataForSEO keywords_for_keywords error: ${response.status} ${response.statusText} ${errorText}`,
      };
    }

    const data = await response.json();
    const task = data?.tasks?.[0];
    const result: any[] = task?.result || [];

    totalCost += typeof task?.cost === "number" ? task.cost : 0;

    // Log success with counts and a small sample
  await logDiscoveryStep(
    ctx,
    projectId,
    "dfs_kfk_success",
    "info",
    `DFS keywords_for_keywords succeeded for chunk ${i + 1}/${chunks.length} with ${result.length} results`,
    {
      chunkIndex: i + 1,
      chunkSize: chunk.length,
      resultCount: result.length,
      sample: result.slice(0, 10).map((r: any) => ({
        keyword: r?.keyword,
        search_volume: r?.search_volume,
      })),
      reportedCost: task?.cost ?? 0,
    }
  );

    result.forEach((item: any) => {
      if (!item || typeof item.keyword !== "string") return;
      const keyword = item.keyword.trim();
      if (!keyword) return;
      aggregated.push({
        keyword,
        searchVolume: typeof item.search_volume === "number" ? item.search_volume : 0,
      });
    });
  }

  const deduped = dedupeKeywords(
    aggregated.map((item) => item.keyword),
    80,
  ).map((keyword) => {
    const lower = keyword.toLowerCase();
    const source = aggregated.find((item) => item.keyword.toLowerCase() === lower);
    return {
      keyword,
      searchVolume: source?.searchVolume ?? 0,
    };
  });

  // Log aggregate results
  await logDiscoveryStep(
    ctx,
    projectId,
    "dfs_kfk_aggregate",
    "info",
    `Aggregated DFS expansion: ${aggregated.length} raw → ${deduped.length} unique`,
    {
      rawCount: aggregated.length,
      uniqueCount: deduped.length,
      totalCost,
      sample: deduped.slice(0, 20),
    }
  );

  return {
    success: true,
    items: deduped,
    cost: totalCost,
  };
}

async function rewriteKeywordsHighIntent(
  keywords: string[],
  businessDescription?: string | null,
  webSearchContext?: OpenRouterWebSearchContext | null,
): Promise<{
  success: boolean;
  items: { original: string; rewritten: string }[];
  cost?: number;
  error?: string;
}> {
  if (keywords.length === 0) {
    return { success: true, items: [] };
  }

  const system = "You are a keyword intent rewriter. You must respond with valid JSON only. Stay focused on the exact keywords provided - do NOT invent new topics or categories.";

  const businessContext = businessDescription?.trim()
    ? `\n\nBusiness Context: ${businessDescription.trim()}\n`
    : "";

  const insightsList =
    webSearchContext?.insights?.length
      ? webSearchContext.insights.slice(0, 8).map((item) => `- ${item}`).join("\n")
      : "";

  const webResearchBlock = webSearchContext && insightsList
    ? `\n\nWeb Research Summary:\n${webSearchContext.summary}\n\nKey Findings:\n${insightsList}\n`
    : "";

  const prompt = `Your task: Rewrite the provided seed keywords into high-intent search queries that people use when looking for Reddit discussions, reviews, and opinions.

🚨 CRITICAL RULES:
1. ONLY expand on the EXACT seed keywords provided below
2. DO NOT introduce new topics, categories, or concepts not present in the seeds
3. Every rewritten keyword MUST be a direct variation of one of the seed keywords
4. If a seed keyword is "claude code", all expansions must be about "claude code" specifically
5. DO NOT add generic AI/tech keywords unless they directly relate to the seed keywords

ALLOWED EXPANSION PATTERNS (apply to each seed keyword):
- Add intent modifiers: "best [keyword]", "[keyword] review", "[keyword] worth it"
- Add comparison: "[keyword] vs [competitor from web research]", "[keyword] alternative"
- Add use cases: "[keyword] for [specific use case from web research]"
- Add problem-solving: "[keyword] issues", "how to use [keyword]", "[keyword] not working"
- Add year: "[keyword] 2025"

TARGET OUTPUT SIZE: 30-50 total keywords (10-15 per seed keyword on average)

${businessContext}${webResearchBlock}

SEED KEYWORDS TO EXPAND: ${keywords.join(", ")}

Return JSON with this exact structure:
{
  "keywords": [
    {"original": "seed keyword 1", "rewritten": "best seed keyword 1"},
    {"original": "seed keyword 1", "rewritten": "seed keyword 1 review 2025"},
    {"original": "seed keyword 2", "rewritten": "seed keyword 2 vs competitor"}
  ]
}

REMEMBER: Every "rewritten" value must contain the words from its "original" value. Stay focused on the seeds provided.`;

  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["keywords"],
    properties: {
      keywords: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["original", "rewritten"],
          properties: {
            original: { type: "string" },
            rewritten: { type: "string" },
          },
        },
      },
    },
  };

  try {
    // Use Claude Sonnet 4.5 with :online for web search, no temperature for deterministic output
    const response = await openRouterJSONSchema(
      system,
      prompt,
      schema,
      "high_intent_keywords",
      "anthropic/claude-4.5-sonnet:online"
    );
    if (!response.ok || !response.content) {
      return {
        success: false,
        items: [],
        error: response.error || "OpenRouter returned an empty response",
      };
    }

    // Strip markdown code fences if present (Claude sometimes adds these despite JSON mode)
    let cleanedContent = response.content.trim();
    if (cleanedContent.startsWith("```")) {
      cleanedContent = cleanedContent.replace(/^```(?:json)?\s*\n/, "").replace(/\n```\s*$/, "");
    }

    const parsed = JSON.parse(cleanedContent);
    const items: { original: string; rewritten: string }[] = Array.isArray(parsed?.keywords)
      ? parsed.keywords.filter((item: any) => item && typeof item.original === "string" && typeof item.rewritten === "string")
      : [];

    if (items.length === 0) {
      return {
        success: false,
        items: [],
        error: "OpenRouter returned no keywords",
      };
    }

    return {
      success: true,
      items,
      cost: response.cost,
    };
  } catch (error) {
    return {
      success: false,
      items: [],
      error: error instanceof Error ? error.message : "Failed to parse OpenRouter response",
    };
  }
}

function dedupeKeywords(keywords: string[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const keyword of keywords) {
    const cleaned = keyword.trim();
    if (!cleaned) continue;
    const lower = cleaned.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(cleaned);
    if (result.length >= limit) break;
  }

  return result;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks.length > 0 ? chunks : [[]];
}

function toBasicAuth(username: string, password: string): string {
  const raw = `${username}:${password}`;
  // Prefer web standard btoa when available (Convex/edge-safe)
  if (typeof (globalThis as any).btoa === 'function') {
    return (globalThis as any).btoa(raw);
  }
  // Fallback to Node Buffer when present
  if (typeof (globalThis as any).Buffer !== 'undefined') {
    return (globalThis as any).Buffer.from(raw).toString('base64');
  }
  // Final fallback: lightweight base64 encoder
  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  bytes.forEach(b => (binary += String.fromCharCode(b)));
  // @ts-ignore
  return btoa(binary);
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
