/**
 * Traffic Estimation Module
 * Uses DataForSEO Labs Google Bulk Traffic Estimation (page URL level).
 * If unavailable, returns zero traffic for provided URLs (no CTR fallback).
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";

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
  },
  handler: async (ctx, { redditUrlsWithData, testMode = false }): Promise<TrafficEstimationResult[]> => {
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
        const dfsResults = await fetchDfsBulkTraffic(urls, 2840, 'en', username, password);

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
          return normalized;
        } else {
          console.log('DFS bulk traffic returned 0 items; returning zeros.');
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
  location_code: number,
  language_code: string,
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
        location_code,
        language_code,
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
  return Buffer.from(`${username}:${password}`).toString('base64');
}
