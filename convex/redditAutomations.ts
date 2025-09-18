import { v } from "convex/values";
import {
  mutation,
  query,
  internalQuery,
  httpAction,
  action,
} from "./_generated/server";
import { api, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  redditAutomationsPlaybooksTableFields,
  redditAutomationsMatchesTableFields,
  redditAutomationsRepliesTableFields,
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
      .query("redditAutomationsPlaybooks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    const statusKeys: Doc<"redditAutomationsMatches">["status"][] = [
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
              .query("redditAutomationsMatches")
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
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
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
  args: { playbookId: v.id("redditAutomationsPlaybooks") },
  handler: async (ctx, { playbookId }) => {
    return await ctx.db.get(playbookId);
  },
});

export const createPlaybook = mutation({
  args: {
    userId: redditAutomationsPlaybooksTableFields.userId,
    name: redditAutomationsPlaybooksTableFields.name,
    description: redditAutomationsPlaybooksTableFields.description,
    includeSubreddits: redditAutomationsPlaybooksTableFields.includeSubreddits,
    excludeSubreddits: redditAutomationsPlaybooksTableFields.excludeSubreddits,
    keywords: redditAutomationsPlaybooksTableFields.keywords,
    allowNsfw: redditAutomationsPlaybooksTableFields.allowNsfw,
    status: redditAutomationsPlaybooksTableFields.status,
    discordChannelId: redditAutomationsPlaybooksTableFields.discordChannelId,
    discordWebhookUrl: redditAutomationsPlaybooksTableFields.discordWebhookUrl,
    completionTrigger: redditAutomationsPlaybooksTableFields.completionTrigger,
  },
  handler: async (ctx, args) => {
    const includeSubreddits = normalizeList(args.includeSubreddits, { lowercase: true });
    const excludeSubreddits = normalizeList(args.excludeSubreddits, { lowercase: true });
    const keywords = normalizeList(args.keywords);
    const completionTrigger = normalizeTrigger(args.completionTrigger);

    const now = Date.now();
    return await ctx.db.insert("redditAutomationsPlaybooks", {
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
    playbookId: v.id("redditAutomationsPlaybooks"),
    userId: v.id("users"),
    name: v.optional(redditAutomationsPlaybooksTableFields.name),
    description: v.optional(redditAutomationsPlaybooksTableFields.description),
    includeSubreddits: v.optional(redditAutomationsPlaybooksTableFields.includeSubreddits),
    excludeSubreddits: v.optional(redditAutomationsPlaybooksTableFields.excludeSubreddits),
    keywords: v.optional(redditAutomationsPlaybooksTableFields.keywords),
    allowNsfw: v.optional(redditAutomationsPlaybooksTableFields.allowNsfw),
    status: v.optional(redditAutomationsPlaybooksTableFields.status),
    discordChannelId: v.optional(redditAutomationsPlaybooksTableFields.discordChannelId),
    discordWebhookUrl: v.optional(redditAutomationsPlaybooksTableFields.discordWebhookUrl),
    completionTrigger: v.optional(redditAutomationsPlaybooksTableFields.completionTrigger),
  },
  handler: async (ctx, { playbookId, userId, ...updates }) => {
    const existing = await ctx.db.get(playbookId);
    if (!existing || existing.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    const patch: Partial<Doc<"redditAutomationsPlaybooks">> = {};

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
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }

    const matches = await ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_playbook", (q) => q.eq("playbookId", playbookId))
      .collect();

    for (const match of matches) {
      const replies = await ctx.db
        .query("redditAutomationsReplies")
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
    playbookId: v.id("redditAutomationsPlaybooks"),
    userId: v.id("users"),
    status: v.optional(redditAutomationsMatchesTableFields.status),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { playbookId, userId, status, limit }) => {
    const playbook = await ctx.db.get(playbookId);
    if (!playbook || playbook.userId !== userId) {
      return [];
    }

    let queryBuilder = ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_playbook", (q) => q.eq("playbookId", playbookId))
      .order("desc");

    if (status) {
      queryBuilder = ctx.db
        .query("redditAutomationsMatches")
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
  args: { matchId: v.id("redditAutomationsMatches"), userId: v.id("users") },
  handler: async (ctx, { matchId, userId }) => {
    const match = await ctx.db.get(matchId);
    if (!match || match.userId !== userId) {
      return [];
    }

    return await ctx.db
      .query("redditAutomationsReplies")
      .withIndex("by_match", (q) => q.eq("matchId", matchId))
      .order("desc")
      .collect();
  },
});

export const recordMatch = mutation({
  args: {
    playbookId: v.id("redditAutomationsPlaybooks"),
    redditId: redditAutomationsMatchesTableFields.redditId,
    subreddit: redditAutomationsMatchesTableFields.subreddit,
    kind: redditAutomationsMatchesTableFields.kind,
    title: redditAutomationsMatchesTableFields.title,
    body: redditAutomationsMatchesTableFields.body,
    permalink: redditAutomationsMatchesTableFields.permalink,
    matchedKeywords: redditAutomationsMatchesTableFields.matchedKeywords,
    discordMessageId: redditAutomationsMatchesTableFields.discordMessageId,
    discordChannelId: redditAutomationsMatchesTableFields.discordChannelId,
    discordThreadId: redditAutomationsMatchesTableFields.discordThreadId,
    discordNotifiedAt: redditAutomationsMatchesTableFields.discordNotifiedAt,
    redditAuthor: redditAutomationsMatchesTableFields.redditAuthor,
    redditAuthorId: redditAutomationsMatchesTableFields.redditAuthorId,
    subredditId: redditAutomationsMatchesTableFields.subredditId,
    createdUtc: redditAutomationsMatchesTableFields.createdUtc,
    score: redditAutomationsMatchesTableFields.score,
    upvoteRatio: redditAutomationsMatchesTableFields.upvoteRatio,
    numComments: redditAutomationsMatchesTableFields.numComments,
    url: redditAutomationsMatchesTableFields.url,
    flairText: redditAutomationsMatchesTableFields.flairText,
    over18: redditAutomationsMatchesTableFields.over18,
    isSelf: redditAutomationsMatchesTableFields.isSelf,
    linkId: redditAutomationsMatchesTableFields.linkId,
    parentId: redditAutomationsMatchesTableFields.parentId,
    commentDepth: redditAutomationsMatchesTableFields.commentDepth,
    media: redditAutomationsMatchesTableFields.media,
    redditRaw: redditAutomationsMatchesTableFields.redditRaw,
  },
  handler: async (ctx, args) => {
    const playbook = await ctx.db.get(args.playbookId);
    if (!playbook) {
      throw new Error("Playbook not found");
    }

    const existing = await ctx.db
      .query("redditAutomationsMatches")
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
        discordThreadId: args.discordThreadId ?? existing.discordThreadId,
        discordNotifiedAt: args.discordNotifiedAt ?? existing.discordNotifiedAt,
        redditAuthor: args.redditAuthor ?? existing.redditAuthor,
        redditAuthorId: args.redditAuthorId ?? existing.redditAuthorId,
        subredditId: args.subredditId ?? existing.subredditId,
        createdUtc: args.createdUtc ?? existing.createdUtc,
        score: args.score ?? existing.score,
        upvoteRatio: args.upvoteRatio ?? existing.upvoteRatio,
        numComments: args.numComments ?? existing.numComments,
        url: args.url ?? existing.url,
        flairText: args.flairText ?? existing.flairText,
        over18: args.over18 ?? existing.over18,
        isSelf: args.isSelf ?? existing.isSelf,
        linkId: args.linkId ?? existing.linkId,
        parentId: args.parentId ?? existing.parentId,
        commentDepth: args.commentDepth ?? existing.commentDepth,
        media: args.media ?? existing.media,
        redditRaw: args.redditRaw ?? existing.redditRaw,
        lastUpdatedAt: now,
      });
      return { id: existing._id, created: false } as const;
    }

    const insertedId = await ctx.db.insert("redditAutomationsMatches", {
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
      discordThreadId: args.discordThreadId,
      discordNotifiedAt: args.discordNotifiedAt,
      redditAuthor: args.redditAuthor,
      redditAuthorId: args.redditAuthorId,
      subredditId: args.subredditId,
      createdUtc: args.createdUtc,
      score: args.score,
      upvoteRatio: args.upvoteRatio,
      numComments: args.numComments,
      url: args.url,
      flairText: args.flairText,
      over18: args.over18,
      isSelf: args.isSelf,
      linkId: args.linkId,
      parentId: args.parentId,
      commentDepth: args.commentDepth,
      media: args.media,
      redditRaw: args.redditRaw,
      status: "pending",
      replyCount: 0,
      firstSeenAt: now,
      lastUpdatedAt: now,
    });
    return { id: insertedId, created: true } as const;
  },
});

export const updateMatchDiscordMapping = mutation({
  args: {
    matchId: v.id("redditAutomationsMatches"),
    discordMessageId: v.string(),
    discordChannelId: v.string(),
    discordThreadId: v.optional(v.string()),
    notifiedAt: v.optional(v.number()),
  },
  handler: async (ctx, { matchId, discordMessageId, discordChannelId, discordThreadId, notifiedAt }) => {
    const match = await ctx.db.get(matchId);
    if (!match) throw new Error("Match not found");
    await ctx.db.patch(matchId, {
      discordMessageId,
      discordChannelId,
      discordThreadId: discordThreadId ?? match.discordThreadId,
      discordNotifiedAt: notifiedAt ?? match.discordNotifiedAt,
    });
    return { success: true };
  },
});

export const recordReply = mutation({
  args: {
    matchId: v.id("redditAutomationsMatches"),
    discordMessageId: redditAutomationsRepliesTableFields.discordMessageId,
    channelId: redditAutomationsRepliesTableFields.channelId,
    threadId: redditAutomationsRepliesTableFields.threadId,
    discordAuthorId: redditAutomationsRepliesTableFields.discordAuthorId,
    discordAuthorName: redditAutomationsRepliesTableFields.discordAuthorName,
    content: redditAutomationsRepliesTableFields.content,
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

    // Dedupe by discordMessageId for this match
    const existing = await ctx.db
      .query("redditAutomationsReplies")
      .withIndex("by_match", (q) => q.eq("matchId", match._id))
      .filter((q) => q.eq(q.field("discordMessageId"), args.discordMessageId))
      .first();
    if (existing) {
      return { completionDetected: existing.completionDetected } as const;
    }

    const completionTrigger = normalizeTrigger(playbook.completionTrigger);
    const normalizedContent = args.content.trim();
    const completionDetected =
      normalizedContent.toUpperCase() === completionTrigger;

    await ctx.db.insert("redditAutomationsReplies", {
      userId: match.userId,
      playbookId: match.playbookId,
      matchId: match._id,
      discordMessageId: args.discordMessageId,
      channelId: args.channelId,
      threadId: args.threadId,
      discordAuthorId: args.discordAuthorId,
      discordAuthorName: args.discordAuthorName,
      content: normalizedContent,
      completionDetected,
      createdAt: Date.now(),
    });

    const nextStatus = completionDetected ? "completed" : "responded";
    const now = Date.now();
    await ctx.db.patch(match._id, {
      status: nextStatus,
      lastUpdatedAt: now,
      firstReplyAt: match.firstReplyAt ?? now,
      lastReplyAt: now,
      replyCount: (match.replyCount ?? 0) + 1,
    });

    return { completionDetected };
  },
});

export const updateMatchStatus = mutation({
  args: {
    matchId: v.id("redditAutomationsMatches"),
    userId: v.id("users"),
    status: redditAutomationsMatchesTableFields.status,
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
      .query("redditAutomationsPlaybooks")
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
      await ctx.runMutation(api.redditAutomations.recordMatch, {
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
      const result = await ctx.runMutation(api.redditAutomations.recordReply, {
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

// Public action to trigger a one-off poll for a playbook (owner-only)
export const runPlaybookOncePublic = action({
  args: { playbookId: v.id("redditAutomationsPlaybooks"), userId: v.id("users") },
  handler: async (ctx, { playbookId, userId }) => {
    const playbook = await ctx.runQuery(internal.redditAutomations.getPlaybookInternal, { playbookId });
    if (!playbook || playbook.userId !== userId) {
      throw new Error("Playbook not found or access denied");
    }
    await ctx.runAction(internal.redditAutomationsPoller.runPlaybookPipelineOnce, { playbookId });
    return { ok: true } as const;
  },
});
