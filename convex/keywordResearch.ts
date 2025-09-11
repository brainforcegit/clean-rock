import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation } from "./_generated/server";
import { internal as internalApi } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { keywordResearchSessionsTableFields, keywordResearchResultsTableFields } from "./schema";
import { CREDITS_PER_KEYWORD } from "./const";

// Create a new keyword research session and kick off async processing
export const startSession = mutation({
  args: {
    userId: keywordResearchSessionsTableFields.userId,
    keywords: keywordResearchSessionsTableFields.keywords,
  },
  handler: async (ctx, { userId, keywords }) => {
    const now = Date.now();
    const sessionId = await ctx.db.insert("keywordResearchSessions", {
      userId,
      keywords,
      status: "pending",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(0, internalApi.keywordResearch.processSession, {
      sessionId,
      userId,
      keywords,
    });

    return sessionId;
  },
});

// List sessions for a user (newest first)
export const listSessions = query({
  args: { userId: keywordResearchSessionsTableFields.userId },
  handler: async (ctx, { userId }) => {
    const sessions = await ctx.db
      .query("keywordResearchSessions")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
    return sessions;
  },
});

// Get results for a session
export const getResults = query({
  args: { sessionId: v.id("keywordResearchSessions"), userId: v.id("users") },
  handler: async (ctx, { sessionId, userId }) => {
    const results = await ctx.db
      .query("keywordResearchResults")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .collect();
    // Narrow to user just in case
    return results.filter((r) => r.userId === userId);
  },
});

// Internal: process a session via DataForSEO and store results
export const processSession = internalAction({
    args: {
      sessionId: v.id("keywordResearchSessions"),
      userId: v.id("users"),
      keywords: v.array(v.string()),
    },
    handler: async (ctx, { sessionId, userId, keywords }) => {
      // Mark running
      await ctx.runMutation(internalApi.keywordResearch.updateSessionStatus, { sessionId, status: "running" });

      try {
        const { success, items, error, cost } = await callDFSKeywordVolume(keywords);
        if (!success || !items) {
          throw new Error(error || "Unknown DFS error");
        }

        await ctx.runMutation(internalApi.keywordResearch.saveResults, { sessionId, userId, items, cost });
        if (typeof cost === 'number') {
          await ctx.runMutation(internalApi.keywordResearch.deductCredits, { userId, keywordsCount: keywords.length, perKeyword: 5 });
        }
        await ctx.runMutation(internalApi.keywordResearch.completeSession, { sessionId });
      } catch (e) {
        await ctx.runMutation(internalApi.keywordResearch.failSession, {
          sessionId,
          errorMessage: e instanceof Error ? e.message : "Unknown error",
        });
      }
    },
  });

export const updateSessionStatus = internalMutation({
    args: { sessionId: v.id("keywordResearchSessions"), status: keywordResearchSessionsTableFields.status },
    handler: async (ctx, { sessionId, status }) => {
      await ctx.db.patch(sessionId, { status });
    },
  });

export const completeSession = internalMutation({
    args: { sessionId: v.id("keywordResearchSessions") },
    handler: async (ctx, { sessionId }) => {
      await ctx.db.patch(sessionId, { status: "completed", completedAt: Date.now() });
    },
  });

export const failSession = internalMutation({
    args: { sessionId: v.id("keywordResearchSessions"), errorMessage: v.string() },
    handler: async (ctx, { sessionId, errorMessage }) => {
      await ctx.db.patch(sessionId, { status: "failed", completedAt: Date.now(), errorMessage });
    },
  });

export const saveResults = internalMutation({
  args: {
    sessionId: v.id("keywordResearchSessions"),
    userId: v.id("users"),
    items: v.array(
      v.object({
        keyword: v.string(),
        volume: v.optional(v.number()),
        monthly: v.optional(
          v.array(v.object({ year: v.number(), month: v.number(), volume: v.number() }))
        ),
      })
    ),
    cost: v.optional(v.number()),
  },
  handler: async (ctx, { sessionId, userId, items, cost }) => {
    const now = Date.now();
    for (const it of items) {
      await ctx.db.insert("keywordResearchResults", {
        userId,
        sessionId,
        keyword: it.keyword,
        searchVolume: it.volume,
        aiMonthly: it.monthly,
        cost,
        createdAt: now,
      });
    }
  },
});

export const deductCredits = internalMutation({
  args: { userId: v.id("users"), keywordsCount: v.number(), perKeyword: v.optional(v.number()) },
  handler: async (ctx, { userId, keywordsCount, perKeyword }) => {
    const user = await ctx.db.get(userId);
    if (!user) return;
    const per = typeof perKeyword === 'number' ? perKeyword : CREDITS_PER_KEYWORD;
    const delta = keywordsCount * per;
    await ctx.db.patch(userId, {
      currentCycleCreditsConsumed: (user.currentCycleCreditsConsumed || 0) + delta,
      currentCycleCreditsAvailable: Math.max(0, (user.currentCycleCreditsAvailable || 0) - delta),
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + delta,
    });
  },
});

// Call DataForSEO keyword volume live endpoint
type DFSItem = { keyword: string; volume?: number; monthly?: { year: number; month: number; volume: number }[] };
async function callDFSKeywordVolume(keywords: string[]): Promise<{ success: boolean; items?: DFSItem[]; error?: string; cost?: number }> {
  try {
    const username = process.env.DATAFORSEO_USERNAME;
    const password = process.env.DATAFORSEO_PASSWORD;
    if (!username || !password) {
      // No creds; return empty items with success so UI still works
      return { success: true, items: keywords.map((k) => ({ keyword: k })) };
    }
    const endpoint = "https://api.dataforseo.com/v3/ai_optimization/ai_keyword_data/keywords_search_volume/live";
    const credentials = btoa(`${username}:${password}`);
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/json" },
      body: JSON.stringify([{ keywords, location_name: "United States", language_name: "English" }]),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      return { success: false, error: `DFS error: ${resp.status} ${resp.statusText} ${txt}` };
    }
    const data = await resp.json();
    const task = data?.tasks?.[0];
    const rawItems: any[] = task?.result?.[0]?.items || [];
    const mapped: DFSItem[] = rawItems
      .filter((i: any) => i && typeof i.keyword === 'string')
      .map((i: any) => ({
        keyword: i.keyword,
        volume: typeof i.ai_search_volume === 'number' ? i.ai_search_volume : i.search_volume,
        monthly: Array.isArray(i.ai_monthly_searches)
          ? i.ai_monthly_searches
              .filter((m: any) => m && typeof m.year === 'number' && typeof m.month === 'number' && typeof m.ai_search_volume === 'number')
              .map((m: any) => ({ year: m.year, month: m.month, volume: m.ai_search_volume }))
          : undefined,
      }));
    const have = new Set(mapped.map(i => i.keyword.toLowerCase()));
    for (const k of keywords) {
      if (!have.has(k.toLowerCase())) mapped.push({ keyword: k });
    }
    return { success: true, items: mapped, cost: task?.cost };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}
