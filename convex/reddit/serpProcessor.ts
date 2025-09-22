/**
 * Reddit SERP Processing Module
 * Handles Google SERP API calls and Reddit URL filtering
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";

// SERP API configuration
const SERP_CONFIG = {
  maxTasksPerRequest: 100, // DataForSEO allows up to 100 tasks per request
  maxConcurrentRequests: 250, // Increased batch size for testing
  location_code: 2840, // United States
  language_code: "en",
  device: "desktop",
  os: "windows",
  depth: 20, // Get top 20 results
  retryDelay: 5000, // 5 seconds retry delay for rate limits
  maxRetries: 3,
};

export interface SerpRedditResult {
  keyword: string;
  redditUrls: Array<{
    url: string;
    title: string;
    serpPosition: number;
    serpSnippet: string;
    threadId: string;
  }>;
  cost: number;
  error?: string;
}

/**
 * Process all keywords in parallel using individual SERP API calls
 */
export const processSerpForRedditUrls = internalAction({
  args: {
    keywords: v.array(v.string()),
    testMode: v.optional(v.boolean()),
    projectId: v.optional(v.id("redditAutomationProjects")),
  },
  handler: async (ctx, { keywords, testMode = false, projectId }): Promise<SerpRedditResult[]> => {
    if (testMode) {
      return keywords.map(keyword => generateTestSerpResult(keyword));
    }

    console.log(`Processing ${keywords.length} keywords in parallel with individual API calls`);

    // Process all keywords in parallel with concurrency control
    const results: SerpRedditResult[] = [];

    // Process keywords in chunks to respect rate limits (25 concurrent requests)
    for (let i = 0; i < keywords.length; i += SERP_CONFIG.maxConcurrentRequests) {
      const batch = keywords.slice(i, i + SERP_CONFIG.maxConcurrentRequests);
      const batchNum = Math.floor(i / SERP_CONFIG.maxConcurrentRequests) + 1;
      const totalBatches = Math.ceil(keywords.length / SERP_CONFIG.maxConcurrentRequests);

      console.log(`Processing batch ${batchNum}/${totalBatches} with ${batch.length} keywords`);

      // Update progress if projectId provided
      if (projectId) {
        const progressPercent = Math.floor(20 + ((batchNum - 1) / totalBatches) * 30); // 20-50% range
        const keywordsProcessedSoFar = (batchNum - 1) * SERP_CONFIG.maxConcurrentRequests;

        await ctx.runMutation(internal.reddit.redditDiscoveryOrchestrator.updateProjectProgress, {
          projectId,
          progress: progressPercent,
          progressMessage: `Processing SERP batch ${batchNum}/${totalBatches} (${batch.length} keywords)...`,
        });

        // Log simple progress for UI
        await ctx.runMutation(internal.reddit.redditDiscoveryOrchestrator.logProgressStep, {
          projectId,
          step: "serp_batch_progress",
          message: `Processing keywords batch ${batchNum}/${totalBatches}`,
          data: JSON.stringify({
            keywordsProcessed: keywordsProcessedSoFar,
            totalKeywords: keywords.length,
            currentBatch: batchNum,
            totalBatches
          })
        });
      }

      // Process batch in parallel
      const batchPromises = batch.map(keyword =>
        processSingleKeywordSerpWithRetry(keyword)
      );

      const batchResults = await Promise.allSettled(batchPromises);

      // Process batch results
      batchResults.forEach((result, index) => {
        const keyword = batch[index];
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({
            keyword,
            redditUrls: [],
            cost: 0,
            error: result.reason?.message || 'SERP request failed'
          });
        }
      });

      // Add small delay between batches if more to process
      if (i + SERP_CONFIG.maxConcurrentRequests < keywords.length) {
        console.log(`Waiting 1 second before next batch...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    const totalThreads = results.reduce((sum, result) => sum + (result.redditUrls?.length || 0), 0);
    console.log(`Completed processing ${keywords.length} keywords, found ${totalThreads} Reddit threads`);

    return results;
  },
});

/**
 * Process multiple keywords in a single bulk SERP API request
 */
async function processBulkSerpRequest(keywords: string[]): Promise<SerpRedditResult[]> {
  console.log(`Making bulk SERP request for ${keywords.length} keywords`);

  try {
    const serpData = await callBulkGoogleSerpAPI(keywords);

    // Process each task result
    const results: SerpRedditResult[] = [];
    const tasks = serpData.data?.tasks || [];

    tasks.forEach((task: any, index: number) => {
      const keyword = keywords[index];

      if (task.status_code === 20000 && task.result?.[0]) {
        // Extract Reddit URLs directly from the task result
        const redditUrls = extractRedditUrlsFromSingleTask(task, keyword);
        results.push({
          keyword,
          redditUrls,
          cost: task.cost || 0,
        });
      } else {
        results.push({
          keyword,
          redditUrls: [],
          cost: 0,
          error: task.status_message || 'SERP task failed'
        });
      }
    });

    return results;
  } catch (error) {
    console.error(`Bulk SERP request failed:`, error);

    // Return error results for all keywords
    return keywords.map(keyword => ({
      keyword,
      redditUrls: [],
      cost: 0,
      error: error instanceof Error ? error.message : 'Bulk SERP API error'
    }));
  }
}

/**
 * Process a single keyword with retry logic for rate limits
 */
async function processSingleKeywordSerpWithRetry(keyword: string, retryCount = 0): Promise<SerpRedditResult> {
  try {
    const serpData = await callGoogleSerpAPIWithRetry(keyword, retryCount);
    const redditUrls = extractRedditUrlsFromSerp(serpData, keyword);

    console.log(`Found ${redditUrls.length} Reddit URLs for keyword "${keyword}"`);

    return {
      keyword,
      redditUrls,
      cost: serpData.cost || 0,
    };
  } catch (error) {
    console.error(`Failed to process keyword "${keyword}":`, error);
    return {
      keyword,
      redditUrls: [],
      cost: 0,
      error: error instanceof Error ? error.message : 'Unknown SERP error'
    };
  }
}

/**
 * Process a single keyword through SERP API (legacy, kept for compatibility)
 */
async function processSingleKeywordSerp(keyword: string, testMode: boolean): Promise<SerpRedditResult> {
  if (testMode) {
    return generateTestSerpResult(keyword);
  }

  try {
    const serpData = await callGoogleSerpAPI(keyword);
    const redditUrls = extractRedditUrlsFromSerp(serpData, keyword);

    return {
      keyword,
      redditUrls,
      cost: serpData.cost || 0,
    };
  } catch (error) {
    return {
      keyword,
      redditUrls: [],
      cost: 0,
      error: error instanceof Error ? error.message : 'Unknown SERP error'
    };
  }
}

/**
 * Call Google SERP API with multiple keywords in a single request
 */
async function callBulkGoogleSerpAPI(keywords: string[], retryCount = 0): Promise<any> {
  const credentials = btoa(
    `${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`
  );

  // Build tasks array with all keywords
  const tasks = keywords.map(keyword => ({
    keyword,
    location_code: SERP_CONFIG.location_code,
    language_code: SERP_CONFIG.language_code,
    device: SERP_CONFIG.device,
    os: SERP_CONFIG.os,
    depth: SERP_CONFIG.depth,
  }));

  console.log(`Making bulk SERP API call with ${tasks.length} tasks`);

  const response = await fetch('https://api.dataforseo.com/v3/serp/google/organic/live/advanced', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(tasks),
  });

  // Handle rate limiting
  if (response.status === 429 && retryCount < SERP_CONFIG.maxRetries) {
    console.log(`Rate limited, retrying in ${SERP_CONFIG.retryDelay}ms (attempt ${retryCount + 1})`);
    await new Promise(resolve => setTimeout(resolve, SERP_CONFIG.retryDelay));
    return callBulkGoogleSerpAPI(keywords, retryCount + 1);
  }

  if (!response.ok) {
    throw new Error(`Bulk SERP API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.tasks || data.tasks.length === 0) {
    throw new Error("Bulk SERP API returned no tasks");
  }

  console.log(`Bulk SERP API returned ${data.tasks.length} task results`);

  return {
    data: data,
    totalCost: data.tasks.reduce((sum: number, task: any) => sum + (task.cost || 0), 0)
  };
}

/**
 * Call Google SERP API with retry logic for rate limits
 */
async function callGoogleSerpAPIWithRetry(keyword: string, retryCount = 0): Promise<any> {
  const credentials = btoa(
    `${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`
  );

  const response = await fetch('https://api.dataforseo.com/v3/serp/google/organic/live/advanced', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([{
      keyword: keyword,
      location_code: SERP_CONFIG.location_code,
      language_code: SERP_CONFIG.language_code,
      device: SERP_CONFIG.device,
      os: SERP_CONFIG.os,
      depth: SERP_CONFIG.depth,
    }]),
  });

  // Handle rate limiting
  if (response.status === 429 && retryCount < SERP_CONFIG.maxRetries) {
    console.log(`Rate limited for keyword "${keyword}", retrying in ${SERP_CONFIG.retryDelay}ms (attempt ${retryCount + 1})`);
    await new Promise(resolve => setTimeout(resolve, SERP_CONFIG.retryDelay));
    return callGoogleSerpAPIWithRetry(keyword, retryCount + 1);
  }

  if (!response.ok) {
    throw new Error(`SERP API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.tasks?.[0]) {
    throw new Error("SERP API returned no tasks");
  }

  const task = data.tasks[0];

  if (task.status_code !== 20000) {
    throw new Error(`SERP API task failed: ${task.status_message || 'Unknown error'}`);
  }

  return {
    data: data,
    cost: task.cost || 0
  };
}

/**
 * Call Google SERP API (single keyword, legacy)
 */
async function callGoogleSerpAPI(keyword: string) {
  const credentials = btoa(
    `${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`
  );

  const response = await fetch('https://api.dataforseo.com/v3/serp/google/organic/live/advanced', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([{
      keyword: keyword,
      location_code: SERP_CONFIG.location_code,
      language_code: SERP_CONFIG.language_code,
      device: SERP_CONFIG.device,
      os: SERP_CONFIG.os,
      depth: SERP_CONFIG.depth,
    }]),
  });

  if (!response.ok) {
    throw new Error(`SERP API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.tasks?.[0]) {
    throw new Error("SERP API returned no tasks");
  }

  const task = data.tasks[0];

  if (task.status_code !== 20000) {
    throw new Error(`SERP API task failed: ${task.status_message || 'Unknown error'}`);
  }

  return {
    data: data,
    cost: task.cost || 0
  };
}

/**
 * Extract Reddit URLs from a single task result (for bulk processing)
 */
function extractRedditUrlsFromSingleTask(task: any, keyword: string) {
  const items = task?.result?.[0]?.items || [];
  const redditResults: Array<{
    url: string;
    title: string;
    serpPosition: number;
    serpSnippet: string;
    threadId: string;
  }> = [];

  // Track seen thread IDs to avoid duplicates
  const seenThreadIds = new Set<string>();

  items.forEach((item: any) => {
    // Check if this is a Reddit URL
    if (item.domain === "www.reddit.com" || item.url?.includes("reddit.com")) {
      const threadId = extractRedditThreadId(item.url);
      if (threadId && !seenThreadIds.has(threadId)) {
        seenThreadIds.add(threadId);
        redditResults.push({
          url: item.url,
          title: item.title || '',
          serpPosition: item.rank_absolute || 0,
          serpSnippet: item.description || '',
          threadId: threadId,
        });
      }
    }

    // Also check discussions_and_forums section
    if (item.type === "discussions_and_forums" && item.items) {
      item.items.forEach((forumItem: any) => {
        if (forumItem.domain === "www.reddit.com" || forumItem.url?.includes("reddit.com")) {
          const threadId = extractRedditThreadId(forumItem.url);
          if (threadId && !seenThreadIds.has(threadId)) {
            seenThreadIds.add(threadId);
            redditResults.push({
              url: forumItem.url,
              title: forumItem.title || '',
              serpPosition: item.rank_absolute || 999,
              serpSnippet: forumItem.description || '',
              threadId: threadId,
            });
          }
        }
      });
    }
  });

  console.log(`Extracted ${redditResults.length} Reddit URLs for keyword "${keyword}"`);
  return redditResults;
}

/**
 * Extract Reddit URLs from SERP results (legacy function for single requests)
 */
function extractRedditUrlsFromSerp(serpResponse: any, keyword: string) {
  const items = serpResponse?.data?.tasks?.[0]?.result?.[0]?.items || [];
  const redditResults: Array<{
    url: string;
    title: string;
    serpPosition: number;
    serpSnippet: string;
    threadId: string;
  }> = [];

  // Track seen thread IDs to avoid duplicates
  const seenThreadIds = new Set<string>();

  items.forEach((item: any) => {
    // Check if this is a Reddit URL
    if (item.domain === "www.reddit.com" || item.url?.includes("reddit.com")) {
      const threadId = extractRedditThreadId(item.url);
      if (threadId && !seenThreadIds.has(threadId)) {
        seenThreadIds.add(threadId);
        redditResults.push({
          url: item.url,
          title: item.title || '',
          serpPosition: item.rank_absolute || 0,
          serpSnippet: item.description || '',
          threadId: threadId,
        });
      }
    }

    // Also check discussions_and_forums section
    if (item.type === "discussions_and_forums" && item.items) {
      item.items.forEach((forumItem: any) => {
        if (forumItem.domain === "www.reddit.com" || forumItem.url?.includes("reddit.com")) {
          const threadId = extractRedditThreadId(forumItem.url);
          if (threadId && !seenThreadIds.has(threadId)) {
            seenThreadIds.add(threadId);
            redditResults.push({
              url: forumItem.url,
              title: forumItem.title || '',
              serpPosition: item.rank_absolute || 999,
              serpSnippet: forumItem.description || '',
              threadId: threadId,
            });
          }
        }
      });
    }
  });

  return redditResults;
}

/**
 * Extract Reddit thread ID from URL
 */
function extractRedditThreadId(url: string): string | null {
  if (!url) return null;

  // Match patterns like: /comments/1e3psy4/what_is_the_best_tool/
  const match = url.match(/\/comments\/([a-zA-Z0-9]+)\//);
  return match ? match[1] : null;
}

/**
 * Generate test SERP result for testing
 */
function generateTestSerpResult(keyword: string): SerpRedditResult {
  // Generate 1-3 realistic Reddit URLs per keyword
  const numResults = Math.floor(Math.random() * 3) + 1;
  const testSubreddits = ['seo', 'marketing', 'entrepreneur', 'webdev', 'digital_marketing', 'smallbusiness', 'startups'];
  const redditUrls = [];

  for (let i = 0; i < numResults; i++) {
    const subreddit = testSubreddits[Math.floor(Math.random() * testSubreddits.length)];
    const threadId = `test_${Math.random().toString(36).substring(7)}`;
    const position = Math.floor(Math.random() * 15) + 1; // Position 1-15

    // Generate realistic thread titles for rank tracking context
    const titleVariations = [
      `Best ${keyword} for agencies - recommendations needed`,
      `Is ${keyword} accurate enough for client reporting?`,
      `${keyword} vs competitors - which should I choose?`,
      `My honest review of ${keyword} after 8 months`,
      `${keyword} pricing comparison - worth the cost?`,
      `Looking for reliable ${keyword} alternatives`,
      `How to choose the right ${keyword} for my business?`,
      `${keyword} features breakdown - pros and cons`,
      `Anyone using ${keyword}? What's your experience?`,
      `${keyword} for small agencies - worth it?`,
    ];

    const title = titleVariations[Math.floor(Math.random() * titleVariations.length)];

    // Generate realistic snippets for rank tracking context
    const snippetVariations = [
      `I've been testing ${keyword} for my agency and here's my honest take. The accuracy is impressive but the learning curve is steep. Worth it for client reporting though...`,
      `Looking for reliable ${keyword} recommendations. Need something that can handle 500+ keywords across multiple clients. Budget is around $200/month...`,
      `After comparing 5 different rank tracking tools, ${keyword} stood out for its API and white-label features. Here's my detailed breakdown...`,
      `Considering ${keyword} for our growing agency. Can anyone share their experience with bulk keyword tracking and competitor analysis features?`,
      `Been using ${keyword} for 6 months now. The data accuracy is solid but customer support could be better. Here's what I've learned...`,
      `Need help choosing between ${keyword} and other options. Main requirements: local rank tracking, automated reporting, and reasonable pricing...`,
    ];

    const snippet = snippetVariations[Math.floor(Math.random() * snippetVariations.length)];

    redditUrls.push({
      url: `/r/${subreddit}/comments/${threadId}/${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}/`,
      title: title,
      serpPosition: position,
      serpSnippet: snippet,
      threadId: threadId,
    });
  }

  return {
    keyword,
    redditUrls,
    cost: 0,
  };
}