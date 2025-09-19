import { v } from "convex/values";
import { action } from "./_generated/server";

// Types for API responses
interface KeywordData {
  keyword: string;
  volume: number;
  difficulty?: number;
  selected: boolean;
  source: "ranked" | "expanded" | "manual";
}

interface DomainData {
  domain: string;
  enabled: boolean;
  keywords: KeywordData[];
  loading: boolean;
  error?: string;
}

interface DiscoveryResult {
  success: boolean;
  domains: DomainData[];
  manualKeywords: KeywordData[];
  totalKeywords: number;
  error?: string;
}

// Perform keyword discovery and return data (no storage)
export const discoverKeywords = action({
  args: {
    domains: v.array(v.string()),
    manualKeywords: v.optional(v.array(v.string())),
    testMode: v.optional(v.boolean()),
  },
  handler: async (ctx, args): Promise<DiscoveryResult> => {
    // Get environment variables
    const dataforSeoUsername = process.env.DATAFORSEO_USERNAME;
    const dataforSeoPassword = process.env.DATAFORSEO_PASSWORD;
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;

    if (!args.testMode && (!dataforSeoUsername || !dataforSeoPassword)) {
      return {
        success: false,
        domains: [],
        manualKeywords: [],
        totalKeywords: 0,
        error: "DataForSEO credentials not configured",
      };
    }

    try {
      let resultDomains: DomainData[] = [];
      let resultManualKeywords: KeywordData[] = [];

      // Step 1: Process Domains
      if (args.domains && args.domains.length > 0) {
        if (args.testMode) {
          // Return mock data for test mode
          resultDomains = args.domains.map(domain => ({
            domain,
            enabled: true,
            loading: false,
            keywords: [
              {
                keyword: `best ${domain.split('.')[0]} tool`,
                volume: 2400,
                selected: true,
                source: "ranked" as const,
              },
              {
                keyword: `${domain.split('.')[0]} alternative`,
                volume: 1800,
                selected: true,
                source: "ranked" as const,
              },
              {
                keyword: `${domain.split('.')[0]} review`,
                volume: 3200,
                selected: true,
                source: "ranked" as const,
              },
              {
                keyword: `top ${domain.split('.')[0]} software`,
                volume: 1600,
                selected: false,
                source: "expanded" as const,
              },
              {
                keyword: `${domain.split('.')[0]} vs competitors`,
                volume: 900,
                selected: false,
                source: "expanded" as const,
              },
            ],
          }));
        } else {
          // Real API processing with parallel requests
          const domainResults = await Promise.allSettled(
            args.domains.map(async (domain, index) => {
              // Stagger requests to respect rate limits
              await new Promise(resolve => setTimeout(resolve, index * 500));

              try {
                // Fetch ranked keywords
                const rankedKeywords = await fetchRankedKeywords(domain, dataforSeoUsername!, dataforSeoPassword!);

                // Expand keywords
                const seedKeywords = rankedKeywords.slice(0, 10).map(k => k.keyword);
                const expandedKeywords = await expandKeywords(seedKeywords, dataforSeoUsername!, dataforSeoPassword!);

                return {
                  domain,
                  enabled: true,
                  loading: false,
                  keywords: [...rankedKeywords, ...expandedKeywords],
                };
              } catch (error) {
                return {
                  domain,
                  enabled: true,
                  loading: false,
                  keywords: [],
                  error: error instanceof Error ? error.message : "Unknown error",
                };
              }
            })
          );

          // Collect successful results
          resultDomains = domainResults
            .filter((result): result is PromiseFulfilledResult<DomainData> => result.status === 'fulfilled')
            .map(result => result.value);
        }
      }

      // Step 2: Process Manual Keywords
      if (args.manualKeywords && args.manualKeywords.length > 0) {
        if (args.testMode) {
          // Mock data for manual keywords
          resultManualKeywords = args.manualKeywords.flatMap(keyword => [
            {
              keyword,
              volume: Math.floor(Math.random() * 3000) + 500,
              selected: true,
              source: "manual" as const,
            },
            {
              keyword: `best ${keyword}`,
              volume: Math.floor(Math.random() * 2000) + 300,
              selected: false,
              source: "expanded" as const,
            },
            {
              keyword: `${keyword} tool`,
              volume: Math.floor(Math.random() * 1500) + 200,
              selected: false,
              source: "expanded" as const,
            },
          ]);
        } else {
          // Fetch real search volumes for manual keywords
          const keywordsWithVolume = await fetchSearchVolumes(
            args.manualKeywords,
            dataforSeoUsername!,
            dataforSeoPassword!
          );

          resultManualKeywords = keywordsWithVolume.map(kw => ({
            keyword: kw.keyword,
            volume: kw.volume,
            selected: true,
            source: "manual" as const,
          }));

          // Expand manual keywords
          const expandedManual = await expandKeywords(
            args.manualKeywords.slice(0, 20), // Limit for API
            dataforSeoUsername!,
            dataforSeoPassword!
          );

          resultManualKeywords.push(...expandedManual);
        }
      }

      // Step 3: AI-powered high-intent filtering (if available and not test mode)
      let allKeywords = [
        ...resultDomains.flatMap(d => d.keywords),
        ...resultManualKeywords,
      ];

      if (openRouterApiKey && !args.testMode && allKeywords.length > 20) {
        try {
          const highIntentKeywords = await filterHighIntentKeywords(allKeywords, openRouterApiKey);

          // Update domain keywords with filtered results
          resultDomains = resultDomains.map(domain => ({
            ...domain,
            keywords: highIntentKeywords.filter(k =>
              domain.keywords.some(dk => dk.keyword === k.keyword)
            ),
          }));

          // Update manual keywords with filtered results
          resultManualKeywords = highIntentKeywords.filter(k =>
            resultManualKeywords.some(mk => mk.keyword === k.keyword)
          );
        } catch (error) {
          // If AI filtering fails, continue with original keywords
          console.warn("AI filtering failed:", error);
        }
      }

      const totalKeywords = resultDomains.reduce((acc, d) => acc + d.keywords.length, 0) + resultManualKeywords.length;

      return {
        success: true,
        domains: resultDomains,
        manualKeywords: resultManualKeywords,
        totalKeywords,
      };

    } catch (error) {
      return {
        success: false,
        domains: [],
        manualKeywords: [],
        totalKeywords: 0,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  },
});

// Helper function to fetch ranked keywords from DataForSEO
async function fetchRankedKeywords(
  domain: string,
  username: string,
  password: string
): Promise<KeywordData[]> {
  const response = await fetch("https://api.dataforseo.com/v3/dataforseo_labs/google/ranked_keywords/live", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([{
      target: domain,
      location_code: 2840, // United States
      language_code: "en",
      limit: 50,
    }]),
  });

  if (!response.ok) {
    throw new Error(`DataForSEO API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.tasks?.[0]?.result) {
    return [];
  }

  const keywords: KeywordData[] = data.tasks[0].result.map((item: any) => ({
    keyword: item.keyword_data.keyword,
    volume: item.keyword_data.keyword_info?.search_volume || 0,
    difficulty: item.keyword_data.keyword_info?.competition || undefined,
    selected: true,
    source: "ranked" as const,
  }));

  return keywords;
}

// Helper function to expand keywords using DataForSEO Keywords for Keywords
async function expandKeywords(
  seedKeywords: string[],
  username: string,
  password: string
): Promise<KeywordData[]> {
  // Limit to 20 seeds to respect API limits
  const keywords = seedKeywords.slice(0, 20);

  const response = await fetch("https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([{
      keywords,
      location_code: 2840, // United States
      language_id: 1000, // English
      limit: 30,
    }]),
  });

  if (!response.ok) {
    throw new Error(`DataForSEO API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.tasks?.[0]?.result) {
    return [];
  }

  const expandedKeywords: KeywordData[] = data.tasks[0].result.map((item: any) => ({
    keyword: item.keyword,
    volume: item.search_volume || 0,
    difficulty: item.competition || undefined,
    selected: false, // Expanded keywords start unselected
    source: "expanded" as const,
  }));

  return expandedKeywords;
}

// Helper function to fetch search volumes for manual keywords
async function fetchSearchVolumes(
  keywords: string[],
  username: string,
  password: string
): Promise<Array<{ keyword: string; volume: number }>> {
  const response = await fetch("https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([{
      keywords,
      location_code: 2840, // United States
      language_id: 1000, // English
    }]),
  });

  if (!response.ok) {
    throw new Error(`DataForSEO API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.tasks?.[0]?.result) {
    return keywords.map(keyword => ({ keyword, volume: 0 }));
  }

  return data.tasks[0].result.map((item: any) => ({
    keyword: item.keyword,
    volume: item.search_volume || 0,
  }));
}

// Helper function to filter keywords for high intent using OpenRouter
async function filterHighIntentKeywords(
  keywords: KeywordData[],
  apiKey: string
): Promise<KeywordData[]> {
  // Sort by volume and take top 40 for AI processing
  const topKeywords = keywords
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 40);

  const prompt = `You are a keyword intent analyzer. Given this list of keywords, identify which ones have HIGH commercial/purchase intent and rewrite them to be more conversion-focused.

Keywords: ${topKeywords.map(k => k.keyword).join(', ')}

Return a JSON array of objects with "original" and "rewritten" fields. Only include keywords with high commercial intent. Focus on "best", "top", "vs", "alternative", "review", "pricing" type keywords.

Example format:
[
  {"original": "seo tool", "rewritten": "best seo tool"},
  {"original": "rank tracker", "rewritten": "top rank tracker software"}
]`;

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    // Fallback to original keywords if AI filtering fails
    return topKeywords.slice(0, 20);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  try {
    const rewrittenKeywords = JSON.parse(content);

    // Map back to KeywordData format
    const highIntentKeywords: KeywordData[] = rewrittenKeywords.map((item: any) => {
      const originalKeyword = topKeywords.find(k => k.keyword === item.original);
      return {
        keyword: item.rewritten,
        volume: originalKeyword?.volume || 0,
        difficulty: originalKeyword?.difficulty,
        selected: true,
        source: "expanded" as const,
      };
    });

    return highIntentKeywords;
  } catch (error) {
    // Fallback to original keywords if parsing fails
    return topKeywords.slice(0, 20);
  }
}