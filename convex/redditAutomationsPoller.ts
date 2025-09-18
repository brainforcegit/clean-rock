import { internalAction, internalQuery } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { logInfo, logWarn } from "./utils/logger";

type Playbook = Doc<"redditAutomationsPlaybooks">;

const pick = <T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> => {
  const out = {} as Pick<T, K>;
  for (const k of keys) (out[k] = obj[k]);
  return out;
};

const ensureArray = (v?: string[] | null) => (Array.isArray(v) ? v : []);

const compilePatterns = (keywords: string[]) => {
  return keywords
    .filter(Boolean)
    .map((kw) => {
      const trimmed = kw.trim();
      const src = /\s/.test(trimmed) ? trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : `\\b${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`;
      return new RegExp(src, "i");
    });
};

const anyMatch = (text: string, patterns: RegExp[]) => patterns.some((p) => p.test(text || ""));
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const findMatches = (text: string, keywords: string[]) =>
  keywords.filter((k) => new RegExp(/\s/.test(k) ? escapeRe(k) : `\\b${escapeRe(k)}\\b`, "i").test(text || ""));

function base64Encode(str: string): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  const bytes = new TextEncoder().encode(str);
  let output = "";
  let i = 0;
  while (i < bytes.length) {
    const a = bytes[i++];
    const b = i < bytes.length ? bytes[i++] : undefined;
    const c = i < bytes.length ? bytes[i++] : undefined;
    const b1 = a >> 2;
    const b2 = ((a & 0x03) << 4) | ((b !== undefined ? b : 0) >> 4);
    const b3 = b !== undefined ? (((b & 0x0f) << 2) | ((c !== undefined ? c : 0) >> 6)) : 64;
    const b4 = c !== undefined ? (c & 0x3f) : 64;
    output += chars[b1] + chars[b2] + chars[b3] + chars[b4];
  }
  return output;
}

async function getRedditToken(): Promise<string | null> {
  const cid = process.env.REDDIT_CLIENT_ID;
  const secret = process.env.REDDIT_CLIENT_SECRET;
  const ua = process.env.REDDIT_USER_AGENT || "trackings.ai-reddit/0.1";
  if (!cid || !secret) return null;
  const creds = base64Encode(`${cid}:${secret}`);
  const resp = await fetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${creds}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": ua,
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });
  if (!resp.ok) return null;
  const data = (await resp.json()) as any;
  return data?.access_token ?? null;
}

async function fetchSubredditItems(token: string, sub: string, kind: "posts" | "comments", limit = 25) {
  const ua = process.env.REDDIT_USER_AGENT || "trackings.ai-reddit/0.1";
  const base = "https://oauth.reddit.com";
  const path = kind === "posts" ? `/r/${sub}/new` : `/r/${sub}/comments`;
  const url = `${base}${path}?limit=${Math.min(Math.max(limit, 1), 100)}`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": ua },
  });
  if (!resp.ok) return [] as any[];
  const json = (await resp.json()) as any;
  const children = json?.data?.children || [];
  return children.map((c: any) => c.data).filter(Boolean);
}

async function notifyDiscordWebhook(webhookUrl: string, payload: { header: string; snippet: string; url: string }) {
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: `**${payload.header}**\n${payload.snippet}\n${payload.url}` }),
    });
  } catch (e) {
    // best-effort
  }
}

async function postDiscordBotMessage(channelId: string, content: string): Promise<{ id: string } | null> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return null;
  try {
    const resp = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content }),
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    return { id: String(json?.id) };
  } catch {
    return null;
  }
}

export const runPlaybookOnce = internalAction({
  args: { playbookId: v.id("redditAutomationsPlaybooks") },
  handler: async (ctx, { playbookId }) => {
    const playbook = await ctx.runQuery(internal.redditAutomations.getPlaybookInternal, {
      playbookId,
    });
    if (!playbook || playbook.status !== "active") return;

    const includes = ensureArray(playbook.includeSubreddits);
    const excludes = new Set((playbook.excludeSubreddits || []).map((s: string) => s.toLowerCase()));
    const keywords = ensureArray(playbook.keywords);
    if (!includes.length || !keywords.length) return;

    const token = await getRedditToken();
    if (!token) return;

    const patterns = compilePatterns(keywords);

    for (const rawSub of includes) {
      const sub = rawSub.trim();
      if (!sub || excludes.has(sub.toLowerCase())) continue;
      const [posts, comments] = await Promise.all([
        fetchSubredditItems(token, sub, "posts", 25),
        fetchSubredditItems(token, sub, "comments", 25),
      ]);

      const handleItem = async (item: any, kind: "post" | "comment") => {
        const title = kind === "post" ? item.title || "" : undefined;
        const body = kind === "post" ? item.selftext || "" : item.body || "";
        const text = `${title || ""}\n${body || ""}`.trim();
        if (!anyMatch(text, patterns)) return;
        const hits = findMatches(text, keywords);
        const permalink = item.permalink || `/r/${sub}/comments/${item.id}`;
        const redditId = item.id;

        const res = await ctx.runMutation(api.redditAutomations.recordMatch, {
          playbookId: playbook._id,
          redditId,
          subreddit: sub,
          kind,
          title: title === undefined || title === "" ? undefined : title,
          body: body === undefined || body === "" ? undefined : body,
          permalink,
          matchedKeywords: hits,
          discordMessageId: undefined,
          discordChannelId: undefined,
          redditAuthor: String(item.author || item.author_fullname || ""),
          redditAuthorId: String(item.author_fullname || ""),
          subredditId: String(item.subreddit_id || ""),
          createdUtc: typeof item.created_utc === "number" ? item.created_utc : undefined,
          score: typeof item.score === "number" ? item.score : undefined,
          upvoteRatio: typeof item.upvote_ratio === "number" ? item.upvote_ratio : undefined,
          numComments: typeof item.num_comments === "number" ? item.num_comments : undefined,
          url: typeof item.url === "string" ? item.url : undefined,
          flairText: typeof item.link_flair_text === "string" ? item.link_flair_text : undefined,
          over18: typeof item.over_18 === "boolean" ? item.over_18 : undefined,
          isSelf: typeof item.is_self === "boolean" ? item.is_self : undefined,
          linkId: typeof item.link_id === "string" ? item.link_id : undefined,
          parentId: typeof item.parent_id === "string" ? item.parent_id : undefined,
          commentDepth: typeof item.depth === "number" ? item.depth : undefined,
          media: item.media || item.preview ? JSON.stringify({ media: item.media, preview: item.preview }) : undefined,
          redditRaw: JSON.stringify(item),
        });

        // Only notify on first-time insert to avoid duplicate alerts
        if (!(res as any)?.created) return;

        const header = `[${kind.toUpperCase()}] r/${sub} | ${hits.join(", ")}`;
        const snippet = text.length <= 200 ? text : text.slice(0, 200) + "…";
        const alertText = `**${header}**\n${snippet}\nhttps://www.reddit.com${permalink}`;

        // Prefer bot posting (reply tracking), fallback to webhook
        const targetChannel = (playbook as any).discordChannelId || process.env.DISCORD_CHANNEL_ID_DEFAULT;
        if (targetChannel) {
          const sent = await postDiscordBotMessage(String(targetChannel), alertText);
          if (sent?.id) {
            // Save mapping for reply tracking using a mutation (actions can't write DB)
            await ctx.runMutation(api.redditAutomations.updateMatchDiscordMapping, {
              matchId: (res as any).id as Id<"redditAutomationsMatches">,
              discordMessageId: String(sent.id),
              discordChannelId: String(targetChannel),
              notifiedAt: Date.now(),
            });
          }
        } else {
          const webhook = process.env.DISCORD_WEBHOOK_URL;
          if (webhook) {
            await notifyDiscordWebhook(webhook, { header, snippet, url: `https://www.reddit.com${permalink}` });
            await ctx.runMutation(api.redditAutomations.updateMatchDiscordMapping, {
              matchId: (res as any).id as Id<"redditAutomationsMatches">,
              discordMessageId: String("webhook"),
              discordChannelId: String(targetChannel ?? "webhook"),
              notifiedAt: Date.now(),
            });
          }
        }
      };

      for (const p of posts) await handleItem(p, "post");
      for (const c of comments) await handleItem(c, "comment");
    }
  },
});

export const runAllActivePlaybooks = internalAction({
  args: {},
  handler: async (ctx) => {
    const active = await ctx.runQuery(internal.redditAutomations.listActivePlaybooks, { userId: undefined });
    logInfo("reddit.poller.active_count", undefined, { count: active.length });
    for (const pb of active) {
      await ctx.runAction(internal.redditAutomationsPoller.runPlaybookPipelineOnce, { playbookId: pb._id });
      // small spacing to be nice to APIs
      await new Promise((r) => setTimeout(r, 300));
    }
  },
});

export const pollDiscordReplies = internalAction({
  args: {},
  handler: async (ctx) => {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) return; // optional

    const candidates = await ctx.runQuery(internal.redditAutomationsPoller.listMatchesNeedingReplies, {});
    for (const item of candidates) {
      const { match, playbook } = item;
      if (!match.discordChannelId || !match.discordMessageId) continue;
      try {
        // 1) Scan parent channel for inline replies referencing the alert message
        const url = `https://discord.com/api/v10/channels/${match.discordChannelId}/messages?limit=50`;
        const resp = await fetch(url, { headers: { Authorization: `Bot ${token}` } });
        if (resp.ok) {
          const msgs = (await resp.json()) as any[];
          for (const m of msgs) {
            const ref = m?.message_reference?.message_id;
            if (ref && String(ref) === String(match.discordMessageId)) {
              const content = String(m.content || "");
              await ctx.runMutation(api.redditAutomations.recordReply, {
                matchId: match._id,
                discordMessageId: String(m.id),
                channelId: String(match.discordChannelId),
                threadId: undefined,
                discordAuthorId: String(m.author?.id || ""),
                discordAuthorName: String(m.author?.username || ""),
                content,
              });
            }
          }
        }

        // 2) If a thread was created from the alert message, scan messages inside that thread as well
        const parentUrl = `https://discord.com/api/v10/channels/${match.discordChannelId}/messages/${match.discordMessageId}`;
        const parentResp = await fetch(parentUrl, { headers: { Authorization: `Bot ${token}` } });
        if (parentResp.ok) {
          const parentMsg = (await parentResp.json()) as any;
          const threadId = parentMsg?.thread?.id;
          if (threadId) {
            const threadResp = await fetch(`https://discord.com/api/v10/channels/${threadId}/messages?limit=50`, {
              headers: { Authorization: `Bot ${token}` },
            });
            if (threadResp.ok) {
              const tmsgs = (await threadResp.json()) as any[];
              // Persist discovered threadId on the match for convenience
              await ctx.runMutation(api.redditAutomations.updateMatchDiscordMapping, {
                matchId: match._id,
                discordMessageId: match.discordMessageId!,
                discordChannelId: match.discordChannelId!,
                discordThreadId: String(threadId),
              });
              for (const m of tmsgs) {
                // Skip if somehow the starter message shows up; dedupe in mutation will also protect
                if (String(m.id) === String(match.discordMessageId)) continue;
                const content = String(m.content || "");
                await ctx.runMutation(api.redditAutomations.recordReply, {
                  matchId: match._id,
                  discordMessageId: String(m.id),
                  channelId: String(threadId),
                  threadId: String(threadId),
                  discordAuthorId: String(m.author?.id || ""),
                  discordAuthorName: String(m.author?.username || ""),
                  content,
                });
              }
            }
          }
        }
      } catch (e) {
        logWarn("discord.poll.error", undefined, { matchId: match._id });
      }
      await new Promise((r) => setTimeout(r, 300));
    }
  },
});

export const listMatchesNeedingReplies = internalQuery({
  args: {},
  handler: async (ctx) => {
    const playbooks = await ctx.db
      .query("redditAutomationsPlaybooks")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();

    const items: { match: Doc<"redditAutomationsMatches">; playbook: Doc<"redditAutomationsPlaybooks"> }[] = [];
    for (const pb of playbooks) {
      const pending = await ctx.db
        .query("redditAutomationsMatches")
        .withIndex("by_playbook_status", (q) => q.eq("playbookId", pb._id).eq("status", "pending"))
        .collect();
      const responded = await ctx.db
        .query("redditAutomationsMatches")
        .withIndex("by_playbook_status", (q) => q.eq("playbookId", pb._id).eq("status", "responded"))
        .collect();
      for (const m of [...pending, ...responded]) {
        if (m.discordMessageId && m.discordChannelId) items.push({ match: m, playbook: pb });
      }
    }
    return items;
  },
});

export const listMatchesNeedingRepliesForPlaybook = internalQuery({
  args: { playbookId: v.id("redditAutomationsPlaybooks") },
  handler: async (ctx, { playbookId }) => {
    const pb = await ctx.db.get(playbookId);
    if (!pb) return [] as { match: Doc<"redditAutomationsMatches">; playbook: Doc<"redditAutomationsPlaybooks"> }[];

    const pending = await ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_playbook_status", (q) => q.eq("playbookId", playbookId).eq("status", "pending"))
      .collect();
    const responded = await ctx.db
      .query("redditAutomationsMatches")
      .withIndex("by_playbook_status", (q) => q.eq("playbookId", playbookId).eq("status", "responded"))
      .collect();
    const items: { match: Doc<"redditAutomationsMatches">; playbook: Doc<"redditAutomationsPlaybooks"> }[] = [];
    for (const m of [...pending, ...responded]) {
      if (m.discordMessageId && m.discordChannelId) items.push({ match: m, playbook: pb });
    }
    return items;
  },
});

export const pollDiscordRepliesForPlaybook = internalAction({
  args: { playbookId: v.id("redditAutomationsPlaybooks") },
  handler: async (ctx, { playbookId }) => {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) return;
    const candidates = await ctx.runQuery(internal.redditAutomationsPoller.listMatchesNeedingRepliesForPlaybook, { playbookId });
    for (const item of candidates) {
      const { match } = item;
      if (!match.discordChannelId || !match.discordMessageId) continue;
      try {
        // Inline replies
        const url = `https://discord.com/api/v10/channels/${match.discordChannelId}/messages?limit=50`;
        const resp = await fetch(url, { headers: { Authorization: `Bot ${token}` } });
        if (resp.ok) {
          const msgs = (await resp.json()) as any[];
          for (const m of msgs) {
            const ref = m?.message_reference?.message_id;
            if (ref && String(ref) === String(match.discordMessageId)) {
              const content = String(m.content || "");
              await ctx.runMutation(api.redditAutomations.recordReply, {
                matchId: match._id,
                discordMessageId: String(m.id),
                discordAuthorId: String(m.author?.id || ""),
                discordAuthorName: String(m.author?.username || ""),
                content,
              });
            }
          }
        }
        // Thread replies
        const parentUrl = `https://discord.com/api/v10/channels/${match.discordChannelId}/messages/${match.discordMessageId}`;
        const parentResp = await fetch(parentUrl, { headers: { Authorization: `Bot ${token}` } });
        if (parentResp.ok) {
          const parentMsg = (await parentResp.json()) as any;
          const threadId = parentMsg?.thread?.id;
          if (threadId) {
            const threadResp = await fetch(`https://discord.com/api/v10/channels/${threadId}/messages?limit=50`, {
              headers: { Authorization: `Bot ${token}` },
            });
            if (threadResp.ok) {
              const tmsgs = (await threadResp.json()) as any[];
              for (const m of tmsgs) {
                if (String(m.id) === String(match.discordMessageId)) continue;
                const content = String(m.content || "");
                await ctx.runMutation(api.redditAutomations.recordReply, {
                  matchId: match._id,
                  discordMessageId: String(m.id),
                  discordAuthorId: String(m.author?.id || ""),
                  discordAuthorName: String(m.author?.username || ""),
                  content,
                });
              }
            }
          }
        }
      } catch (e) {
        logWarn("discord.poll.error", undefined, { matchId: match._id });
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  },
});

export const runPlaybookPipelineOnce = internalAction({
  args: { playbookId: v.id("redditAutomationsPlaybooks") },
  handler: async (ctx, { playbookId }) => {
    await ctx.runAction(internal.redditAutomationsPoller.runPlaybookOnce, { playbookId });
    await ctx.runAction(internal.redditAutomationsPoller.pollDiscordRepliesForPlaybook, { playbookId });
  },
});
