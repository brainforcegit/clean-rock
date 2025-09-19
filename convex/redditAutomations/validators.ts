import { v } from "convex/values";

export const highIntentKeywordValidator = v.object({
  original: v.string(),
  rewritten: v.string(),
  volume: v.optional(v.number()),
});

export const rankedKeywordValidator = v.object({
  keyword: v.string(),
  volume: v.optional(v.number()),
  position: v.optional(v.number()),
  landingUrl: v.optional(v.string()),
});

export const adsKeywordValidator = v.object({
  keyword: v.string(),
  volume: v.optional(v.number()),
  competition: v.optional(v.string()),
  cpc: v.optional(v.number()),
});

export const discoveryMatchValidator = v.object({
  keyword: v.optional(v.string()),
  originalKeyword: v.optional(v.string()),
  redditId: v.string(),
  subreddit: v.string(),
  title: v.string(),
  body: v.optional(v.string()),
  permalink: v.string(),
  url: v.string(),
  author: v.optional(v.string()),
  score: v.optional(v.number()),
  numComments: v.optional(v.number()),
  createdUtc: v.optional(v.number()),
  serpRank: v.optional(v.number()),
  serpTitle: v.optional(v.string()),
  serpSnippet: v.optional(v.string()),
  serpCheckUrl: v.optional(v.string()),
  topComments: v.optional(
    v.array(
      v.object({
        id: v.string(),
        author: v.optional(v.string()),
        body: v.string(),
        score: v.optional(v.number()),
        createdUtc: v.optional(v.number()),
        replies: v.optional(
          v.array(
            v.object({
              id: v.string(),
              author: v.optional(v.string()),
              body: v.string(),
              score: v.optional(v.number()),
              createdUtc: v.optional(v.number()),
            }),
          ),
        ),
      }),
    ),
  ),
  redditRaw: v.optional(v.string()),
});
