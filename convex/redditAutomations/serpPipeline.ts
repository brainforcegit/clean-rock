import type { Doc, Id } from "../_generated/dataModel";
import type { HighIntentKeyword, SerpRedditResult } from "./dataForSeo";
import { fetchSerpRedditResults } from "./dataForSeo";
import { hydrateRedditThread, getRedditAccessToken } from "./redditClient";
import { archiveMissingMatches, normalizeMatchStatus } from "./matchUtils";

export type DiscoveryPhase =
  | "collecting-serp"
  | "hydrating-threads"
  | "saving-results";

export type KeywordDiscoveryEvent = {
  keyword: string;
  step:
    | "serp:start"
    | "serp:complete"
    | "reddit:hydrate:start"
    | "reddit:hydrate:success"
    | "reddit:hydrate:skip"
    | "reddit:hydrate:error";
  level?: "info" | "warn" | "error";
  message: string;
  metadata?: Record<string, unknown>;
};

export type DiscoveryMatch = {
  keyword?: string;
  originalKeyword?: string;
  redditId: string;
  subreddit: string;
  title: string;
  body?: string;
  permalink: string;
  url: string;
  author?: string;
  score?: number;
  numComments?: number;
  createdUtc?: number;
  serpRank?: number;
  serpTitle?: string;
  serpSnippet?: string;
  serpCheckUrl?: string;
  topComments?: Doc<"redditAutomationsMatches">["topComments"];
  redditRaw?: string;
};

type Context = {
  userId: Id<"users">;
  playbookId: Id<"redditAutomationsPlaybooks">;
};

export async function discoverMatchesFromKeywords(
  meta: Context,
  keywords: HighIntentKeyword[],
  options?: {
    onPhaseChange?: (phase: DiscoveryPhase) => Promise<void> | void;
    onKeywordEvent?: (event: KeywordDiscoveryEvent) => Promise<void> | void;
  },
) {
  const token = await getRedditAccessToken();
  const seenIds = new Set<string>();
  const matches: DiscoveryMatch[] = [];
  await options?.onPhaseChange?.("collecting-serp");

  let notifiedHydration = false;

  for (const keyword of keywords) {
    const serpResults = await fetchSerpRedditResults(keyword.rewritten);

    await options?.onKeywordEvent?.({
      keyword: keyword.rewritten,
      step: "serp:start",
      message: "Requesting SERP results for keyword",
    });

    for (const item of serpResults) {
      if (seenIds.has(item.redditId)) continue;

      if (!notifiedHydration) {
        await options?.onPhaseChange?.("hydrating-threads");
        notifiedHydration = true;
      }

      await options?.onKeywordEvent?.({
        keyword: keyword.rewritten,
        step: "reddit:hydrate:start",
        message: "Hydrating Reddit thread",
        metadata: { redditId: item.redditId, serpRank: item.rank },
      });

      const hydrated = await hydrateRedditThread(token, item.url);
      if (!hydrated) {
        await options?.onKeywordEvent?.({
          keyword: keyword.rewritten,
          step: "reddit:hydrate:skip",
          level: "warn",
          message: "Reddit thread hydration returned empty payload",
          metadata: { redditId: item.redditId },
        });
        continue;
      }

      seenIds.add(hydrated.redditId);
      matches.push(buildMatch(keyword, item, hydrated));

      await options?.onKeywordEvent?.({
        keyword: keyword.rewritten,
        step: "reddit:hydrate:success",
        message: "Stored hydrated Reddit thread",
        metadata: {
          redditId: hydrated.redditId,
          subreddit: hydrated.subreddit,
          serpRank: item.rank,
        },
      });
    }

    await options?.onKeywordEvent?.({
      keyword: keyword.rewritten,
      step: "serp:complete",
      message: `Finished SERP processing with ${matches.filter((m) => m.keyword === keyword.rewritten).length} matches for keyword`,
      metadata: { resultsCount: serpResults.length },
    });
  }

  return { matches, seenIds: Array.from(seenIds) };
}

function buildMatch(
  keyword: HighIntentKeyword,
  serp: SerpRedditResult,
  hydrated: NonNullable<Awaited<ReturnType<typeof hydrateRedditThread>>>,
): DiscoveryMatch {
  return {
    keyword: keyword.rewritten,
    originalKeyword: keyword.original,
    redditId: hydrated.redditId,
    subreddit: hydrated.subreddit,
    title: hydrated.title,
    body: hydrated.body,
    permalink: hydrated.permalink,
    url: hydrated.url,
    author: hydrated.author,
    score: hydrated.score,
    numComments: hydrated.numComments,
    createdUtc: hydrated.createdUtc,
    serpRank: serp.rank,
    serpTitle: serp.title,
    serpSnippet: serp.snippet,
    serpCheckUrl: serp.checkUrl,
    topComments: hydrated.topComments,
    redditRaw: hydrated.raw,
  };
}

export async function upsertMatches(
  ctx: any,
  meta: Context,
  payload: {
    matches: DiscoveryMatch[];
    seenIds: string[];
  },
) {
  for (const match of payload.matches) {
    const existing = (await ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_reddit_id", (q: any) => q.eq("redditId", match.redditId))
      .collect()).find((doc: Doc<"redditAutomationsMatches">) => doc.playbookId === meta.playbookId);

    const baseDoc = {
      userId: meta.userId,
      playbookId: meta.playbookId,
      keyword: match.keyword,
      originalKeyword: match.originalKeyword,
      redditId: match.redditId,
      subreddit: match.subreddit,
      title: match.title,
      body: match.body,
      permalink: match.permalink,
      url: match.url,
      author: match.author,
      score: match.score,
      numComments: match.numComments,
      createdUtc: match.createdUtc,
      serpRank: match.serpRank,
      serpTitle: match.serpTitle,
      serpSnippet: match.serpSnippet,
      serpCheckUrl: match.serpCheckUrl,
      topComments: match.topComments,
      status: normalizeMatchStatus(existing?.status),
      repliedAt: existing?.repliedAt,
      replyNotes: existing?.replyNotes,
      lastAiReply: existing?.lastAiReply,
      lastAiReplyGeneratedAt: existing?.lastAiReplyGeneratedAt,
      redditRaw: match.redditRaw,
      discoveryRunAt: Date.now(),
    } satisfies Partial<Doc<"redditAutomationsMatches">>;

    if (existing) {
      await ctx.db.patch(existing._id, baseDoc);
    } else {
      await ctx.db.insert("redditAutomationsMatches", baseDoc as Doc<"redditAutomationsMatches">);
    }
  }

  await archiveMissingMatches(ctx, meta.playbookId, new Set(payload.seenIds));
}
