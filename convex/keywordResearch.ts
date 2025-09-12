import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation, internalQuery } from "./_generated/server";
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

// Clear all keyword research sessions (and their results) for a user
export const clearUserHistory = mutation({
  args: { userId: keywordResearchSessionsTableFields.userId },
  handler: async (ctx, { userId }) => {
    const sessions = await ctx.db
      .query("keywordResearchSessions")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();

    for (const s of sessions) {
      const results = await ctx.db
        .query("keywordResearchResults")
        .withIndex("by_session", (q) => q.eq("sessionId", s._id))
        .collect();
      for (const r of results) {
        await ctx.db.delete(r._id);
      }
      await ctx.db.delete(s._id);
    }

    return { ok: true, deletedSessions: sessions.length };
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
        // Also fetch Google Ads volumes
        const google = await callGoogleAdsVolume(keywords);
        if (!google.success) {
          // Non-fatal: proceed with AI results only
          console.warn('Google Ads volume fetch failed:', google.error);
        }

        // Merge by keyword
        const merged = items.map(it => {
          const g = (google.items || []).find(x => x.keyword.toLowerCase() === it.keyword.toLowerCase());
          return {
            keyword: it.keyword,
            volume: it.volume,
            monthly: it.monthly,
            googleVolume: g?.googleVolume,
            googleMonthly: g?.googleMonthly,
            googleDifficulty: g?.googleDifficulty,
          };
        });
        // Include any google-only keywords
        for (const g of (google.items || [])) {
          if (!merged.find(m => m.keyword.toLowerCase() === g.keyword.toLowerCase())) {
            merged.push({ keyword: g.keyword, volume: undefined, monthly: undefined, googleVolume: g.googleVolume, googleMonthly: g.googleMonthly, googleDifficulty: g.googleDifficulty });
          }
        }

        const totalCost = (cost || 0) + (google.cost || 0);
        await ctx.runMutation(internalApi.keywordResearch.saveResults, { sessionId, userId, items: merged as any, cost: totalCost });
        // Deduct credits only for successfully populated keywords
        const successCount = merged.filter(m => typeof m.volume === 'number' || typeof m.googleVolume === 'number').length;
        if (successCount > 0) {
          await ctx.runMutation(internalApi.keywordResearch.deductCredits, { userId, keywordsCount: successCount, perKeyword: CREDITS_PER_KEYWORD });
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

// Explore related keywords for a session and append results
export const processRelated = internalAction({
  args: {
    sessionId: v.id("keywordResearchSessions"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { sessionId, userId, limit }) => {
    const session = await ctx.runQuery(internalApi.keywordResearch._getSession, { sessionId });
    const baseKeywords = session?.keywords || [];
    if (baseKeywords.length === 0) return;

    const target = limit || 10;
    const suggestions = await callGoogleKeywordsForKeywords(baseKeywords, target * 5);
    if (!suggestions.success || !suggestions.items || suggestions.items.length === 0) return;

    // Build existing set (lowercase) to avoid duplicates and base repeats
    const existingKeywords = await ctx.runQuery(internalApi.keywordResearch._listSessionKeywords, { sessionId });
    const existingSet = new Set(existingKeywords.map(k => k.toLowerCase()));
    const baseSet = new Set(baseKeywords.map(k => k.toLowerCase()));

    // Normalize, dedupe suggestions, exclude existing and base; then keep first `target`
    const related = Array.from(
      new Set(
        suggestions.items
          .map(i => (i.keyword || '').trim())
          .filter(k => k)
      )
    )
      .filter(k => !existingSet.has(k.toLowerCase()))
      .filter(k => !baseSet.has(k.toLowerCase()))
      .slice(0, target);
    if (related.length === 0) return;
    const ai = await callDFSKeywordVolume(related);
    const google = await callGoogleAdsVolume(related);

    const merged = (ai.items || []).map(it => {
      const g = (google.items || []).find(x => x.keyword.toLowerCase() === it.keyword.toLowerCase());
      return {
        keyword: it.keyword,
        volume: it.volume,
        monthly: it.monthly,
        googleVolume: g?.googleVolume,
        googleMonthly: g?.googleMonthly,
        googleDifficulty: g?.googleDifficulty,
      };
    });
    for (const g of (google.items || [])) {
      if (!merged.find(m => m.keyword.toLowerCase() === g.keyword.toLowerCase())) {
        merged.push({ keyword: g.keyword, volume: undefined, monthly: undefined, googleVolume: g.googleVolume, googleMonthly: g.googleMonthly, googleDifficulty: g.googleDifficulty });
      }
    }
    // Filter out any items already present in this session to avoid duplicates
    const uniqueMerged = merged.filter(m => !existingSet.has(m.keyword.toLowerCase()));

    // Also dedupe within this batch by keyword case-insensitively
    const seen = new Set<string>();
    const uniqueFinal = uniqueMerged.filter(m => {
      const key = m.keyword.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const totalCost = (ai.cost || 0) + (google.cost || 0) + (suggestions.cost || 0);
    await ctx.runMutation(internalApi.keywordResearch.saveResults, { sessionId, userId, items: uniqueFinal as any, cost: totalCost, isRelated: true });
    // Deduct credits only for successfully populated unique suggestions
    const successRelatedCount = uniqueFinal.filter(m => typeof m.volume === 'number' || typeof m.googleVolume === 'number').length;
    if (successRelatedCount > 0) {
      await ctx.runMutation(internalApi.keywordResearch.deductCredits, { userId, keywordsCount: successRelatedCount, perKeyword: CREDITS_PER_KEYWORD });
    }
  },
});

// Public action to trigger processing related keywords from the client
export const exploreRelated = action({
  args: {
    sessionId: v.id("keywordResearchSessions"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { sessionId, userId, limit }) => {
    await ctx.runAction(internalApi.keywordResearch.processRelated, { sessionId, userId, limit: limit || 10 });
    return { ok: true };
  }
});

// Edit session keywords: add/remove and (re)scan added ones
export const editSessionKeywords = action({
  args: {
    sessionId: v.id("keywordResearchSessions"),
    userId: v.id("users"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { sessionId, userId, keywords }) => {
    await ctx.runAction(internalApi.keywordResearch.updateSessionKeywords, { sessionId, userId, keywords });
    return { ok: true };
  }
});

export const updateSessionStatus = internalMutation({
    args: { sessionId: v.id("keywordResearchSessions"), status: keywordResearchSessionsTableFields.status },
    handler: async (ctx, { sessionId, status }) => {
      await ctx.db.patch(sessionId, { status });
    },
  });

// Internal: update session keywords and process differences
export const updateSessionKeywords = internalAction({
  args: {
    sessionId: v.id("keywordResearchSessions"),
    userId: v.id("users"),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, { sessionId, userId, keywords }) => {
    const session = await ctx.runQuery(internalApi.keywordResearch._getSession, { sessionId });
    if (!session) return;
    const current = (session.keywords || []).map((k: string) => k.trim()).filter(Boolean);
    // Normalize case-insensitive sets
    const curSet = new Set(current.map(k => k.toLowerCase()));
    const nextUnique = Array.from(new Set(keywords.map(k => k.trim()).filter(Boolean)));
    const nextSet = new Set(nextUnique.map(k => k.toLowerCase()));

    const toAdd = nextUnique.filter(k => !curSet.has(k.toLowerCase()));
    const toRemove = current.filter(k => !nextSet.has(k.toLowerCase()));

    // Remove results for removed keywords
    if (toRemove.length > 0) {
      await ctx.runMutation(internalApi.keywordResearch._deleteResultsForKeywords, { sessionId, keywords: toRemove });
    }

    // Scan newly added keywords
    if (toAdd.length > 0) {
      const ai = await callDFSKeywordVolume(toAdd);
      const google = await callGoogleAdsVolume(toAdd);
      const merged = (ai.items || []).map(it => {
        const g = (google.items || []).find(x => x.keyword.toLowerCase() === it.keyword.toLowerCase());
        return {
          keyword: it.keyword,
          volume: it.volume,
          monthly: it.monthly,
          googleVolume: g?.googleVolume,
          googleMonthly: g?.googleMonthly,
          googleDifficulty: g?.googleDifficulty,
        };
      });
      for (const g of (google.items || [])) {
        if (!merged.find(m => m.keyword.toLowerCase() === g.keyword.toLowerCase())) {
          merged.push({ keyword: g.keyword, volume: undefined, monthly: undefined, googleVolume: g.googleVolume, googleMonthly: g.googleMonthly, googleDifficulty: g.googleDifficulty });
        }
      }
      const totalCost = (ai.cost || 0) + (google.cost || 0);
      await ctx.runMutation(internalApi.keywordResearch.saveResults, { sessionId, userId, items: merged as any, cost: totalCost, isRelated: false });
      const successCount = merged.filter(m => typeof m.volume === 'number' || typeof m.googleVolume === 'number').length;
      if (successCount > 0) {
        await ctx.runMutation(internalApi.keywordResearch.deductCredits, { userId, keywordsCount: successCount, perKeyword: CREDITS_PER_KEYWORD });
      }
    }

    // Patch session keywords to new set via internal mutation for DB access
    await ctx.runMutation(internalApi.keywordResearch._setSessionKeywords, { sessionId, keywords: nextUnique });
  }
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
        googleVolume: v.optional(v.number()),
        googleMonthly: v.optional(
          v.array(v.object({ year: v.number(), month: v.number(), volume: v.number() }))
        ),
        googleDifficulty: v.optional(v.number()),
      })
    ),
    cost: v.optional(v.number()),
    isRelated: v.optional(v.boolean()),
  },
  handler: async (ctx, { sessionId, userId, items, cost, isRelated }) => {
    const now = Date.now();
    for (const it of items) {
      await ctx.db.insert("keywordResearchResults", {
        userId,
        sessionId,
        keyword: it.keyword,
        searchVolume: it.volume,
        aiMonthly: it.monthly,
        googleVolume: it.googleVolume,
        googleMonthly: it.googleMonthly,
        googleDifficulty: it.googleDifficulty,
        cost,
        isRelated: !!isRelated,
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
type GoogleItem = { keyword: string; googleVolume?: number; googleMonthly?: { year: number; month: number; volume: number }[]; googleDifficulty?: number };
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

// Google Ads Search Volume API
async function callGoogleAdsVolume(keywords: string[]): Promise<{ success: boolean; items?: GoogleItem[]; error?: string; cost?: number }> {
  try {
    const username = process.env.DATAFORSEO_USERNAME;
    const password = process.env.DATAFORSEO_PASSWORD;
    if (!username || !password) {
      return { success: true, items: keywords.map((k) => ({ keyword: k })) };
    }
    const endpoint = "https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live";
    const credentials = btoa(`${username}:${password}`);
    const body = [{ keywords, location_code: 2840, language_code: "en" }];
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      return { success: false, error: `DFS Google Ads error: ${resp.status} ${resp.statusText} ${txt}` };
    }
    const data = await resp.json();
    const task = data?.tasks?.[0];
    const rawItems: any[] = task?.result?.[0]?.items || task?.result || [];
    const items: GoogleItem[] = rawItems
      .filter((i: any) => i && typeof i.keyword === 'string')
      .map((i: any) => ({
        keyword: i.keyword,
        googleVolume: typeof i.search_volume === 'number' ? i.search_volume : undefined,
        googleDifficulty: typeof i.competition_index === 'number' ? i.competition_index : undefined,
        googleMonthly: Array.isArray(i.monthly_searches)
          ? i.monthly_searches
              .filter((m: any) => m && typeof m.year === 'number' && typeof m.month === 'number' && typeof m.search_volume === 'number')
              .map((m: any) => ({ year: m.year, month: m.month, volume: m.search_volume }))
          : undefined,
      }));
    const have = new Set(items.map(i => i.keyword.toLowerCase()));
    for (const k of keywords) {
      if (!have.has(k.toLowerCase())) items.push({ keyword: k });
    }
    return { success: true, items, cost: task?.cost };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}

// Google Ads related keywords
async function callGoogleKeywordsForKeywords(keywords: string[], limit: number): Promise<{ success: boolean; items?: { keyword: string }[]; error?: string; cost?: number }> {
  try {
    const username = process.env.DATAFORSEO_USERNAME;
    const password = process.env.DATAFORSEO_PASSWORD;
    if (!username || !password) {
      return { success: true, items: [] };
    }
    const endpoint = 'https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live';
    const credentials = btoa(`${username}:${password}`);
    const body = [{ keywords, location_code: 2840, language_code: 'en', limit }];
    const resp = await fetch(endpoint, { method: 'POST', headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      return { success: false, error: `DFS keywords_for_keywords error: ${resp.status} ${resp.statusText} ${txt}` };
    }
    const data = await resp.json();
    const task = data?.tasks?.[0];
    const items: any[] = task?.result || [];
    const mapped = items.map(i => ({ keyword: i.keyword })).filter(i => i.keyword);
    return { success: true, items: mapped, cost: task?.cost };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Unknown error' };
  }
}

// Internal helper query to get session
export const _getSession = internalQuery({
  args: { sessionId: v.id('keywordResearchSessions') },
  handler: async (ctx, { sessionId }) => {
    return await ctx.db.get(sessionId);
  },
});

// Internal: list existing keywords for a session
export const _listSessionKeywords = internalQuery({
  args: { sessionId: v.id('keywordResearchSessions') },
  handler: async (ctx, { sessionId }) => {
    const items = await ctx.db.query('keywordResearchResults').withIndex('by_session', q => q.eq('sessionId', sessionId)).collect();
    return items.map(i => i.keyword);
  }
});

export const _deleteResultsForKeywords = internalMutation({
  args: { sessionId: v.id('keywordResearchSessions'), keywords: v.array(v.string()) },
  handler: async (ctx, { sessionId, keywords }) => {
    const set = new Set(keywords.map(k => k.toLowerCase()));
    const items = await ctx.db.query('keywordResearchResults').withIndex('by_session', q => q.eq('sessionId', sessionId)).collect();
    for (const it of items) {
      if (set.has((it.keyword || '').toLowerCase())) {
        await ctx.db.delete(it._id);
      }
    }
  }
});

export const _setSessionKeywords = internalMutation({
  args: { sessionId: v.id('keywordResearchSessions'), keywords: v.array(v.string()) },
  handler: async (ctx, { sessionId, keywords }) => {
    await ctx.db.patch(sessionId, { keywords });
  }
});
