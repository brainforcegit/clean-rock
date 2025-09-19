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

      // Ranked keywords (domain only)
      let rankedKeywords: KeywordData[] = [];
      if (hasDomains) {
        const targetDomain = normalizedDomains[0];
        setStatus("fetch_ranked", "loading");
        onStep("fetch_ranked", `Fetching ranked keywords for ${targetDomain}`);

        if (args.testMode) {
          rankedKeywords = Array.from({ length: 10 }).map((_, index) => ({
            keyword: `${targetDomain.split(".")[0]} ranked keyword ${index + 1}`,
            volume: 1200 - index * 25,
            selected: true,
            source: "ranked" as const,
          }));
        } else {
          rankedKeywords = await fetchRankedKeywords(targetDomain, 10);
        }

        if (resultDomains.length > 0) {
          resultDomains[0].keywords = [
            ...resultDomains[0].keywords,
            ...rankedKeywords,
          ];
        }

        setStatus("fetch_ranked", "completed");
      }

      // Keywords for site (domain only)
      let siteKeywords: KeywordData[] = [];
      if (hasDomains) {
        const targetDomain = normalizedDomains[0];
        setStatus("fetch_site", "loading");
        onStep("fetch_site", `Generating site suggestions for ${targetDomain}`);

        if (args.testMode) {
          siteKeywords = Array.from({ length: 10 }).map((_, index) => ({
            keyword: `${targetDomain.split(".")[0]} site keyword ${index + 1}`,
            volume: 950 - index * 20,
            selected: true,
            source: "expanded" as const,
          }));
        } else {
          siteKeywords = await fetchKeywordsForSite(targetDomain, 10);
        }

        if (resultDomains.length > 0) {
          resultDomains[0].keywords = [
            ...resultDomains[0].keywords,
            ...siteKeywords,
          ];
        }

        setStatus("fetch_site", "completed");
      }

      // Keywords for keywords (domains or manual input)
      setStatus("expand_keywords", "loading");
      const seedKeywords: string[] = hasDomains
        ? uniquePreserveOrder([
            ...rankedKeywords.map((k) => k.keyword),
            ...siteKeywords.map((k) => k.keyword),
          ])
        : (args.manualKeywords || [])
            .map((k) => k.trim())
            .filter(Boolean)
            .slice(0, 20);

      if (!hasDomains && seedKeywords.length > 0) {
        if (args.testMode) {
          resultManualKeywords = seedKeywords.slice(0, 20).map((keyword, index) => ({
            keyword,
            volume: 800 - index * 15,
            selected: true,
            source: "manual" as const,
          }));
        } else {
          const volumes = await fetchSearchVolumes(seedKeywords.slice(0, 20));
          resultManualKeywords = volumes.map((vol) => ({
            keyword: vol.keyword,
            volume: vol.volume,
            selected: true,
            source: "manual" as const,
          }));
        }
      }

      const limitedSeedKeywords = hasDomains
        ? seedKeywords.slice(0, 20)
        : seedKeywords.slice(0, 20);

      onStep(
        "expand_keywords",
        `Expanding ${limitedSeedKeywords.length} seed keywords`,
      );
      let expandedKeywords: KeywordData[] = [];
      if (limitedSeedKeywords.length > 0) {
        if (args.testMode) {
          expandedKeywords = Array.from({
            length: Math.min(limitedSeedKeywords.length, 10),
          }).map((_, index) => ({
            keyword: `${limitedSeedKeywords[0]?.split(" ")[0] || "seed"} variant ${index + 1}`,
            volume: 700 - index * 15,
            selected: true,
            source: "expanded" as const,
          }));
        } else {
          expandedKeywords = await fetchKeywordsForKeywords(limitedSeedKeywords);
          // Client-side limit to 10 since API doesn't support limit parameter
          expandedKeywords = expandedKeywords
            .sort((a, b) => (b.volume || 0) - (a.volume || 0))
            .slice(0, 10);
        }
      }

      if (hasDomains && resultDomains.length > 0) {
        resultDomains[0].keywords = [
          ...resultDomains[0].keywords,
          ...expandedKeywords,
        ];
      } else {
        resultManualKeywords = [...resultManualKeywords, ...expandedKeywords];
      }

      setStatus("expand_keywords", "completed");

      // Combine and deduplicate keywords (should be ~30 from API limits: 10+10+10)
      const combinedKeywords: KeywordData[] = [
        ...resultDomains.flatMap((domain) => domain.keywords),
        ...resultManualKeywords,
      ];

      const dedupedKeywordsMap = new Map<string, KeywordData>();
      combinedKeywords.forEach((keyword) => {
        const key = keyword.keyword.trim().toLowerCase();
        if (!dedupedKeywordsMap.has(key)) {
          dedupedKeywordsMap.set(key, keyword);
        }
      });

      const cappedKeywords = Array.from(dedupedKeywordsMap.values());

      // Transform via OpenRouter
      setStatus("ai_filtering", "loading");
      onStep(
        "ai_filtering",
        `Applying high-intent rewrite to ${cappedKeywords.length} keywords`,
      );

      let transformedKeywords: { original: string; rewritten: string }[] = [];
      if (args.testMode) {
        transformedKeywords = cappedKeywords.map((keyword) => ({
          original: keyword.keyword,
          rewritten: keyword.keyword,
        }));
      } else if (cappedKeywords.length > 0) {
        transformedKeywords = await transformHighIntentKeywords(
          cappedKeywords.map((keyword) => keyword.keyword),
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
        Authorization: `Basic ${Buffer.from(`${dataforSeoUsername}:${dataforSeoPassword}`).toString("base64")}`,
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
        Authorization: `Basic ${Buffer.from(`${dataforSeoUsername}:${dataforSeoPassword}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          target: domain,
          location_code: 2840, // United States
          language_id: 1000, // English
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
  const result = data?.tasks?.[0]?.result;
  if (!Array.isArray(result)) {
    console.warn("⚠️ No results in keywords_for_site response");
    return [];
  }

  return result.map((item: any) => ({
    keyword: item.keyword || "",
    volume: item.search_volume || 0,
    difficulty: item.competition_index || undefined,
    selected: true,
    source: "expanded" as const,
  }));
}

// Helper function to fetch search volumes for manual keywords
async function fetchSearchVolumes(
  keywords: string[],
): Promise<Array<{ keyword: string; volume: number }>> {
  const dataforSeoUsername = process.env.NEXT_PUBLIC_DATAFORSEO_USERNAME;
  const dataforSeoPassword = process.env.NEXT_PUBLIC_DATAFORSEO_PASSWORD;

  if (!dataforSeoUsername || !dataforSeoPassword) {
    throw new Error("DataForSEO credentials not configured");
  }

  const response = await fetch(
    "https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${dataforSeoUsername}:${dataforSeoPassword}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          keywords,
          location_code: 2840, // United States
          language_id: 1000, // English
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
    console.warn("⚠️ No results in search volume response");
    return keywords.map((keyword) => ({ keyword, volume: 0 }));
  }

  // The response structure: data.tasks[0].result is an array of keyword objects
  const resultArray = data.tasks[0].result;
  if (!Array.isArray(resultArray)) {
    console.warn("⚠️ Result is not an array in search volume response");
    return keywords.map((keyword) => ({ keyword, volume: 0 }));
  }

  return resultArray.map((item: any) => ({
    keyword: item.keyword || "",
    volume: item.search_volume || 0,
  }));
}

// Helper function to fetch keyword expansions via Keywords for Keywords
// Note: This API doesn't support limit parameter, returns up to 20,000 results
async function fetchKeywordsForKeywords(
  keywords: string[],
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
        Authorization: `Basic ${Buffer.from(`${dataforSeoUsername}:${dataforSeoPassword}`).toString("base64")}`,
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

  return result.map((item: any) => ({
    keyword: item.keyword || "",
    volume: item.search_volume || 0,
    difficulty: item.competition_index || undefined,
    selected: true,
    source: "expanded" as const,
  }));
}

// Helper to transform keywords into high intent variations using OpenRouter
async function transformHighIntentKeywords(
  keywords: string[],
): Promise<Array<{ original: string; rewritten: string }>> {
  const openRouterApiKey =
    process.env.NEXT_PUBLIC_OPENROUTER_API_KEY ||
    process.env.NEXT_PUBLIC_OPENROUTER_KEY;

  if (!openRouterApiKey) {
    return keywords
      .map((keyword) => ({ original: keyword, rewritten: keyword }));
  }

  const cappedKeywords = keywords; // No manual capping - should be ~30 from API limits

  const prompt = `You are a keyword intent analyzer. Given this list of keywords, identify which ones have HIGH commercial/purchase intent and rewrite them to be more conversion-focused.

Keywords: ${cappedKeywords.join(", ")}

Return a JSON object with a single property \\"keywords\\" that is an array of objects. Each object must include the fields \\"original\\" and \\"rewritten\\" (both strings). Only include keywords with high commercial intent. Focus on terms like \\"best\\", \\"top\\", \\"vs\\", \\"alternative\\", \\"review\\", \\"pricing\\".

Example format:
{
  "keywords": [
    {"original": "seo tool", "rewritten": "best seo tool"},
    {"original": "rank tracker", "rewritten": "top rank tracker software"}
  ]
}`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openRouterApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4.1-mini",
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
    return normalizeCoverage(parsed, cappedKeywords);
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

function normalizeCoverage(
  parsed: Array<{ original: string; rewritten: string }>,
  originals: string[],
): Array<{ original: string; rewritten: string }> {
  const seen = new Map<string, { original: string; rewritten: string }>();
  parsed.forEach((item) => {
    if (!item || typeof item.original !== "string") return;
    const key = item.original.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, {
        original: item.original,
        rewritten:
          typeof item.rewritten === "string" && item.rewritten.trim().length > 0
            ? item.rewritten
            : item.original,
      });
    }
  });

  const result: Array<{ original: string; rewritten: string }> = [];
  originals.forEach((keyword) => {
    const key = keyword.trim().toLowerCase();
    if (seen.has(key)) {
      result.push(seen.get(key)!);
    } else {
      result.push({ original: keyword, rewritten: keyword });
    }
  });

  return result;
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
