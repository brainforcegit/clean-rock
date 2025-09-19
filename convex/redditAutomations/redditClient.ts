import type { Doc } from "../_generated/dataModel";
import {
  MAX_TOP_LEVEL_COMMENTS,
  REDDIT_BASE_URL,
  REDDIT_OAUTH_URL,
} from "./constants";
import { redditBasicAuthHeader, REDDIT_USER_AGENT } from "./env";

export type HydratedRedditThread = {
  redditId: string;
  subreddit: string;
  title: string;
  body: string;
  permalink: string;
  url: string;
  author?: string;
  score?: number;
  numComments?: number;
  createdUtc?: number;
  raw: string;
  topComments: Doc<"redditAutomationsMatches">["topComments"];
};

export async function getRedditAccessToken(): Promise<string> {
  const response = await fetch(REDDIT_OAUTH_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${redditBasicAuthHeader()}`,
      "User-Agent": REDDIT_USER_AGENT,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "<no body>");
    throw new Error(`Reddit OAuth failed: ${response.status} ${response.statusText} — ${text}`);
  }

  const json = (await response.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("Reddit OAuth did not return an access token");
  return json.access_token;
}

export async function hydrateRedditThread(token: string, url: string) {
  const redditId = extractRedditId(url);
  if (!redditId) return null;

  const response = await fetch(`${REDDIT_BASE_URL}/comments/${redditId}.json`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "User-Agent": REDDIT_USER_AGENT,
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "<no body>");
    throw new Error(
      `Reddit comments fetch failed: ${response.status} ${response.statusText} — ${text}`,
    );
  }

  const data = (await response.json()) as any[];
  const postData = data?.[0]?.data?.children?.[0]?.data;
  if (!postData) return null;

  const comments = data?.[1]?.data?.children ?? [];
  const topComments = extractTopComments(comments);

  const body = postData.selftext ?? postData.body ?? "";
  const permalink = postData.permalink
    ? `https://www.reddit.com${postData.permalink}`
    : buildRedditPermalink(url);

  return {
    redditId,
    subreddit: postData.subreddit ?? "",
    title: postData.title ?? postData.link_title ?? "",
    body,
    permalink,
    url: permalink,
    author: postData.author ?? undefined,
    score: typeof postData.score === "number" ? postData.score : undefined,
    numComments:
      typeof postData.num_comments === "number" ? postData.num_comments : undefined,
    createdUtc:
      typeof postData.created_utc === "number" ? postData.created_utc : undefined,
    raw: JSON.stringify(postData).slice(0, 50000),
    topComments,
  } satisfies HydratedRedditThread;
}

function extractTopComments(children: any[]): Doc<"redditAutomationsMatches">["topComments"] {
  const items: Doc<"redditAutomationsMatches">["topComments"] = [];

  for (const child of children) {
    if (child.kind !== "t1") continue;
    const data = child.data;
    if (!data) continue;
    items.push({
      id: data.id,
      author: data.author ?? undefined,
      body: data.body ?? "",
      score: typeof data.score === "number" ? data.score : undefined,
      createdUtc: typeof data.created_utc === "number" ? data.created_utc : undefined,
      replies: extractReplies(data.replies),
    });
    if (items.length >= MAX_TOP_LEVEL_COMMENTS) break;
  }

  return items;
}

function extractReplies(replies: any): Doc<"redditAutomationsMatches">["topComments"] | undefined {
  if (!replies || typeof replies !== "object") return undefined;
  const children = replies.data?.children ?? [];
  const result: NonNullable<Doc<"redditAutomationsMatches">["topComments"]> = [];

  for (const child of children) {
    if (child.kind !== "t1") continue;
    const data = child.data;
    if (!data) continue;
    result.push({
      id: data.id,
      author: data.author ?? undefined,
      body: data.body ?? "",
      score: typeof data.score === "number" ? data.score : undefined,
      createdUtc: typeof data.created_utc === "number" ? data.created_utc : undefined,
    });
  }

  return result.length ? result : undefined;
}

function extractRedditId(url: string) {
  const match = url.match(/\/comments\/([a-z0-9]+)\//i);
  return match ? match[1] : undefined;
}

function buildRedditPermalink(url: string) {
  const match = url.match(/(\/r\/[^?#]+\/comments\/[^?#]+)/i);
  return match ? `https://www.reddit.com${match[1]}` : url;
}
