/**
 * Traffic Estimation Module
 * Estimates traffic for Reddit URLs using DataForSEO Bulk Traffic Estimation API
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

    // Calculate traffic based on keyword search volume and SERP position
    // Filter out keywords with 0 search volume before calculation
    const filteredUrlsWithData = redditUrlsWithData.filter(item => item.searchVolume > 0);

    console.log(`Filtered ${redditUrlsWithData.length} URLs down to ${filteredUrlsWithData.length} URLs with search volume > 0`);

    const results: TrafficEstimationResult[] = filteredUrlsWithData.map(item => {
      const estimatedTraffic = calculateTrafficFromSerpPosition(
        item.searchVolume,
        item.serpPosition
      );

      console.log(`Traffic for ${item.url} (keyword: "${item.keyword}", volume: ${item.searchVolume}, position: ${item.serpPosition}): ${estimatedTraffic}`);

      return {
        url: item.url,
        organicTraffic: estimatedTraffic,
        paidTraffic: 0, // Reddit threads don't get paid traffic
        featuredSnippetTraffic: 0, // Reddit threads rarely appear as featured snippets
        localPackTraffic: 0, // Reddit threads don't appear in local pack
        totalTraffic: estimatedTraffic,
      };
    });

    // Add zero traffic entries for URLs that were filtered out
    const zeroTrafficResults: TrafficEstimationResult[] = redditUrlsWithData
      .filter(item => item.searchVolume <= 0)
      .map(item => ({
        url: item.url,
        organicTraffic: 0,
        paidTraffic: 0,
        featuredSnippetTraffic: 0,
        localPackTraffic: 0,
        totalTraffic: 0,
      }));

    const allResults = [...results, ...zeroTrafficResults];

    const totalEstimatedTraffic = allResults.reduce((sum, result) => sum + result.totalTraffic, 0);
    console.log(`Calculated total estimated traffic: ${totalEstimatedTraffic.toLocaleString()} for ${allResults.length} Reddit threads (${filteredUrlsWithData.length} with traffic)`);

    return allResults;
  },
});

/**
 * Calculate estimated traffic based on keyword search volume and SERP position
 * Uses industry-standard CTR decay model with realistic click-through rates
 */
function calculateTrafficFromSerpPosition(searchVolume: number, serpPosition: number): number {
  if (searchVolume <= 0 || serpPosition <= 0) return 0;

  // Industry-standard organic CTR rates by position (based on multiple studies)
  const ctrByPosition: Record<number, number> = {
    1: 0.316,   // ~31.6% CTR for position 1
    2: 0.158,   // ~15.8% CTR for position 2
    3: 0.110,   // ~11.0% CTR for position 3
    4: 0.077,   // ~7.7% CTR for position 4
    5: 0.055,   // ~5.5% CTR for position 5
    6: 0.041,   // ~4.1% CTR for position 6
    7: 0.032,   // ~3.2% CTR for position 7
    8: 0.025,   // ~2.5% CTR for position 8
    9: 0.021,   // ~2.1% CTR for position 9
    10: 0.018,  // ~1.8% CTR for position 10
  };

  // For positions beyond 10, use exponential decay
  let ctr: number;
  if (serpPosition <= 10) {
    ctr = ctrByPosition[serpPosition] || 0.01;
  } else {
    // Exponential decay for positions > 10
    ctr = 0.018 * Math.pow(0.8, serpPosition - 10);
  }

  // Calculate monthly traffic estimate
  const monthlyTraffic = Math.round(searchVolume * ctr);

  return Math.max(0, monthlyTraffic);
}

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