import { action, mutation, query } from "./_generated/server";
import { api } from "./_generated/api";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";

import { mergeKeywordPools, getRankedKeywords, getKeywordsForKeywords, rewriteKeywords } from "./redditAutomations/dataForSeo";
import type { HighIntentKeyword } from "./redditAutomations/dataForSeo";
import { buildBusinessSummary, fetchHomepageMetadata } from "./redditAutomations/metadata";
import { requestChatCompletion } from "./redditAutomations/openRouter";
import { upsertMatches } from "./redditAutomations/serpPipeline";
import { buildReplyPrompt, findComment } from "./redditAutomations/reply";
import { aggregateMatchCounts } from "./redditAutomations/matchUtils";
import {
  adsKeywordValidator,
  discoveryMatchValidator,
  highIntentKeywordValidator,
  rankedKeywordValidator,
} from "./redditAutomations/validators";
import { normalizeDomain } from "./redditAutomations/utils";
import { performDiscovery } from "./redditAutomations/discovery";
import {
  insertDiscoveryLog,
  type DiscoveryLogLevel,
  type DiscoveryLogStep,
  type DiscoveryLogInput,
} from "./redditAutomations/logs";

const HIGH_INTENT_SYSTEM_PROMPT =
  "You rewrite keywords into high-intent local SEO variations. Reply in strict JSON.";

const AI_REPLY_SYSTEM_PROMPT =
  "You are a helpful community manager. Craft subtle, value-first Reddit replies without hard pitching.";

export const listUserPlaybooks = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const playbooks = await ctx.db
      .query("redditAutomationsPlaybooks")
      .withIndex("by_user", (q: any) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return Promise.all(
      playbooks.map(async (playbook) => {
        const counts = await aggregateMatchCounts(ctx, playbook._id);
        return { playbook, stats: counts };
      }),
    );
  },
});

export const getPlaybook = query({
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) return null;
    const stats = await aggregateMatchCounts(ctx, playbookId);
    return { playbook, stats };
  },
});

export const listMatches = query({
  args: {
    playbookId: v.id("redditAutomationsPlaybooks"),
    userId: v.id("users"),
    status: v.optional(v.union(v.literal("pending"), v.literal("replied"), v.literal("archived"))),
  },
  handler: async (ctx, { playbookId, userId, status }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) return [];

    let matchesQuery = ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_playbook", (q: any) => q.eq("playbookId", playbookId))
      .order("desc");

    if (status) {
      matchesQuery = ctx.db
        .query("redditAutomationsMatches")
        .withIndex("by_playbook_status", (q: any) =>
          q.eq("playbookId", playbookId).eq("status", status),
        )
        .order("desc");
    }

    return await matchesQuery.collect();
  },
});

export const listDiscoveryLogs = query({
  args: {
    playbookId: v.id("redditAutomationsPlaybooks"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { playbookId, userId, limit }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) return [];

    const logs = await ctx.db
      .query("redditAutomationsLogs")
      .withIndex("by_playbook_created", (q: any) => q.eq("playbookId", playbookId))
      .order("desc")
      .collect();

    return typeof limit === "number" ? logs.slice(0, limit) : logs;
  },
});

export const getMatchById = query({
  args: { matchId: v.id("redditAutomationsMatches"), userId: v.id("users") },
  handler: async (ctx, { matchId, userId }) => {
    const match = await ctx.db.get(matchId);
    if (!match || match.userId !== userId) return null;
    return match;
  },
});

export const patchMatchById = mutation({
  args: {
    matchId: v.id("redditAutomationsMatches"),
    values: v.object({
      lastAiReply: v.optional(v.string()),
      lastAiReplyGeneratedAt: v.optional(v.number()),
    }),
  },
  handler: async (ctx, { matchId, values }) => {
    await ctx.db.patch(matchId, values);
    return { ok: true };
  },
});

const discoveryPhaseValidator = v.union(
  v.literal("queued"),
  v.literal("collecting-serp"),
  v.literal("hydrating-threads"),
  v.literal("saving-results"),
  v.literal("completed"),
);

const discoveryLevelValidator = v.union(
  v.literal("info"),
  v.literal("warn"),
  v.literal("error"),
);

export const appendDiscoveryLog = mutation({
  args: {
    playbookId: v.id("redditAutomationsPlaybooks"),
    userId: v.id("users"),
    keyword: v.optional(v.string()),
    phase: v.optional(discoveryPhaseValidator),
    step: v.string(),
    level: v.optional(discoveryLevelValidator),
    message: v.string(),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    await insertDiscoveryLog(ctx, {
      playbookId: args.playbookId,
      userId: args.userId,
      keyword: args.keyword ?? undefined,
      phase: args.phase ?? undefined,
      step: args.step as DiscoveryLogStep,
      level: (args.level ?? "info") as DiscoveryLogLevel,
      message: args.message,
      metadata:
        args.metadata && typeof args.metadata === "object"
          ? (args.metadata as Record<string, unknown>)
          : undefined,
    } satisfies DiscoveryLogInput);

    return { ok: true };
  },
});

export const previewDiscovery = action({
  args: {
    userId: v.id("users"),
    domain: v.string(),
    additionalInfo: v.optional(v.string()),
  },
  handler: async (_ctx, { domain, additionalInfo }) => {
    const normalizedDomain = normalizeDomain(domain);
    const metadata = await fetchHomepageMetadata(normalizedDomain);
    const businessSummary = buildBusinessSummary(metadata, additionalInfo);

    const ranked = await getRankedKeywords(normalizedDomain);
    const rankedSeeds = ranked.slice(0, 10).map((item) => item.keyword);
    const ads = await getKeywordsForKeywords(rankedSeeds);

    const merged = mergeKeywordPools(ranked, ads);
    const highIntentInput = merged.map((item) => ({
      keyword: item.keyword,
      volume: item.volume,
    }));

    const rewritten = await generateHighIntentKeywords(highIntentInput, {
      businessSummary,
      metadata,
    });

    return {
      domain: normalizedDomain,
      metadata,
      businessSummary,
      rankedKeywords: ranked,
      adsKeywordSuggestions: ads,
      mergedKeywords: merged,
      highIntentKeywords: rewritten,
    };
  },
});

export const startDiscovery = mutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
    domain: v.string(),
    businessSummary: v.optional(v.string()),
    businessMetadata: v.optional(
      v.object({
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        image: v.optional(v.string()),
        icon: v.optional(v.string()),
      }),
    ),
    additionalNotes: v.optional(v.string()),
    rankedKeywords: v.array(rankedKeywordValidator),
    adsKeywordSuggestions: v.array(adsKeywordValidator),
    highIntentKeywords: v.array(highIntentKeywordValidator),
  },
  handler: async (
    ctx,
    {
      userId,
      name,
      domain,
      businessSummary,
      businessMetadata,
      additionalNotes,
      rankedKeywords,
      adsKeywordSuggestions,
      highIntentKeywords,
    },
  ) => {
    if (!highIntentKeywords.length) {
      throw new Error("At least one high-intent keyword is required");
    }

    const normalizedDomain = normalizeDomain(domain);
    const now = Date.now();

    const playbookId = await ctx.db.insert("redditAutomationsPlaybooks", {
      userId,
      domain: normalizedDomain,
      name,
      status: "active",
      businessSummary,
      businessMetadata,
      additionalNotes,
      rankedKeywords,
      adsKeywordSuggestions,
      recommendedKeywords: highIntentKeywords,
      lastDiscoveryStartedAt: now,
      latestDiscoveryStatus: "running",
      latestDiscoveryPhase: "queued",
      createdAt: now,
      updatedAt: now,
    });

    return { playbookId };
  },
});

export const getPlaybookRaw = query({
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) return null;
    return playbook;
  },
});

export const patchPlaybookStatus = mutation({
  args: {
    playbookId: v.id("redditAutomationsPlaybooks"),
    values: v.object({
      lastDiscoveryStartedAt: v.optional(v.number()),
      lastDiscoveryCompletedAt: v.optional(v.number()),
      latestDiscoveryStatus: v.optional(
        v.union(
          v.literal("pending"),
          v.literal("running"),
          v.literal("completed"),
          v.literal("failed"),
          v.literal("scheduled"),
        ),
      ),
      latestDiscoveryPhase: v.optional(
        v.union(
          v.literal("queued"),
          v.literal("collecting-serp"),
          v.literal("hydrating-threads"),
          v.literal("saving-results"),
          v.literal("completed"),
        ),
      ),
      lastDiscoveryError: v.optional(v.string()),
      updatedAt: v.optional(v.number()),
    }),
  },
  handler: async (ctx, { playbookId, values }) => {
    await ctx.db.patch(playbookId, values);
    return { ok: true };
  },
});

export const saveDiscoveryBatch = mutation({
  args: {
    userId: v.id("users"),
    playbookId: v.id("redditAutomationsPlaybooks"),
    seenIds: v.array(v.string()),
    matches: v.array(discoveryMatchValidator),
  },
  handler: async (ctx, { userId, playbookId, matches, seenIds }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    await upsertMatches(ctx, { userId, playbookId }, { matches, seenIds });
    return { count: seenIds.length };
  },
});

export const runDiscovery = action({
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    return await performDiscovery(ctx, { playbookId, userId });
  },
});

export const rerunDiscovery = action({
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    return await performDiscovery(ctx, { playbookId, userId });
  },
});

export const updateMatchStatus = mutation({
  args: {
    matchId: v.id("redditAutomationsMatches"),
    userId: v.id("users"),
    status: v.union(v.literal("pending"), v.literal("replied"), v.literal("archived")),
    replyNotes: v.optional(v.string()),
  },
  handler: async (ctx, { matchId, userId, status, replyNotes }) => {
    const match = await ctx.db.get(matchId);
    if (!match || match.userId !== userId) {
      throw new Error("Match not found or access denied");
    }

    await ctx.db.patch(matchId, {
      status,
      replyNotes,
      repliedAt: status === "replied" ? Date.now() : match.repliedAt,
      lastAiReply: match.lastAiReply,
      lastAiReplyGeneratedAt: match.lastAiReplyGeneratedAt,
      discoveryRunAt: match.discoveryRunAt,
    });

    return { success: true };
  },
});

export const deletePlaybook = mutation({
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    const matches = await ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_playbook", (q: any) => q.eq("playbookId", playbookId))
      .collect();

    await Promise.all(matches.map((match) => ctx.db.delete(match._id)));
    await ctx.db.delete(playbookId);

    return { success: true };
  },
});

export const generateAiReply = action({
  args: {
    userId: v.id("users"),
    playbookId: v.id("redditAutomationsPlaybooks"),
    matchId: v.id("redditAutomationsMatches"),
    commentId: v.optional(v.string()),
  },
  handler: async (ctx, { userId, playbookId, matchId, commentId }) => {
    const playbook = await ctx.runQuery(api.redditAutomations.getPlaybookRaw as any, {
      playbookId,
      userId,
    });
    if (!playbook || playbook.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    const match = await ctx.runQuery(api.redditAutomations.getMatchById as any, {
      matchId,
      userId,
    });
    if (!match || match.playbookId !== playbookId) {
      throw new Error("Match not found or access denied");
    }

    const comment = commentId ? findComment(match.topComments ?? [], commentId) : undefined;
    const prompt = buildReplyPrompt({ playbook, match, comment });

    const reply = await requestChatCompletion(
      [
        { role: "system", content: AI_REPLY_SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      { model: "gpt-4o-mini", temperature: 0.4, maxTokens: 400 },
    );

    await ctx.runMutation(api.redditAutomations.patchMatchById as any, {
      matchId,
      values: {
        lastAiReply: reply,
        lastAiReplyGeneratedAt: Date.now(),
      },
    });

    return { reply };
  },
});

async function generateHighIntentKeywords(
  keywords: Array<{ keyword: string; volume?: number }>,
  context: {
    businessSummary?: string;
    metadata?: { title?: string; description?: string };
  },
): Promise<HighIntentKeyword[]> {
  return rewriteKeywords(keywords, {
    businessSummary: context.businessSummary,
    metadata: context.metadata,
    fetcher: (prompt, maxTokens) =>
      requestChatCompletion(
        [
          { role: "system", content: HIGH_INTENT_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        { model: "gpt-4o-mini", temperature: 0.2, maxTokens },
      ),
  });
}
