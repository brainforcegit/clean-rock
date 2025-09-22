/**
 * Traffic Estimation Module
 * Uses DataForSEO Labs Google Bulk Traffic Estimation (page URL level).
 * If unavailable, returns zero traffic for provided URLs (no CTR fallback).
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";

interface TrafficEstimationResult {
  url: string;
  organicTraffic: number;
  paidTraffic: number;
  featuredSnippetTraffic: number;
  localPackTraffic: number;
  totalTraffic: number;
}

interface RedditUrlWithKeywordData {
  url: string;
  keyword: string;
  searchVolume: number;
  serpPosition: number;
}

/**
 * Estimate traffic for Reddit URLs using keyword search volume and SERP position decay
 */
export const estimateRedditTraffic = internalAction({
  args: {
    redditUrlsWithData: v.array(v.object({
      url: v.string(),
      keyword: v.string(),
      searchVolume: v.number(),
      serpPosition: v.number(),
    })),
    testMode: v.optional(v.boolean()),
    projectId: v.optional(v.id("redditAutomationProjects")),
  },
  handler: async (ctx, { redditUrlsWithData, testMode = false, projectId }): Promise<TrafficEstimationResult[]> => {
    console.log(`Traffic estimation called with ${redditUrlsWithData.length} URLs, testMode: ${testMode}`);

    if (testMode) {
      console.log('Using test mode for traffic estimation');
      return generateTestTrafficData(redditUrlsWithData.map(item => item.url));
    }

    if (redditUrlsWithData.length === 0) {
      console.log('No Reddit URLs provided for traffic estimation');
      return [];
    }

    // Prefer DataForSEO Labs page-level bulk traffic estimation when creds exist
    const username = process.env.DATAFORSEO_USERNAME;
    const password = process.env.DATAFORSEO_PASSWORD;

    if (username && password) {
      try {
        const urls = redditUrlsWithData.map(i => i.url);
        // Log request
        if (projectId) {
          await ctx.runMutation(internal.redditAutomations.createRedditLog, {
            projectId,
            step: "traffic_batch_api_request",
            level: "info",
            message: `Requesting DFS bulk traffic for ${urls.length} URLs`,
            data: JSON.stringify({ sample: urls.slice(0, 10) }),
          });
        }
        const dfsResults = await fetchDfsBulkTraffic(urls, username, password);

        if (dfsResults.length > 0) {
          const byUrl = new Map(dfsResults.map(r => [r.url, r] as const));
          const normalized: TrafficEstimationResult[] = redditUrlsWithData.map(item =>
            byUrl.get(item.url) ?? {
              url: item.url,
              organicTraffic: 0,
              paidTraffic: 0,
              featuredSnippetTraffic: 0,
              localPackTraffic: 0,
              totalTraffic: 0,
            }
          );
          const total = normalized.reduce((s, r) => s + r.totalTraffic, 0);
          console.log(`DFS bulk traffic success: ${dfsResults.length} items, total=${total.toLocaleString()}`);
          if (projectId) {
            await ctx.runMutation(internal.redditAutomations.createRedditLog, {
              projectId,
              step: "traffic_batch_api_success",
              level: "info",
              message: `DFS bulk traffic success: ${dfsResults.length} items`,
              data: JSON.stringify({ total, sample: normalized.slice(0, 5) }),
            });
          }
          return normalized;
        } else {
          console.log('DFS bulk traffic returned 0 items; returning zeros.');
          if (projectId) {
            await ctx.runMutation(internal.redditAutomations.createRedditLog, {
              projectId,
              step: "traffic_batch_api_empty",
              level: "warn",
              message: `DFS returned 0 items`,
            });
          }
          return redditUrlsWithData.map(item => ({
            url: item.url,
            organicTraffic: 0,
            paidTraffic: 0,
            featuredSnippetTraffic: 0,
            localPackTraffic: 0,
            totalTraffic: 0,
          }));
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.log(`DFS bulk traffic failed: ${msg}. Returning zeros.`);
        if (projectId) {
          await ctx.runMutation(internal.redditAutomations.createRedditLog, {
            projectId,
            step: "traffic_batch_api_error",
            level: "error",
            message: `DFS error: ${msg}`,
          });
        }
        return redditUrlsWithData.map(item => ({
          url: item.url,
          organicTraffic: 0,
          paidTraffic: 0,
          featuredSnippetTraffic: 0,
          localPackTraffic: 0,
          totalTraffic: 0,
        }));
      }
    } else {
      console.log('DATAFORSEO credentials missing; returning zeros.');
      if (projectId) {
        await ctx.runMutation(internal.redditAutomations.createRedditLog, {
          projectId,
          step: "traffic_batch_missing_creds",
          level: "error",
          message: `Missing DATAFORSEO credentials`,
        });
      }
      return redditUrlsWithData.map(item => ({
        url: item.url,
        organicTraffic: 0,
        paidTraffic: 0,
        featuredSnippetTraffic: 0,
        localPackTraffic: 0,
        totalTraffic: 0,
      }));
    }
    // Should never reach here
    return [];
  },
});

// CTR fallback removed by request — estimator now relies solely on DFS.

/**
 * Generate test traffic data for development
 */
function generateTestTrafficData(urls: string[]): TrafficEstimationResult[] {
  return urls.map(url => {
    const baseTraffic = Math.floor(Math.random() * 50000) + 10000;
    const organicTraffic = Math.floor(baseTraffic * 0.7);
    const paidTraffic = Math.floor(baseTraffic * 0.1);
    const featuredSnippetTraffic = Math.floor(baseTraffic * 0.15);
    const localPackTraffic = Math.floor(baseTraffic * 0.05);

    return {
      url,
      organicTraffic,
      paidTraffic,
      featuredSnippetTraffic,
      localPackTraffic,
      totalTraffic: organicTraffic + paidTraffic + featuredSnippetTraffic + localPackTraffic,
    };
  });
}

/**
 * DataForSEO Labs Google Bulk Traffic Estimation — page-level URL traffic
 */
async function fetchDfsBulkTraffic(
  urls: string[],
  username: string,
  password: string
): Promise<TrafficEstimationResult[]> {
  const chunkSize = 500;
  const chunks: string[][] = [];
  for (let i = 0; i < urls.length; i += chunkSize) chunks.push(urls.slice(i, i + chunkSize));

  const all: TrafficEstimationResult[] = [];

  for (let c = 0; c < chunks.length; c++) {
    const chunk = chunks[c];
    if (chunk.length === 0) continue;

    const body = [
      {
        targets: chunk,
      },
    ];

    const resp = await fetch(
      'https://api.dataforseo.com/v3/dataforseo_labs/google/bulk_traffic_estimation/live',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${toBasicAuth(username, password)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`DFS bulk_traffic_estimation HTTP ${resp.status} ${resp.statusText} ${txt}`);
    }

    const data = await resp.json();
    const tasks: any[] = data?.tasks || [];
    for (const t of tasks) {
      const results: any[] = t?.result || [];
      for (const r of results) {
        const items: any[] = r?.items || [];
        for (const item of items) {
          const target: string = item?.target || '';
          const metrics: any = item?.metrics || {};
          const organic = Math.round((metrics?.organic?.etv ?? 0) as number);
          const paid = Math.round((metrics?.paid?.etv ?? 0) as number);
          const featured = Math.round((metrics?.featured_snippet?.etv ?? 0) as number);
          const local = Math.round((metrics?.local_pack?.etv ?? 0) as number);
          all.push({
            url: target,
            organicTraffic: organic,
            paidTraffic: paid,
            featuredSnippetTraffic: featured,
            localPackTraffic: local,
            totalTraffic: organic + paid + featured + local,
          });
        }
      }
    }
  }

  return all;
}

function toBasicAuth(username: string, password: string) {
  const pair = `${username}:${password}`;
  try {
    // Convex actions often expose btoa
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    if (typeof btoa === 'function') {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      return btoa(pair);
    }
  } catch (_) {
    // ignore and try Buffer
  }
  // Node fallback
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  if (typeof Buffer !== 'undefined') {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    return Buffer.from(pair).toString('base64');
  }
  // Minimal base64 polyfill (ASCII only)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let str = pair;
  let output = '';
  for (let block = 0, charCode, i = 0, map = chars; str.charAt(i | 0) || ((map = '='), i % 1); output += map.charAt(63 & (block >>> (8 - (i % 1) * 8)))) {
    charCode = str.charCodeAt((i += 3 / 4));
    if (charCode > 0xff) throw new Error('Base64 polyfill received non-ASCII input');
    block = (block << 8) | charCode;
  }
  return output;
}
