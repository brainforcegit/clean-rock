import { v } from "convex/values";
import {
  mutation,
  query,
  internalQuery,
  httpAction,
} from "./_generated/server";
import { api } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  redditPlaybooksTableFields,
  redditMatchesTableFields,
  redditRepliesTableFields,
} from "./schema";
import { logAudit, logWarn } from "./utils/logger";

const COMPLETION_DEFAULT = "DONE";

const normalizeList = (items: string[] | undefined, opts?: { lowercase?: boolean }) => {
  if (!items) return [];
  const mapped = items
    .map((item) => item?.trim())
    .filter((item): item is string => !!item);
  const normalized = opts?.lowercase
    ? mapped.map((item) => item.toLowerCase())
    : mapped;
  return Array.from(new Set(normalized));
};

const normalizeTrigger = (trigger: string | undefined) => {
  const value = (trigger || COMPLETION_DEFAULT).trim();
  return value.length ? value.toUpperCase() : COMPLETION_DEFAULT;
};

export const listUserPlaybooks = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const playbooks = await ctx.db
      .query("redditPlaybooks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    const statusKeys: Doc<"redditMatches">["status"][] = [
      "pending",
      "responded",
      "completed",
    ];

    const results = await Promise.all(
      playbooks.map(async (playbook) => {
        const counts: Record<string, number> = {};
        await Promise.all(
          statusKeys.map(async (status) => {
            const matches = await ctx.db
              .query("redditMatches")
              .withIndex("by_playbook_status", (q) =>
                q.eq("playbookId", playbook._id).eq("status", status),
              )
              .collect();
            counts[status] = matches.length;
          }),
        );
        const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
        return {
          playbook,
          stats: {
            pending: counts.pending ?? 0,
            responded: counts.responded ?? 0,
            completed: counts.completed ?? 0,
            total,
          },
        };
      }),
    );

    return results;
  },
});

export const getPlaybook = query({
  args: { playbookId: v.id("redditPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      return null;
    }
    return playbook;
  },
});

// Internal: fetch without user check
export const getPlaybookInternal = internalQuery({
  args: { playbookId: v.id("redditPlaybooks") },
  handler: async (ctx, { playbookId }) => {
    return await ctx.db.get(playbookId);
  },
});

export const createPlaybook = mutation({
  args: {
    userId: redditPlaybooksTableFields.userId,
    name: redditPlaybooksTableFields.name,
    description: redditPlaybooksTableFields.description,
    includeSubreddits: redditPlaybooksTableFields.includeSubreddits,
    excludeSubreddits: redditPlaybooksTableFields.excludeSubreddits,
    keywords: redditPlaybooksTableFields.keywords,
    allowNsfw: redditPlaybooksTableFields.allowNsfw,
    status: redditPlaybooksTableFields.status,
    discordChannelId: redditPlaybooksTableFields.discordChannelId,
    discordWebhookUrl: redditPlaybooksTableFields.discordWebhookUrl,
    completionTrigger: redditPlaybooksTableFields.completionTrigger,
  },
  handler: async (ctx, args) => {
    const includeSubreddits = normalizeList(args.includeSubreddits, { lowercase: true });
    const excludeSubreddits = normalizeList(args.excludeSubreddits, { lowercase: true });
    const keywords = normalizeList(args.keywords);
    const completionTrigger = normalizeTrigger(args.completionTrigger);

    const now = Date.now();
    return await ctx.db.insert("redditPlaybooks", {
      userId: args.userId,
      name: args.name,
      description: args.description,
      includeSubreddits,
      excludeSubreddits,
      keywords,
      allowNsfw: args.allowNsfw,
      status: args.status,
      discordChannelId: args.discordChannelId,
      discordWebhookUrl: args.discordWebhookUrl,
      completionTrigger,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updatePlaybook = mutation({
  args: {
    playbookId: v.id("redditPlaybooks"),
    userId: v.id("users"),
    name: v.optional(redditPlaybooksTableFields.name),
    description: v.optional(redditPlaybooksTableFields.description),
    includeSubreddits: v.optional(redditPlaybooksTableFields.includeSubreddits),
    excludeSubreddits: v.optional(redditPlaybooksTableFields.excludeSubreddits),
    keywords: v.optional(redditPlaybooksTableFields.keywords),
    allowNsfw: v.optional(redditPlaybooksTableFields.allowNsfw),
    status: v.optional(redditPlaybooksTableFields.status),
    discordChannelId: v.optional(redditPlaybooksTableFields.discordChannelId),
    discordWebhookUrl: v.optional(redditPlaybooksTableFields.discordWebhookUrl),
    completionTrigger: v.optional(redditPlaybooksTableFields.completionTrigger),
  },
  handler: async (ctx, { playbookId, userId, ...updates }) => {
    const existing = await ctx.db.get(playbookId);
    if (!existing || existing.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    const patch: Partial<Doc<"redditPlaybooks">> = {};

    if (updates.name !== undefined) patch.name = updates.name;
    if (updates.description !== undefined) patch.description = updates.description;
    if (updates.includeSubreddits !== undefined) {
      patch.includeSubreddits = normalizeList(updates.includeSubreddits, { lowercase: true });
    }
    if (updates.excludeSubreddits !== undefined) {
      patch.excludeSubreddits = normalizeList(updates.excludeSubreddits, { lowercase: true });
    }
    if (updates.keywords !== undefined) {
      patch.keywords = normalizeList(updates.keywords);
    }
    if (updates.allowNsfw !== undefined) patch.allowNsfw = updates.allowNsfw;
    if (updates.status !== undefined) patch.status = updates.status;
    if (updates.discordChannelId !== undefined) patch.discordChannelId = updates.discordChannelId;
    if (updates.discordWebhookUrl !== undefined) patch.discordWebhookUrl = updates.discordWebhookUrl;
    if (updates.completionTrigger !== undefined) {
      patch.completionTrigger = normalizeTrigger(updates.completionTrigger);
    }

    await ctx.db.patch(playbookId, {
      ...patch,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const deletePlaybook = mutation({
  args: { playbookId: v.id("redditPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    const matches = await ctx.db
      .query("redditMatches")
      .withIndex("by_playbook", (q) => q.eq("playbookId", playbookId))
      .collect();

    for (const match of matches) {
      const replies = await ctx.db
        .query("redditReplies")
        .withIndex("by_match", (q) => q.eq("matchId", match._id))
        .collect();
      for (const reply of replies) {
        await ctx.db.delete(reply._id);
      }
      await ctx.db.delete(match._id);
    }

    await ctx.db.delete(playbookId);
    return { success: true };
  },
});

export const listMatches = query({
  args: {
    playbookId: v.id("redditPlaybooks"),
    userId: v.id("users"),
    status: v.optional(redditMatchesTableFields.status),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { playbookId, userId, status, limit }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      return [];
    }

    let queryBuilder = ctx.db
      .query("redditMatches")
      .withIndex("by_playbook", (q) => q.eq("playbookId", playbookId))
      .order("desc");

    if (status) {
      queryBuilder = ctx.db
        .query("redditMatches")
        .withIndex("by_playbook_status", (q) =>
          q.eq("playbookId", playbookId).eq("status", status),
        )
        .order("desc");
    }

    const matches = await queryBuilder.collect();
    return limit ? matches.slice(0, limit) : matches;
  },
});

export const getRepliesForMatch = query({
  args: { matchId: v.id("redditMatches"), userId: v.id("users") },
  handler: async (ctx, { matchId, userId }) => {
    const match = await ctx.db.get(matchId);
    if (!match || match.userId !== userId) {
      return [];
    }

    return await ctx.db
      .query("redditReplies")
      .withIndex("by_match", (q) => q.eq("matchId", matchId))
      .order("desc")
      .collect();
  },
});

export const recordMatch = mutation({
  args: {
    playbookId: v.id("redditPlaybooks"),
    redditId: redditMatchesTableFields.redditId,
    subreddit: redditMatchesTableFields.subreddit,
    kind: redditMatchesTableFields.kind,
    title: redditMatchesTableFields.title,
    body: redditMatchesTableFields.body,
    permalink: redditMatchesTableFields.permalink,
    matchedKeywords: redditMatchesTableFields.matchedKeywords,
    discordMessageId: redditMatchesTableFields.discordMessageId,
    discordChannelId: redditMatchesTableFields.discordChannelId,
  },
  handler: async (ctx, args) => {
    const playbook = await ctx.db.get(args.playbookId);
    if (!playbook) {
      throw new Error("Playbook not found");
    }

    const existing = await ctx.db
      .query("redditMatches")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .filter((q) => q.eq(q.field("playbookId"), args.playbookId))
      .first();

    const now = Date.now();
    const matchedKeywords = normalizeList(args.matchedKeywords);

    if (existing) {
      const mergedKeywords = Array.from(
        new Set([...(existing.matchedKeywords || []), ...matchedKeywords]),
      );
      await ctx.db.patch(existing._id, {
        title: args.title ?? existing.title,
        body: args.body ?? existing.body,
        matchedKeywords: mergedKeywords,
        discordMessageId: args.discordMessageId ?? existing.discordMessageId,
        discordChannelId: args.discordChannelId ?? existing.discordChannelId,
        lastUpdatedAt: now,
      });
      return existing._id;
    }

    return await ctx.db.insert("redditMatches", {
      userId: playbook.userId,
      playbookId: args.playbookId,
      redditId: args.redditId,
      subreddit: args.subreddit,
      kind: args.kind,
      title: args.title,
      body: args.body,
      permalink: args.permalink,
      matchedKeywords,
      discordMessageId: args.discordMessageId,
      discordChannelId: args.discordChannelId,
      status: "pending",
      firstSeenAt: now,
      lastUpdatedAt: now,
    });
  },
});

export const recordReply = mutation({
  args: {
    matchId: v.id("redditMatches"),
    discordMessageId: redditRepliesTableFields.discordMessageId,
    discordAuthorId: redditRepliesTableFields.discordAuthorId,
    discordAuthorName: redditRepliesTableFields.discordAuthorName,
    content: redditRepliesTableFields.content,
  },
  handler: async (ctx, args) => {
    const match = await ctx.db.get(args.matchId);
    if (!match) {
      throw new Error("Match not found");
    }

    const playbook = await ctx.db.get(match.playbookId);
    if (!playbook) {
      throw new Error("Playbook missing for match");
    }

    const completionTrigger = normalizeTrigger(playbook.completionTrigger);
    const normalizedContent = args.content.trim();
    const completionDetected =
      normalizedContent.toUpperCase() === completionTrigger;

    await ctx.db.insert("redditReplies", {
      userId: match.userId,
      playbookId: match.playbookId,
      matchId: match._id,
      discordMessageId: args.discordMessageId,
      discordAuthorId: args.discordAuthorId,
      discordAuthorName: args.discordAuthorName,
      content: normalizedContent,
      completionDetected,
      createdAt: Date.now(),
    });

    const nextStatus = completionDetected ? "completed" : "responded";
    if (match.status !== nextStatus) {
      await ctx.db.patch(match._id, {
        status: nextStatus,
        lastUpdatedAt: Date.now(),
      });
    } else {
      await ctx.db.patch(match._id, { lastUpdatedAt: Date.now() });
    }

    return { completionDetected };
  },
});

export const updateMatchStatus = mutation({
  args: {
    matchId: v.id("redditMatches"),
    userId: v.id("users"),
    status: redditMatchesTableFields.status,
  },
  handler: async (ctx, { matchId, userId, status }) => {
    const match = await ctx.db.get(matchId);
    if (!match || match.userId !== userId) {
      throw new Error("Match not found or access denied");
    }

    await ctx.db.patch(matchId, {
      status,
      lastUpdatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const listActivePlaybooks = internalQuery({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, { userId }) => {
    let queryBuilder = ctx.db
      .query("redditPlaybooks")
      .withIndex("by_status", (q) => q.eq("status", "active"));

    if (userId) {
      queryBuilder = queryBuilder.filter((q) => q.eq(q.field("userId"), userId));
    }

    return await queryBuilder.collect();
  },
});

const getSharedSecret = () => {
  const secret = process.env.REDDIT_AUTOMATION_SECRET;
  if (!secret) {
    logWarn("reddit.automation.secret.missing");
  }
  return secret;
};

export const ingestRedditEvent = httpAction(async (ctx, request) => {
  const secret = getSharedSecret();
  if (secret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  let body: any;
  try {
    body = await request.json();
  } catch (error) {
    logWarn("reddit.automation.invalid_json", undefined, {
      error: error instanceof Error ? error.message : "unknown",
    });
    return new Response("Invalid JSON", { status: 400 });
  }

  const type = body?.type;
  if (type === "match") {
    const input = body?.data;
    try {
      await ctx.runMutation(api.redditEngagement.recordMatch, {
        playbookId: input.playbookId,
        redditId: input.redditId,
        subreddit: input.subreddit,
        kind: input.kind,
        title: input.title ?? null,
        body: input.body ?? null,
        permalink: input.permalink,
        matchedKeywords: input.matchedKeywords ?? [],
        discordMessageId: input.discordMessageId ?? null,
        discordChannelId: input.discordChannelId ?? null,
      });
    } catch (error) {
      logWarn("reddit.automation.match_error", undefined, {
        playbookId: input?.playbookId,
        redditId: input?.redditId,
        error: error instanceof Error ? error.message : "unknown",
      });
      return new Response("Match ingestion failed", { status: 400 });
    }
    logAudit("reddit.automation.match_ingested", undefined, {
      playbookId: input?.playbookId,
      redditId: input?.redditId,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (type === "reply") {
    const input = body?.data;
    try {
      const result = await ctx.runMutation(api.redditEngagement.recordReply, {
        matchId: input.matchId,
        discordMessageId: input.discordMessageId,
        discordAuthorId: input.discordAuthorId ?? null,
        discordAuthorName: input.discordAuthorName ?? null,
        content: input.content,
      });
      logAudit("reddit.automation.reply_ingested", undefined, {
        matchId: input?.matchId,
        completion: result.completionDetected,
      });
    } catch (error) {
      logWarn("reddit.automation.reply_error", undefined, {
        matchId: input?.matchId,
        error: error instanceof Error ? error.message : "unknown",
      });
      return new Response("Reply ingestion failed", { status: 400 });
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response("Unsupported event type", { status: 400 });
});
