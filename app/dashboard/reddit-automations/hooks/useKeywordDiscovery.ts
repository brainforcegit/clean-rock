"use client";

import { useState } from "react";
import type { KeywordData, DomainData } from "../store/discoveryStore";

interface DiscoveryResult {
  success: boolean;
  domains: DomainData[];
  manualKeywords: KeywordData[];
  totalKeywords: number;
  error?: string;
}

interface UseKeywordDiscoveryArgs {
  domains: string[];
  manualKeywords?: string[];
  businessDescription?: string;
  testMode?: boolean;
  progress?: {
    onStep?: (stepId: string, message: string) => void;
    setStatus?: (
      stepId: string,
      status: "pending" | "loading" | "completed" | "error",
    ) => void;
  };
}

export const useKeywordDiscovery = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const discoverKeywords = async (
    args: UseKeywordDiscoveryArgs,
  ): Promise<DiscoveryResult & { highIntent: KeywordData[] }> => {
    setIsLoading(true);
    setError(null);

    console.log("🚀 Starting keyword discovery:", {
      domains: args.domains?.length || 0,
      manualKeywords: args.manualKeywords?.length || 0,
      testMode: args.testMode,
    });

    try {
      let resultDomains: DomainData[] = [];
      let resultManualKeywords: KeywordData[] = [];

      const onStep = (stepId: string, message: string) =>
        args.progress?.onStep?.(stepId, message);
      const setStatus = (
        stepId: string,
        status: "pending" | "loading" | "completed" | "error",
      ) => args.progress?.setStatus?.(stepId, status);

      const normalizedDomains = args.domains
        .map((d) => d.trim())
        .filter(Boolean);
      const hasDomains = normalizedDomains.length > 0;

      if (hasDomains) {
        resultDomains = normalizedDomains.map((domain) => ({
          domain,
          enabled: true,
          loading: false,
          keywords: [],
        }));
      }

      // Parallel keyword fetching for domain-based discovery
      let expandedResult1: KeywordData[] = [];
      let expandedResult2: KeywordData[] = [];

      if (hasDomains) {
        const targetDomain = normalizedDomains[0];

        setStatus("fetch_ranked", "loading");
        setStatus("fetch_site", "loading");
        onStep("fetch_ranked", `Fetching ranked keywords for ${targetDomain}`);
        onStep("fetch_site", `Generating site suggestions for ${targetDomain}`);

        if (args.testMode) {
          // Add staggered timing for realistic experience
          await new Promise(resolve => setTimeout(resolve, 1500));

          // Test mode - generate trackings.ai relevant mock data
          const trackingsAiRankedKeywords = [
            { keyword: "rank tracking software", volume: 1200, selected: true, source: "ranked" as const },
            { keyword: "seo rank tracker", volume: 980, selected: true, source: "ranked" as const },
            { keyword: "keyword position tracking", volume: 850, selected: true, source: "ranked" as const },
            { keyword: "google rank checker", volume: 720, selected: true, source: "ranked" as const },
            { keyword: "serp tracking tool", volume: 650, selected: true, source: "ranked" as const },
            { keyword: "seo monitoring software", volume: 580, selected: true, source: "ranked" as const },
            { keyword: "website ranking tracker", volume: 520, selected: true, source: "ranked" as const },
            { keyword: "search engine ranking tool", volume: 480, selected: true, source: "ranked" as const },
            { keyword: "keyword rank monitoring", volume: 420, selected: true, source: "ranked" as const },
            { keyword: "seo position tracker", volume: 380, selected: true, source: "ranked" as const }
          ];

          const trackingsAiSiteKeywords = [
            { keyword: "automated rank tracking", volume: 450, selected: true, source: "expanded" as const },
            { keyword: "bulk keyword tracking", volume: 390, selected: true, source: "expanded" as const },
            { keyword: "competitor rank analysis", volume: 360, selected: true, source: "expanded" as const },
            { keyword: "local seo rank tracking", volume: 340, selected: true, source: "expanded" as const },
            { keyword: "white label rank tracker", volume: 320, selected: true, source: "expanded" as const },
            { keyword: "enterprise seo tracking", volume: 280, selected: true, source: "expanded" as const },
            { keyword: "api rank tracking", volume: 260, selected: true, source: "expanded" as const },
            { keyword: "mobile rank checker", volume: 240, selected: true, source: "expanded" as const }
          ];

          expandedResult1 = [
            { keyword: "best rank tracking software", volume: 680, selected: true, source: "expanded" as const },
            { keyword: "rank tracking tool comparison", volume: 590, selected: true, source: "expanded" as const },
            { keyword: "affordable seo tracker", volume: 480, selected: true, source: "expanded" as const },
            { keyword: "rank tracking for agencies", volume: 420, selected: true, source: "expanded" as const },
            { keyword: "accurate keyword tracker", volume: 380, selected: true, source: "expanded" as const },
            { keyword: "real time rank monitoring", volume: 350, selected: true, source: "expanded" as const },
            { keyword: "seo tracking dashboard", volume: 320, selected: true, source: "expanded" as const },
            { keyword: "keyword position checker", volume: 290, selected: true, source: "expanded" as const }
          ];

          expandedResult2 = [
            { keyword: "rank tracker reviews", volume: 520, selected: true, source: "expanded" as const },
            { keyword: "seo monitoring pricing", volume: 480, selected: true, source: "expanded" as const },
            { keyword: "rank tracking alternatives", volume: 450, selected: true, source: "expanded" as const },
            { keyword: "keyword tracker features", volume: 380, selected: true, source: "expanded" as const },
            { keyword: "seo rank tool benefits", volume: 340, selected: true, source: "expanded" as const },
            { keyword: "position tracking accuracy", volume: 310, selected: true, source: "expanded" as const }
          ];
        } else {
          // Parallel execution of both keyword paths
          const [rankedKeywords, siteKeywords] = await Promise.all([
            fetchRankedKeywords(targetDomain, 50),
            fetchKeywordsForSite(targetDomain, 50),
          ]);

          console.log(`🏆 Ranked keywords fetched: ${rankedKeywords.length}`);
          console.log(
            `🏆 Ranked keywords:`,
            rankedKeywords.map((k) => `${k.keyword} (${k.volume})`),
          );

          console.log(`🌐 Site keywords fetched: ${siteKeywords.length}`);
          console.log(
            `🌐 Site keywords:`,
            siteKeywords.map((k) => `${k.keyword} (${k.volume})`),
          );

          // Now expand both sets in parallel
          setStatus("expand_keywords", "loading");
          onStep(
            "expand_keywords",
            `Expanding ranked and site keywords in parallel`,
          );

          const [result1, result2] = await Promise.all([
            fetchKeywordsForKeywords(
              rankedKeywords.map((k) => k.keyword),
              50,
            ),
            fetchKeywordsForKeywords(
              siteKeywords.map((k) => k.keyword),
              20,
            ),
          ]);

          expandedResult1 = result1;
          expandedResult2 = result2;
        }

        setStatus("fetch_ranked", "completed");
        setStatus("fetch_site", "completed");
        setStatus("expand_keywords", "completed");

        console.log(
          `🚨 Result 1 (Ranked → KFK): ${expandedResult1.length} keywords`,
        );
        console.log(
          `🚨 Result 2 (Site → KFK): ${expandedResult2.length} keywords`,
        );
      }

      // Handle manual keywords (keywords-only input)
      if (!hasDomains && (args.manualKeywords || []).length > 0) {
        const seedKeywords = (args.manualKeywords || [])
          .map((k) => k.trim())
          .filter(Boolean)
          .slice(0, 20);

        setStatus("expand_keywords", "loading");
        onStep(
          "expand_keywords",
          `Expanding ${seedKeywords.length} manual keywords`,
        );

        if (args.testMode) {
          // Add staggered timing for realistic experience
          await new Promise(resolve => setTimeout(resolve, 1000));

          // Generate trackings.ai relevant expanded keywords for manual input
          const trackingsAiExpandedKeywords = [
            { keyword: "rank tracking software comparison", volume: 620, selected: true, source: "manual" as const },
            { keyword: "best seo tracking tools", volume: 580, selected: true, source: "manual" as const },
            { keyword: "keyword position monitoring platform", volume: 450, selected: true, source: "manual" as const },
            { keyword: "automated rank checker reviews", volume: 390, selected: true, source: "manual" as const },
            { keyword: "serp tracking vs competitors", volume: 340, selected: true, source: "manual" as const },
            { keyword: "agency rank tracking solutions", volume: 320, selected: true, source: "manual" as const },
            { keyword: "accurate keyword ranking tool", volume: 290, selected: true, source: "manual" as const },
            { keyword: "local seo rank monitoring", volume: 270, selected: true, source: "manual" as const },
            { keyword: "enterprise seo tracking platform", volume: 250, selected: true, source: "manual" as const },
            { keyword: "white label rank tracker", volume: 230, selected: true, source: "manual" as const }
          ];

          resultManualKeywords = trackingsAiExpandedKeywords.slice(0, Math.min(seedKeywords.length * 2, 10));
        } else {
          // For manual keywords, expand them using KFK API
          const expandedManualKeywords = await fetchKeywordsForKeywords(
            seedKeywords,
            50,
          );
          resultManualKeywords = expandedManualKeywords;
        }

        setStatus("expand_keywords", "completed");
        console.log(
          `🔄 Manual keywords expanded: ${resultManualKeywords.length}`,
        );
      }

      // Combine and deduplicate results from parallel processing
      const combinedKeywords: KeywordData[] = hasDomains
        ? [...expandedResult1, ...expandedResult2]
        : resultManualKeywords;

      console.log(
        `📊 Combined keywords before dedup: ${combinedKeywords.length}`,
      );
      if (hasDomains) {
        console.log(`📊 Result 1 (Ranked → KFK): ${expandedResult1.length}`);
        console.log(`📊 Result 2 (Site → KFK): ${expandedResult2.length}`);
      } else {
        console.log(
          `📊 Manual keywords expanded: ${resultManualKeywords.length}`,
        );
      }

      const dedupedKeywordsMap = new Map<string, KeywordData>();
      combinedKeywords.forEach((keyword) => {
        const key = keyword.keyword.trim().toLowerCase();
        if (!dedupedKeywordsMap.has(key)) {
          dedupedKeywordsMap.set(key, keyword);
        }
      });

      const cappedKeywords = Array.from(dedupedKeywordsMap.values());

      console.log(
        `🔍 Sending ${cappedKeywords.length} keywords to OpenRouter for high-intent filtering`,
      );
      console.log(
        `🔍 Keywords to OpenRouter:`,
        cappedKeywords.map((k) => `${k.keyword} (${k.volume})`),
      );

      // Transform via OpenRouter
      setStatus("ai_filtering", "loading");
      onStep(
        "ai_filtering",
        `Applying high-intent rewrite to ${cappedKeywords.length} keywords`,
      );

      let transformedKeywords: { original: string; rewritten: string }[] = [];
      if (args.testMode) {
        // Add staggered timing for AI filtering simulation
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Generate high-intent trackings.ai keywords with realistic transformations
        const trackingsAiHighIntentKeywords = [
          { original: "rank tracking software", rewritten: "best rank tracking software 2024" },
          { original: "seo rank tracker", rewritten: "most accurate seo rank tracker" },
          { original: "keyword position tracking", rewritten: "keyword position tracking tool worth it" },
          { original: "automated rank tracking", rewritten: "automated rank tracking vs manual" },
          { original: "bulk keyword tracking", rewritten: "best bulk keyword tracking software" },
          { original: "competitor rank analysis", rewritten: "competitor rank analysis tools comparison" },
          { original: "local seo rank tracking", rewritten: "local seo rank tracking for agencies" },
          { original: "white label rank tracker", rewritten: "white label rank tracker pricing" },
          { original: "enterprise seo tracking", rewritten: "enterprise seo tracking platform reviews" },
          { original: "api rank tracking", rewritten: "rank tracking api integration guide" },
          { original: "real time rank monitoring", rewritten: "real time rank monitoring worth the cost" },
          { original: "seo tracking dashboard", rewritten: "best seo tracking dashboard features" },
          { original: "rank tracker reviews", rewritten: "honest rank tracker reviews 2024" },
          { original: "rank tracking alternatives", rewritten: "rank tracking alternatives to semrush" },
          { original: "seo monitoring pricing", rewritten: "affordable seo monitoring pricing plans" },
          { original: "keyword tracker features", rewritten: "essential keyword tracker features" },
          { original: "position tracking accuracy", rewritten: "most accurate position tracking tools" },
          { original: "rank tracking for agencies", rewritten: "best rank tracking software for agencies" },
          { original: "seo rank tool benefits", rewritten: "seo rank tool benefits explained" },
          { original: "accurate keyword tracker", rewritten: "most accurate keyword tracker reddit" }
        ];

        // Select relevant transformations based on the keywords we have
        transformedKeywords = cappedKeywords.map((keyword) => {
          const found = trackingsAiHighIntentKeywords.find(k => k.original === keyword.keyword);
          return found || { original: keyword.keyword, rewritten: `best ${keyword.keyword} 2024` };
        });
      } else if (cappedKeywords.length > 0) {
        transformedKeywords = await transformHighIntentKeywords(
          cappedKeywords.map((keyword) => keyword.keyword),
          args.businessDescription,
        );
      }
      setStatus("ai_filtering", "completed");

      const highIntentKeywords: KeywordData[] = transformedKeywords.map(
        (item) => {
          const original = cappedKeywords.find(
            (keyword) =>
              keyword.keyword.toLowerCase() === item.original.toLowerCase(),
          );

          return {
            keyword: item.rewritten || item.original,
            volume: original?.volume || 0,
            difficulty: original?.difficulty,
            selected: true,
            source: original?.source || "expanded",
          };
        },
      );

      console.log(
        `🎯 OpenRouter returned ${transformedKeywords.length} high-intent keywords`,
      );
      console.log(
        `🎯 OpenRouter results:`,
        transformedKeywords.map((k) => `${k.original} → ${k.rewritten}`),
      );
      console.log(
        `🎯 Final high-intent keywords:`,
        highIntentKeywords.map((k) => `${k.keyword} (${k.volume})`),
      );

      const totalKeywords = highIntentKeywords.length;

      console.log("🎉 Discovery completed successfully:", {
        totalKeywords,
        domains: resultDomains.length,
        manualKeywords: resultManualKeywords.length,
        testMode: args.testMode,
      });

      return {
        success: true,
        domains: resultDomains,
        manualKeywords: resultManualKeywords,
        totalKeywords,
        highIntent: highIntentKeywords,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      console.error("💥 Discovery failed:", error);
      setError(errorMessage);

      return {
        success: false,
        domains: [],
        manualKeywords: [],
        totalKeywords: 0,
        error: errorMessage,
        highIntent: [],
      };
    } finally {
      setIsLoading(false);
      console.log("🏁 Discovery process finished");
    }
  };

  return {
    discoverKeywords,
    isLoading,
    error,
  };
};

// Helper function to fetch ranked keywords from DataForSEO
async function fetchRankedKeywords(
  domain: string,
  limit = 15,
): Promise<KeywordData[]> {
  const dataforSeoUsername = process.env.NEXT_PUBLIC_DATAFORSEO_USERNAME;
  const dataforSeoPassword = process.env.NEXT_PUBLIC_DATAFORSEO_PASSWORD;

  if (!dataforSeoUsername || !dataforSeoPassword) {
    throw new Error(
      "DataForSEO credentials not configured. Please check your .env.local file has NEXT_PUBLIC_DATAFORSEO_USERNAME and NEXT_PUBLIC_DATAFORSEO_PASSWORD",
    );
  }

  const response = await fetch(
    "https://api.dataforseo.com/v3/dataforseo_labs/google/ranked_keywords/live",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${toBasicAuth(dataforSeoUsername, dataforSeoPassword)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          target: domain,
          location_code: 2840, // United States
          language_code: "en",
          limit,
        },
      ]),
    },
  );

  if (!response.ok) {
    throw new Error(
      `DataForSEO API error: ${response.status} ${response.statusText}`,
    );
  }

  const data = await response.json();

  if (!data.tasks?.[0]?.result) {
    console.warn("⚠️ No results in DataForSEO response");
    return [];
  }

  // The response structure: data.tasks[0].result[0].items contains the keyword list
  const resultData = data.tasks[0].result[0];
  if (!resultData?.items || !Array.isArray(resultData.items)) {
    console.warn("⚠️ No items found in DataForSEO response");
    return [];
  }

  const keywords: KeywordData[] = resultData.items.map((item: any) => {
    const keyword = item.keyword_data?.keyword || "";
    const volume = item.keyword_data?.keyword_info?.search_volume || 0;
    const difficulty =
      item.keyword_data?.keyword_properties?.keyword_difficulty;

    return {
      keyword,
      volume,
      difficulty,
      selected: true,
      source: "ranked" as const,
    };
  });

  console.log(`✅ Parsed ${keywords.length} ranked keywords for ${domain}`);
  return keywords;
}

// Helper function to fetch site-based keyword ideas
async function fetchKeywordsForSite(
  domain: string,
  limit = 15,
): Promise<KeywordData[]> {
  const dataforSeoUsername = process.env.NEXT_PUBLIC_DATAFORSEO_USERNAME;
  const dataforSeoPassword = process.env.NEXT_PUBLIC_DATAFORSEO_PASSWORD;

  if (!dataforSeoUsername || !dataforSeoPassword) {
    throw new Error("DataForSEO credentials not configured");
  }

  const response = await fetch(
    "https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_site/live",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${toBasicAuth(dataforSeoUsername, dataforSeoPassword)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          target: domain,
          location_code: 2840, // United States
          language_id: 1000, // English - Google Ads API uses language_id
          // Note: Google Ads API ignores limit parameter
        },
      ]),
    },
  );

  if (!response.ok) {
    throw new Error(
      `DataForSEO API error: ${response.status} ${response.statusText}`,
    );
  }

  const data = await response.json();
  const result = data?.tasks?.[0]?.result;
  if (!Array.isArray(result)) {
    console.warn("⚠️ No results in keywords_for_site response");
    return [];
  }

  console.log(
    `🚨 Google Ads Keywords for Site: API returned ${result.length} results, limiting to ${limit}`,
  );

  // Google Ads API doesn't respect limit parameter - apply client-side limiting
  const keywords = result.map((item: any) => ({
    keyword: item.keyword || "",
    volume: item.search_volume || 0,
    difficulty: item.competition_index || undefined,
    selected: true,
    source: "expanded" as const,
  }));

  // Sort by search volume and limit to specified count
  const limitedKeywords = keywords
    .sort((a, b) => (b.volume || 0) - (a.volume || 0))
    .slice(0, limit);

  console.log(
    `✅ Returning ${limitedKeywords.length} top keywords by search volume (limit: ${limit})`,
  );
  console.log(
    `✅ Site keywords details:`,
    limitedKeywords.map((k) => `${k.keyword} (${k.volume})`),
  );
  return limitedKeywords;
}

// Helper function to fetch keyword expansions via Keywords for Keywords
// Note: This API doesn't support limit parameter, returns up to 20,000 results
async function fetchKeywordsForKeywords(
  keywords: string[],
  clientLimit: number = 50,
): Promise<KeywordData[]> {
  const dataforSeoUsername = process.env.NEXT_PUBLIC_DATAFORSEO_USERNAME;
  const dataforSeoPassword = process.env.NEXT_PUBLIC_DATAFORSEO_PASSWORD;

  if (!dataforSeoUsername || !dataforSeoPassword) {
    throw new Error("DataForSEO credentials not configured");
  }

  const response = await fetch(
    "https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${toBasicAuth(dataforSeoUsername, dataforSeoPassword)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          keywords: keywords.slice(0, 20), // API limit: max 20 keywords input
          location_code: 2840,
          language_id: 1000,
        },
      ]),
    },
  );

  if (!response.ok) {
    throw new Error(
      `DataForSEO API error: ${response.status} ${response.statusText}`,
    );
  }

  const data = await response.json();
  const result = data?.tasks?.[0]?.result;
  if (!Array.isArray(result)) {
    console.warn("⚠️ No results in keywords_for_keywords response");
    return [];
  }

  console.log(
    `🚨 KFK API returned ${result.length} raw results, limiting to ${clientLimit}`,
  );

  // Limit to top N results by search volume
  const limitedResults = result
    .map((item: any) => ({
      keyword: item.keyword || "",
      volume: item.search_volume || 0,
      difficulty: item.competition_index || undefined,
      selected: true,
      source: "expanded" as const,
    }))
    .sort((a, b) => (b.volume || 0) - (a.volume || 0))
    .slice(0, clientLimit);

  console.log(
    `✅ KFK returning ${limitedResults.length} limited results (limit: ${clientLimit})`,
  );
  console.log(
    `✅ KFK keywords details:`,
    limitedResults.map((k) => `${k.keyword} (${k.volume})`),
  );
  return limitedResults;
}

// Helper to transform keywords into high intent variations using OpenRouter
async function transformHighIntentKeywords(
  keywords: string[],
  businessDescription?: string,
): Promise<Array<{ original: string; rewritten: string }>> {
  const openRouterApiKey =
    process.env.NEXT_PUBLIC_OPENROUTER_API_KEY ||
    process.env.NEXT_PUBLIC_OPENROUTER_KEY;

  if (!openRouterApiKey) {
    return keywords.map((keyword) => ({
      original: keyword,
      rewritten: keyword,
    }));
  }

  const cappedKeywords = keywords; // No manual capping - should be ~30 from API limits

  console.log(
    `🤖 OpenRouter input: ${cappedKeywords.length} keywords -`,
    cappedKeywords,
  );

  const businessContext = businessDescription
    ? `\n\nBusiness Context: ${businessDescription}\n\nUse this business context to ensure keywords are relevant and could potentially surface this brand in search results.`
    : "";

  const prompt = `You are a keyword intent rewriter. Given this list of raw keywords, you need to:

1. Rewrite the provided keywords to have HIGH SEARCH INTENT that could lead people to Reddit discussions
2. Add 20-50 additional related keywords that people might search for when looking for advice, opinions, or discussions
3. Focus on keywords that are likely to surface Reddit threads in search results but don't mention reddit in the keyword.

Think like you are building a "People Also search for:" recomendation enginge, keywords you rewrite and suggest should be relevant to the implicit, topic, cateegory, product, service, company or brand.


INTENT TYPES TO INCLUDE:
- High commercial intent: "best", "top", "vs", "alternative", "review", "pricing", "worth it"
- Informational: "how to", "what is", "guide", "tutorial", "explained"
- Comparative: "vs", "compared to", "better than", "differences"
- Knowledge/advice seeking: "opinions", "experiences", "recommendations"
- Problem-solving: "issues with", "problems", "troubleshooting", "not working"


Some Examples:

input: "keyword research",
Output: "best keyword research tool", "keyword research tutorial", "keyword research techniques in 2025", "alternatives to ahrefs for keyword research" etc.

Your output must cover a wide array of different search queries about the implicit intent of the search query.


Here is the information about my business:
${businessContext}

--------------------------------------

IMPORTANT: These keywords should be the type that when people search for there is a chance that the business can come up in google results for that description, when they want to find discussions, reviews, and real user opinions.

Here are the RAW keywords: ${cappedKeywords.join(", ")}

Return a JSON object with a single property "keywords" that is an array of objects.
Each object must include the fields "original" and "rewritten" (both strings).

Example format:
{
  "keywords": [
    {"original": "seo tool", "rewritten": "best seo tool"},
    {"original": "rank tracker", "rewritten": "rank tracker worth it"},
    {"original": "marketing", "rewritten": "marketing advice"}
  ]
}


-----------------

VERY IMPORTANT:

Only give keywords that are related to my business category domain product etc.. don't return totally unrelated keywords.

`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openRouterApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You must respond with valid JSON only." },
          { role: "user", content: prompt },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "high_intent_keywords",
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["keywords"],
              properties: {
                keywords: {
                  type: "array",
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
            },
            strict: true,
          },
        },
        structured_outputs: true,
      }),
    },
  );

  if (!response.ok) {
    return cappedKeywords.map((keyword) => ({
      original: keyword,
      rewritten: keyword,
    }));
  }

  const rawText = await response.text();
  let data: any = null;
  try {
    data = JSON.parse(rawText);
  } catch (error) {
    console.warn("⚠️ Failed to parse OpenRouter HTTP response", error, rawText);
  }

  const messageContent = normalizeOpenRouterContent(
    data?.choices?.[0]?.message?.content,
  );
  const parsed = parseHighIntentJson(messageContent);
  if (parsed && parsed.length > 0) {
    console.log(`🤖 OpenRouter output: ${parsed.length} keywords -`, parsed);
    // Trust OpenRouter response completely - no merging back missing keywords
    return parsed;
  }

  console.warn(
    "⚠️ Falling back to original keywords; unable to parse",
    messageContent,
  );
  return cappedKeywords.map((keyword) => ({
    original: keyword,
    rewritten: keyword,
  }));
}

function normalizeOpenRouterContent(content: any): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (!part) return "";
        if (typeof part === "string") return part;
        if (typeof part?.text === "string") return part.text;
        return "";
      })
      .join("\n");
  }
  if (
    content &&
    typeof content === "object" &&
    typeof content.text === "string"
  ) {
    return content.text;
  }
  return "";
}

function parseHighIntentJson(
  content: string | undefined,
): Array<{ original: string; rewritten: string }> | null {
  if (!content) return null;
  const cleaned = content
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```/i, "")
    .replace(/```$/i, "")
    .trim();

  const direct = safeJson(cleaned);
  if (direct) {
    const arr = extractKeywordArray(direct);
    if (arr && arr.length > 0) return arr;
  }

  const slice = extractFirstBracketedArray(cleaned);
  if (slice) {
    const arr = safeJson(slice);
    if (arr) {
      const normalized = extractKeywordArray(arr);
      if (normalized && normalized.length > 0) return normalized;
    }
  }

  return null;
}

function extractKeywordArray(
  value: any,
): Array<{ original: string; rewritten: string }> | null {
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeKeywordPair(item))
      .filter(Boolean) as Array<{ original: string; rewritten: string }>;
  }
  if (value && typeof value === "object") {
    const nested = (value.keywords ||
      value.items ||
      value.data ||
      value.results) as any;
    if (Array.isArray(nested)) {
      return nested
        .map((item) => normalizeKeywordPair(item))
        .filter(Boolean) as Array<{ original: string; rewritten: string }>;
    }
  }
  return null;
}

function toBasicAuth(username: string, password: string): string {
  const raw = `${username}:${password}`;
  if (typeof (globalThis as any).btoa === 'function') {
    return (globalThis as any).btoa(raw);
  }
  // Next.js client may not have Buffer; try TextEncoder + btoa
  try {
    const bytes = new TextEncoder().encode(raw);
    let binary = '';
    bytes.forEach(b => (binary += String.fromCharCode(b)));
    // @ts-ignore
    return btoa(binary);
  } catch {
    // Last resort: return raw; server will likely reject
    return raw;
  }
}

function normalizeKeywordPair(
  item: any,
): { original: string; rewritten: string } | null {
  if (!item || typeof item !== "object") return null;
  const original =
    typeof item.original === "string"
      ? item.original
      : typeof item.source === "string"
        ? item.source
        : undefined;
  const rewritten =
    typeof item.rewritten === "string"
      ? item.rewritten
      : typeof item.transformed === "string"
        ? item.transformed
        : original;
  if (!original || !rewritten) return null;
  return { original, rewritten };
}

function extractFirstBracketedArray(text: string): string | null {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start >= 0 && end > start) {
    return text.slice(start, end + 1);
  }
  return null;
}

function safeJson(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function uniquePreserveOrder(list: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  list.forEach((item) => {
    const key = item.trim().toLowerCase();
    if (!key) return;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  });
  return unique;
}
