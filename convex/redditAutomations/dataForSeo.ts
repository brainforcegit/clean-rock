import {
  DEFAULT_LANGUAGE_CODE,
  DEFAULT_LOCATION_CODE,
  DFS_BASE_URL,
  MAX_HIGH_INTENT,
  MAX_KEYWORDS_PREVIEW,
  MAX_SERP_RESULTS_PER_KEYWORD,
} from "./constants";
import { dataForSeoBasicAuthHeader } from "./env";

export type RankedKeyword = {
  keyword: string;
  volume?: number;
  position?: number;
  landingUrl?: string;
};

export type AdsKeyword = {
  keyword: string;
  volume?: number;
  competition?: string;
  cpc?: number;
};

export type HighIntentKeyword = {
  original: string;
  rewritten: string;
  volume?: number;
};

export type SerpRedditResult = {
  redditId: string;
  url: string;
  permalink: string;
  rank: number;
  title?: string;
  snippet?: string;
  checkUrl?: string;
};

export async function callDataForSEO<T>(endpoint: string, payload: unknown): Promise<T> {
  const response = await fetch(`${DFS_BASE_URL}/${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${dataForSeoBasicAuthHeader()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "<no body>");
    throw new Error(
      `DataForSEO ${endpoint} failed: ${response.status} ${response.statusText} — ${text}`,
    );
  }

  const json = (await response.json()) as {
    status_code?: number;
    status_message?: string;
  } & T;

  if (json.status_code && json.status_code !== 20000) {
    throw new Error(
      `DataForSEO ${endpoint} responded with ${json.status_code}: ${json.status_message}`,
    );
  }

  return json;
}

export async function getRankedKeywords(domain: string): Promise<RankedKeyword[]> {
  const payload = [
    {
      target: domain,
      location_code: DEFAULT_LOCATION_CODE,
      language_code: DEFAULT_LANGUAGE_CODE,
      limit: 50,
    },
  ];

  const data = await callDataForSEO<{
    tasks: Array<{
      result?: Array<{
        items?: Array<{
          keyword_data: {
            keyword: string;
            keyword_info?: { search_volume?: number };
          };
          ranked_serp_element?: {
            serp_item?: {
              rank_group?: number;
              url?: string;
            };
          };
        }>;
      }>;
    }>;
  }>("dataforseo_labs/google/ranked_keywords/live", payload);

  const items = data.tasks?.[0]?.result?.[0]?.items ?? [];
  return items.map((item) => ({
    keyword: item.keyword_data.keyword,
    volume: item.keyword_data.keyword_info?.search_volume ?? undefined,
    position: item.ranked_serp_element?.serp_item?.rank_group ?? undefined,
    landingUrl: item.ranked_serp_element?.serp_item?.url ?? undefined,
  }));
}

export async function getKeywordsForKeywords(seeds: string[]): Promise<AdsKeyword[]> {
  if (!seeds.length) return [];

  const payload = [
    {
      keywords: seeds.slice(0, 20),
      location_code: DEFAULT_LOCATION_CODE,
      language_id: 1000,
      limit: 50,
    },
  ];

  const data = await callDataForSEO<{
    tasks: Array<{
      result?: Array<{
        keyword: string;
        search_volume?: number;
        competition?: string;
        cpc?: number;
      }>;
    }>;
  }>("keywords_data/google_ads/keywords_for_keywords/live", payload);

  return (data.tasks?.[0]?.result ?? []).map((item) => ({
    keyword: item.keyword,
    volume: item.search_volume ?? undefined,
    competition: item.competition ?? undefined,
    cpc: item.cpc ?? undefined,
  }));
}

export function mergeKeywordPools(
  ranked: RankedKeyword[],
  ads: AdsKeyword[],
) {
  const map = new Map<
    string,
    {
      keyword: string;
      volume?: number;
      position?: number;
      landingUrl?: string;
      source: "ranked" | "ads" | "both";
      competition?: string;
      cpc?: number;
    }
  >();

  for (const item of ranked) {
    const key = item.keyword.toLowerCase();
    map.set(key, {
      keyword: item.keyword,
      volume: item.volume,
      position: item.position,
      landingUrl: item.landingUrl,
      source: "ranked",
    });
  }

  for (const item of ads) {
    const key = item.keyword.toLowerCase();
    const existing = map.get(key);

    if (existing) {
      existing.source = "both";
      if (!existing.volume && item.volume) existing.volume = item.volume;
      existing.competition = item.competition ?? existing.competition;
      existing.cpc = item.cpc ?? existing.cpc;
    } else {
      map.set(key, {
        keyword: item.keyword,
        volume: item.volume,
        position: undefined,
        landingUrl: undefined,
        source: "ads",
        competition: item.competition,
        cpc: item.cpc,
      });
    }
  }

  return Array.from(map.values())
    .filter((item) => /local|rank|seo/i.test(item.keyword))
    .sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0))
    .slice(0, MAX_KEYWORDS_PREVIEW);
}

export async function rewriteKeywords(
  keywords: Array<{ keyword: string; volume?: number }>,
  options: {
    businessSummary?: string;
    metadata?: { title?: string; description?: string };
    fetcher: (prompt: string, maxTokens: number) => Promise<string>;
  },
) {
  if (!keywords.length) return [] as HighIntentKeyword[];

  const keywordList = keywords
    .slice(0, MAX_HIGH_INTENT)
    .map((item, idx) => `${idx + 1}. ${item.keyword}`)
    .join("\n");

  const summaryParts = [options.businessSummary, options.metadata?.title, options.metadata?.description]
    .filter(Boolean)
    .join("\n");

  const prompt = `Business summary:\n${summaryParts || "(not provided)"}\n\nRewrite the following local SEO keywords into high-intent variants that are likely to surface Reddit discussions (use modifiers like \"best\", \"top\", \"for\", \"near me\", etc.). Retain the topic. Respond with JSON array objects containing \"original\" and \"rewritten\" fields only.\n\n${keywordList}`;

  const content = await options.fetcher(prompt, 600);
  const parsed = parseJsonArray(content);

  return parsed
    .filter((entry) => entry.original && entry.rewritten)
    .map((entry) => {
      const match = keywords.find(
        (item) => item.keyword.toLowerCase() === entry.original.toLowerCase(),
      );

      return {
        original: entry.original,
        rewritten: entry.rewritten,
        volume: match?.volume,
      };
    });
}

function parseJsonArray(content: string): Array<{ original: string; rewritten: string }> {
  const cleaned = content
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => ({
        original: typeof item.original === "string" ? item.original : "",
        rewritten: typeof item.rewritten === "string" ? item.rewritten : "",
      }));
    }
  } catch (error) {
    console.warn("Failed to parse high-intent JSON", error, cleaned);
  }

  return [];
}

export async function fetchSerpRedditResults(keyword: string): Promise<SerpRedditResult[]> {
  const payload = [
    {
      keyword,
      location_code: DEFAULT_LOCATION_CODE,
      language_code: DEFAULT_LANGUAGE_CODE,
      device: "desktop",
      os: "windows",
      depth: 20,
      load_async_ai_overview: true,
    },
  ];

  const data = await callDataForSEO<{
    tasks: Array<{
      result?: Array<{
        items?: Array<{
          type?: string;
          rank_group?: number;
          title?: string;
          url?: string;
          description?: string;
          check_url?: string;
        }>;
      }>;
    }>;
  }>("serp/google/organic/live/advanced", payload);

  const items = data.tasks?.[0]?.result?.[0]?.items ?? [];
  const redditItems: SerpRedditResult[] = [];

  for (const item of items) {
    const url = item.url ?? "";
    if (!url.includes("reddit.com")) continue;
    const redditId = extractRedditId(url);
    if (!redditId) continue;

    redditItems.push({
      redditId,
      url,
      permalink: buildRedditPermalink(url),
      rank: item.rank_group ?? 0,
      title: item.title,
      snippet: item.description,
      checkUrl: item.check_url,
    });

    if (redditItems.length >= MAX_SERP_RESULTS_PER_KEYWORD) break;
  }

  return redditItems;
}

function extractRedditId(url: string) {
  const match = url.match(/\/comments\/([a-z0-9]+)\//i);
  return match ? match[1] : undefined;
}

function buildRedditPermalink(url: string) {
  const match = url.match(/(\/r\/[^?#]+\/comments\/[^?#]+)/i);
  return match ? `https://www.reddit.com${match[1]}` : url;
}
