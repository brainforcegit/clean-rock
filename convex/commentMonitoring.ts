/**
 * Reddit Comment Monitoring System
 *
 * Independently verifies published comments via Reddit API:
 * - Detects comment removals
 * - Tracks rank position changes
 * - Tracks upvote score changes
 * - Works for both BuyUpvotes and CrowdReply comments
 * - Supports thread-level comments and comment replies
 */

import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

// ==================== REDDIT API HELPERS ====================

/**
 * Get Reddit API access token using client credentials
 */
async function getRedditAccessToken(): Promise<string> {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  if (!clientId || !clientSecret) {
    throw new Error('Reddit API credentials not configured');
  }

  const credentials = btoa(`${clientId}:${clientSecret}`);

  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'User-Agent': userAgent,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Reddit token request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

/**
 * Fetch ALL comments from a Reddit thread
 */
async function fetchAllRedditComments(redditThreadId: string, token: string): Promise<any[]> {
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  const response = await fetch(
    `https://oauth.reddit.com/comments/${redditThreadId}.json?depth=10&limit=500&showmore=true&sort=top`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'User-Agent': userAgent,
      },
    }
  );

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("Reddit rate limit exceeded. Please wait a few minutes and try again.");
    }
    if (response.status === 503 || response.status === 502) {
      throw new Error("Reddit is temporarily unavailable. Your request will be retried automatically.");
    }
    if (response.status === 404) {
      throw new Error("Reddit thread not found. It may have been deleted.");
    }
    throw new Error(`Unable to fetch comments from Reddit. Please try again later. (Status: ${response.status})`);
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length < 2) {
    return [];
  }

  const commentsListing = data[1];
  const allComments: any[] = [];

  // Recursively parse all comments
  function parseCommentTree(commentItem: any, depth: number) {
    if (!commentItem || commentItem.kind !== 't1' || !commentItem.data) {
      return;
    }

    const commentData = commentItem.data;

    // Skip deleted/removed comments
    if (commentData.body === '[deleted]' || commentData.body === '[removed]') {
      return;
    }

    allComments.push({
      redditId: commentData.id,
      parentId: commentData.parent_id || null,
      linkId: commentData.link_id || '',
      body: commentData.body || '',
      bodyHtml: commentData.body_html || '',
      author: commentData.author || '',
      authorFullname: commentData.author_fullname || '',
      score: commentData.score || 0,
      ups: commentData.ups || 0,
      downs: commentData.downs || 0,
      controversiality: commentData.controversiality || 0,
      depth: depth,
      isSubmitter: commentData.is_submitter || false,
      isEdited: !!commentData.edited,
      isRemoved: commentData.body === '[removed]',
      isStickied: commentData.stickied || false,
      created: (commentData.created_utc || 0) * 1000,
    });

    // Recursively parse replies
    const replies = commentData.replies?.data?.children || [];
    replies.forEach((reply: any) => {
      parseCommentTree(reply, depth + 1);
    });
  }

  const commentChildren = commentsListing?.data?.children || [];
  commentChildren.forEach((commentItem: any) => {
    parseCommentTree(commentItem, 0);
  });

  return allComments;
}

/**
 * Normalize text for matching (remove extra whitespace, normalize line breaks)
 */
function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, '\n') // Normalize line breaks
    .replace(/\s+/g, ' ') // Collapse whitespace
    .trim();
}

/**
 * Find our comment in Reddit API response using multiple strategies
 */
function findOurComment(
  allComments: any[],
  redditCommentId: string | undefined,
  submittedCommentText: string | undefined
): any | null {
  // Strategy 1: Match by Reddit comment ID (CrowdReply provides this)
  if (redditCommentId) {
    const byId = allComments.find(c => c.redditId === redditCommentId);
    if (byId) {
      console.log('[Comment Monitoring] Found comment by Reddit ID:', redditCommentId);
      return byId;
    }
  }

  // Strategy 2: Match by exact text (BuyUpvotes)
  if (submittedCommentText) {
    const exactMatch = allComments.find(c => c.body === submittedCommentText);
    if (exactMatch) {
      console.log('[Comment Monitoring] Found comment by exact text match');
      return exactMatch;
    }

    // Strategy 3: Match by trimmed text
    const trimmedMatch = allComments.find(c => c.body.trim() === submittedCommentText.trim());
    if (trimmedMatch) {
      console.log('[Comment Monitoring] Found comment by trimmed text match');
      return trimmedMatch;
    }

    // Strategy 4: Match by normalized text (remove all extra whitespace)
    const normalizedSubmittedText = normalizeText(submittedCommentText);
    const normalizedMatch = allComments.find(c => normalizeText(c.body) === normalizedSubmittedText);
    if (normalizedMatch) {
      console.log('[Comment Monitoring] Found comment by normalized text match');
      return normalizedMatch;
    }
  }

  console.log('[Comment Monitoring] Comment not found (likely removed)');
  return null;
}

/**
 * Calculate rank position for top-level comments
 */
function calculateRank(ourComment: any, allComments: any[]): number {
  // Only rank top-level comments (depth 0)
  const topLevelComments = allComments.filter(c => c.depth === 0);

  // Sort by score (descending)
  const sorted = topLevelComments.sort((a, b) => b.score - a.score);

  // Find position (1-indexed)
  const index = sorted.findIndex(c => c.redditId === ourComment.redditId);
  return index === -1 ? 0 : index + 1;
}

/**
 * Get the top comment's score from all comments
 */
function getTopCommentScore(allComments: any[]): number {
  // Only consider top-level comments (depth 0)
  const topLevelComments = allComments.filter(c => c.depth === 0);

  if (topLevelComments.length === 0) return 0;

  // Find highest score
  const maxScore = Math.max(...topLevelComments.map(c => c.score));
  return maxScore;
}

// ==================== MONITORING ACTIONS ====================

/**
 * Monitor a single published thread-level comment
 */
export const monitorPublishedComment = internalAction({
  args: {
    table: v.union(v.literal("redditThreads"), v.literal("realtimeRedditPosts"), v.literal("diyRedditThreads"), v.literal("historicalRedditPosts")),
    recordId: v.string(), // ID of the record in the table
    redditThreadId: v.string(), // Reddit thread ID (e.g., "1a2b3c")
    redditCommentId: v.optional(v.string()), // Our comment's Reddit ID (from CrowdReply)
    submittedCommentText: v.optional(v.string()), // Text we submitted (for BuyUpvotes matching)
  },
  handler: async (ctx, args) => {
    try {
      console.log(`[Comment Monitoring] Checking ${args.table} record ${args.recordId}`);

      // 1. Get Reddit OAuth token
      const token = await getRedditAccessToken();

      // 2. Fetch ALL comments from Reddit
      const allComments = await fetchAllRedditComments(args.redditThreadId, token);

      // 3. Find our comment
      const ourComment = findOurComment(allComments, args.redditCommentId, args.submittedCommentText);

      if (!ourComment) {
        // Comment doesn't exist - it was removed
        console.log(`[Comment Monitoring] Comment removed - updating ${args.table} ${args.recordId}`);

        await ctx.runMutation(internal.commentMonitoring.markCommentAsRemoved, {
          table: args.table,
          recordId: args.recordId,
        });

        return { status: "removed", rank: null, score: 0 };
      }

      // 4. Check if comment body is [removed] or [deleted]
      if (ourComment.body === '[removed]' || ourComment.body === '[deleted]') {
        console.log(`[Comment Monitoring] Comment body is ${ourComment.body} - marking as removed`);

        await ctx.runMutation(internal.commentMonitoring.markCommentAsRemoved, {
          table: args.table,
          recordId: args.recordId,
        });

        return { status: "removed", rank: null, score: ourComment.score };
      }

      // 5. Calculate rank and top comment score (only for top-level comments)
      const rank = ourComment.depth === 0 ? calculateRank(ourComment, allComments) : null;
      const topCommentScore = ourComment.depth === 0 ? getTopCommentScore(allComments) : undefined;

      // 6. Update database with rank, score, and top comment score
      await ctx.runMutation(internal.commentMonitoring.updateCommentRankAndScore, {
        table: args.table,
        recordId: args.recordId,
        rank: rank || undefined,
        score: ourComment.score,
        topCommentScore: topCommentScore,
        redditCommentId: ourComment.redditId, // Store Reddit ID for future checks
      });

      console.log(`[Comment Monitoring] Updated ${args.table} ${args.recordId}: rank=${rank}, score=${ourComment.score}, topCommentScore=${topCommentScore}`);

      return { status: "published", rank, score: ourComment.score };
    } catch (error) {
      console.error(`[Comment Monitoring] Error monitoring ${args.table} ${args.recordId}:`, error);
      throw error;
    }
  },
});

/**
 * Monitor a single published comment reply
 */
export const monitorPublishedCommentReply = internalAction({
  args: {
    commentReplyId: v.id("commentReplies"),
    redditThreadId: v.string(), // Reddit thread ID
    redditCommentId: v.optional(v.string()), // Our reply's Reddit ID (from CrowdReply)
    submittedCommentText: v.optional(v.string()), // Text we submitted (for BuyUpvotes matching)
  },
  handler: async (ctx, args) => {
    try {
      console.log(`[Comment Reply Monitoring] Checking reply ${args.commentReplyId}`);

      // 1. Get Reddit OAuth token
      const token = await getRedditAccessToken();

      // 2. Fetch ALL comments from Reddit
      const allComments = await fetchAllRedditComments(args.redditThreadId, token);

      // 3. Find our reply
      const ourReply = findOurComment(allComments, args.redditCommentId, args.submittedCommentText);

      if (!ourReply) {
        // Reply doesn't exist - it was removed
        console.log(`[Comment Reply Monitoring] Reply removed - updating ${args.commentReplyId}`);

        await ctx.runMutation(internal.commentMonitoring.markCommentReplyAsRemoved, {
          commentReplyId: args.commentReplyId,
        });

        return { status: "removed", score: 0 };
      }

      // 4. Check if reply body is [removed] or [deleted]
      if (ourReply.body === '[removed]' || ourReply.body === '[deleted]') {
        console.log(`[Comment Reply Monitoring] Reply body is ${ourReply.body} - marking as removed`);

        await ctx.runMutation(internal.commentMonitoring.markCommentReplyAsRemoved, {
          commentReplyId: args.commentReplyId,
        });

        return { status: "removed", score: ourReply.score };
      }

      // 5. Update database with score (replies don't have top-level rank)
      await ctx.runMutation(internal.commentMonitoring.updateCommentReplyScore, {
        commentReplyId: args.commentReplyId,
        score: ourReply.score,
        redditCommentId: ourReply.redditId, // Store Reddit ID for future checks
      });

      console.log(`[Comment Reply Monitoring] Updated reply ${args.commentReplyId}: score=${ourReply.score}`);

      return { status: "published", score: ourReply.score };
    } catch (error) {
      console.error(`[Comment Reply Monitoring] Error monitoring reply ${args.commentReplyId}:`, error);
      throw error;
    }
  },
});

// ==================== MUTATIONS ====================

/**
 * Mark a thread-level comment as removed
 */
export const markCommentAsRemoved = internalMutation({
  args: {
    table: v.union(v.literal("redditThreads"), v.literal("realtimeRedditPosts"), v.literal("diyRedditThreads"), v.literal("historicalRedditPosts")),
    recordId: v.string(),
  },
  handler: async (ctx, args) => {
    const record: any = args.table === "redditThreads"
      ? await ctx.db.get(args.recordId as Id<"redditThreads">)
      : args.table === "realtimeRedditPosts"
      ? await ctx.db.get(args.recordId as Id<"realtimeRedditPosts">)
      : args.table === "diyRedditThreads"
      ? await ctx.db.get(args.recordId as Id<"diyRedditThreads">)
      : await ctx.db.get(args.recordId as Id<"historicalRedditPosts">);

    if (!record) {
      console.error(`[Comment Monitoring] Record not found: ${args.table} ${args.recordId}`);
      return;
    }

    const now = Date.now();

    // Add to removal history
    const removalHistory = record.removalHistory || [];
    removalHistory.push({
      removedAt: now,
      commentText: record.submittedCommentText || record.aiReply || '',
      orderId: record.orderId,
      commentService: record.commentService,
    });

    const updateData: any = {
      commentStatus: "removed",
      lastStatusCheck: now,
      updatedAt: now,
      removalHistory,
    };

    // For autopilot-enabled threads (redditThreads, realtimeRedditPosts, historicalRedditPosts), set removalRetryNextAt
    // This prevents race condition with autopilot retry cron (gives 5 min buffer)
    if (args.table === "redditThreads" || args.table === "realtimeRedditPosts" || args.table === "historicalRedditPosts") {
      updateData.removalRetryNextAt = now + (5 * 60 * 1000); // Wait 5 minutes before retry
    }

    if (args.table === "redditThreads") {
      await ctx.db.patch(args.recordId as Id<"redditThreads">, updateData);
    } else if (args.table === "realtimeRedditPosts") {
      await ctx.db.patch(args.recordId as Id<"realtimeRedditPosts">, updateData);
    } else if (args.table === "diyRedditThreads") {
      await ctx.db.patch(args.recordId as Id<"diyRedditThreads">, updateData);
    } else {
      await ctx.db.patch(args.recordId as Id<"historicalRedditPosts">, updateData);
    }
  },
});

/**
 * Update rank and score for a thread-level comment
 */
export const updateCommentRankAndScore = internalMutation({
  args: {
    table: v.union(v.literal("redditThreads"), v.literal("realtimeRedditPosts"), v.literal("diyRedditThreads"), v.literal("historicalRedditPosts")),
    recordId: v.string(),
    rank: v.optional(v.number()),
    score: v.number(),
    topCommentScore: v.optional(v.number()),
    redditCommentId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const record: any = args.table === "redditThreads"
      ? await ctx.db.get(args.recordId as Id<"redditThreads">)
      : args.table === "realtimeRedditPosts"
      ? await ctx.db.get(args.recordId as Id<"realtimeRedditPosts">)
      : args.table === "diyRedditThreads"
      ? await ctx.db.get(args.recordId as Id<"diyRedditThreads">)
      : await ctx.db.get(args.recordId as Id<"historicalRedditPosts">);

    if (!record) {
      console.error(`[Comment Monitoring] Record not found: ${args.table} ${args.recordId}`);
      return;
    }

    const now = Date.now();

    // Add to rank history (only if rank is provided)
    const rankHistory = record.rankHistory || [];
    if (args.rank !== undefined) {
      rankHistory.push({
        rank: args.rank,
        score: args.score,
        topCommentScore: args.topCommentScore,
        timestamp: now,
      });
    }

    const updateData: any = {
      currentRank: args.rank,
      currentScore: args.score,
      topCommentScore: args.topCommentScore,
      rankHistory,
      lastStatusCheck: now,
      updatedAt: now,
    };

    // Store Reddit comment ID if provided (for future checks)
    if (args.redditCommentId) {
      updateData.redditCommentId = args.redditCommentId;
    }

    if (args.table === "redditThreads") {
      await ctx.db.patch(args.recordId as Id<"redditThreads">, updateData);
    } else if (args.table === "realtimeRedditPosts") {
      await ctx.db.patch(args.recordId as Id<"realtimeRedditPosts">, updateData);
    } else if (args.table === "diyRedditThreads") {
      await ctx.db.patch(args.recordId as Id<"diyRedditThreads">, updateData);
    } else {
      await ctx.db.patch(args.recordId as Id<"historicalRedditPosts">, updateData);
    }
  },
});

/**
 * Mark a comment reply as removed
 */
export const markCommentReplyAsRemoved = internalMutation({
  args: {
    commentReplyId: v.id("commentReplies"),
  },
  handler: async (ctx, args) => {
    const reply = await ctx.db.get(args.commentReplyId);
    if (!reply) {
      console.error(`[Comment Reply Monitoring] Reply not found: ${args.commentReplyId}`);
      return;
    }

    const now = Date.now();

    // Add to removal history
    const removalHistory = reply.removalHistory || [];
    removalHistory.push({
      removedAt: now,
      commentText: reply.submittedCommentText || reply.replyContent || '',
      orderId: reply.orderId,
      commentService: reply.commentService,
    });

    await ctx.db.patch(args.commentReplyId, {
      commentStatus: "removed",
      lastStatusCheck: now,
      updatedAt: now,
      removalHistory,
    });
  },
});

/**
 * Update score for a comment reply
 */
export const updateCommentReplyScore = internalMutation({
  args: {
    commentReplyId: v.id("commentReplies"),
    score: v.number(),
    redditCommentId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const reply = await ctx.db.get(args.commentReplyId);
    if (!reply) {
      console.error(`[Comment Reply Monitoring] Reply not found: ${args.commentReplyId}`);
      return;
    }

    const now = Date.now();

    // Add to rank history
    const rankHistory = reply.rankHistory || [];
    rankHistory.push({
      rank: 0, // Replies don't have top-level rank
      score: args.score,
      timestamp: now,
    });

    const updateData: any = {
      currentScore: args.score,
      rankHistory,
      lastStatusCheck: now,
      updatedAt: now,
    };

    // Store Reddit comment ID if provided (for future checks)
    if (args.redditCommentId) {
      updateData.redditCommentId = args.redditCommentId;
    }

    await ctx.db.patch(args.commentReplyId, updateData);
  },
});

// ==================== QUERIES ====================

/**
 * Get all published comments that need monitoring (not removed, last checked >15 mins ago)
 */
export const getPublishedCommentsForMonitoring = internalQuery({
  handler: async (ctx) => {
    const now = Date.now();
    const fifteenMinutesAgo = now - 15 * 60 * 1000;
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    const results: any[] = [];

    // Query redditThreads
    const publishedThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "published"))
      .filter((q) =>
        q.and(
          // Only monitor recent comments (last 7 days)
          q.gt(q.field("commentPublishedAt"), sevenDaysAgo),
          // Only check if last check was >15 mins ago
          q.or(
            q.eq(q.field("lastStatusCheck"), undefined),
            q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
          )
        )
      )
      .collect();

    // Include all published comments - use aiReply as fallback for old comments without submittedCommentText
    results.push(...publishedThreads.map(t => ({
      table: "redditThreads" as const,
      recordId: t._id,
      redditThreadId: t.redditId,
      redditCommentId: t.redditCommentId,
      submittedCommentText: t.submittedCommentText || t.aiReply, // Use aiReply as fallback for old comments
    })));

    // Query realtimeRedditPosts
    const publishedPosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "published"))
      .filter((q) =>
        q.and(
          q.gt(q.field("commentPublishedAt"), sevenDaysAgo),
          q.or(
            q.eq(q.field("lastStatusCheck"), undefined),
            q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
          )
        )
      )
      .collect();

    // Include all published comments - use aiReply as fallback for old comments without submittedCommentText
    results.push(...publishedPosts.map(p => ({
      table: "realtimeRedditPosts" as const,
      recordId: p._id,
      redditThreadId: p.redditId,
      redditCommentId: p.redditCommentId,
      submittedCommentText: p.submittedCommentText || p.aiReply, // Use aiReply as fallback for old comments
    })));

    // Query diyRedditThreads
    const publishedDiyThreads = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "published"))
      .filter((q) =>
        q.and(
          q.gt(q.field("commentPublishedAt"), sevenDaysAgo),
          q.or(
            q.eq(q.field("lastStatusCheck"), undefined),
            q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
          )
        )
      )
      .collect();

    // Include all published comments - use aiReply as fallback for old comments without submittedCommentText
    results.push(...publishedDiyThreads.map(d => ({
      table: "diyRedditThreads" as const,
      recordId: d._id,
      redditThreadId: d.redditId,
      redditCommentId: d.redditCommentId,
      submittedCommentText: d.submittedCommentText || d.aiReply, // Use aiReply as fallback for old comments
    })));

    // Query historicalRedditPosts
    const publishedHistoricalPosts = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "published"))
      .filter((q) =>
        q.and(
          q.gt(q.field("commentPublishedAt"), sevenDaysAgo),
          q.or(
            q.eq(q.field("lastStatusCheck"), undefined),
            q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
          )
        )
      )
      .collect();

    // Include all published comments - use aiReply as fallback for old comments without submittedCommentText
    results.push(...publishedHistoricalPosts.map(h => ({
      table: "historicalRedditPosts" as const,
      recordId: h._id,
      redditThreadId: h.redditId,
      redditCommentId: h.redditCommentId,
      submittedCommentText: h.submittedCommentText || h.aiReply, // Use aiReply as fallback for old comments
    })));

    console.log(`[Comment Monitoring] Found ${results.length} published comments to check`);

    return results;
  },
});

/**
 * Get all published comment replies that need monitoring
 */
export const getPublishedCommentRepliesForMonitoring = internalQuery({
  handler: async (ctx) => {
    const now = Date.now();
    const fifteenMinutesAgo = now - 15 * 60 * 1000;
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    const publishedReplies = await ctx.db
      .query("commentReplies")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "published"))
      .filter((q) =>
        q.and(
          q.gt(q.field("commentPublishedAt"), sevenDaysAgo),
          q.or(
            q.eq(q.field("lastStatusCheck"), undefined),
            q.lt(q.field("lastStatusCheck"), fifteenMinutesAgo)
          )
        )
      )
      .collect();

    // Map to include thread ID from parent thread/post
    const results: any[] = [];

    for (const reply of publishedReplies) {
      let redditThreadId: string | undefined;

      if (reply.dataType === "serp" && reply.threadId) {
        const thread = await ctx.db.get(reply.threadId);
        redditThreadId = thread?.redditId;
      } else if (reply.dataType === "realtime" && reply.realtimePostId) {
        const post = await ctx.db.get(reply.realtimePostId);
        redditThreadId = post?.redditId;
      } else if (reply.dataType === "diy" && reply.diyThreadId) {
        const diyThread = await ctx.db.get(reply.diyThreadId);
        redditThreadId = diyThread?.redditId;
      } else if (reply.dataType === "historical" && reply.historicalPostId) {
        const historicalPost = await ctx.db.get(reply.historicalPostId);
        redditThreadId = historicalPost?.redditId;
      }

      // Include all published replies - use replyContent as fallback for old replies without submittedCommentText
      if (redditThreadId) {
        results.push({
          commentReplyId: reply._id,
          redditThreadId,
          redditCommentId: reply.redditCommentId,
          submittedCommentText: reply.submittedCommentText || reply.replyContent, // Use replyContent as fallback for old replies
        });
      }
    }

    console.log(`[Comment Reply Monitoring] Found ${results.length} published replies to check`);

    return results;
  },
});

// ==================== POLLING ACTION ====================

/**
 * Poll all published comments and replies for status updates
 * Called by cron job every 15 minutes
 */
export const pollPublishedComments = internalAction({
  handler: async (ctx) => {
    console.log("[Comment Monitoring Cron] Starting published comment monitoring...");

    try {
      // 1. Get all published thread-level comments
      const publishedComments = await ctx.runQuery(internal.commentMonitoring.getPublishedCommentsForMonitoring);

      console.log(`[Comment Monitoring Cron] Found ${publishedComments.length} published comments to check`);

      // 2. Check each comment
      for (const comment of publishedComments) {
        try {
          await ctx.runAction(internal.commentMonitoring.monitorPublishedComment, {
            table: comment.table,
            recordId: comment.recordId,
            redditThreadId: comment.redditThreadId,
            redditCommentId: comment.redditCommentId,
            submittedCommentText: comment.submittedCommentText,
          });

          // Rate limit: 2 seconds between checks
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`[Comment Monitoring Cron] Error checking ${comment.table} ${comment.recordId}:`, error);
        }
      }

      // 3. Get all published comment replies
      const publishedReplies = await ctx.runQuery(internal.commentMonitoring.getPublishedCommentRepliesForMonitoring);

      console.log(`[Comment Monitoring Cron] Found ${publishedReplies.length} published replies to check`);

      // 4. Check each reply
      for (const reply of publishedReplies) {
        try {
          await ctx.runAction(internal.commentMonitoring.monitorPublishedCommentReply, {
            commentReplyId: reply.commentReplyId,
            redditThreadId: reply.redditThreadId,
            redditCommentId: reply.redditCommentId,
            submittedCommentText: reply.submittedCommentText,
          });

          // Rate limit: 2 seconds between checks
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`[Comment Monitoring Cron] Error checking reply ${reply.commentReplyId}:`, error);
        }
      }

      console.log(`[Comment Monitoring Cron] Completed monitoring: ${publishedComments.length} comments + ${publishedReplies.length} replies`);
    } catch (error) {
      console.error("[Comment Monitoring Cron] Fatal error:", error);
    }
  },
});

// ==================== MIGRATION ====================

/**
 * One-time migration: Reset incorrectly removed comments back to published
 * Run this manually after the fallback logic fix to re-enable monitoring
 */
export const resetIncorrectlyRemovedComments = mutation({
  args: {},
  handler: async (ctx) => {
    let resetCount = 0;

    // Reset redditThreads
    const removedThreads = await ctx.db
      .query("redditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .filter((q) => q.neq(q.field("commentPublishedAt"), undefined))
      .collect();

    for (const thread of removedThreads) {
      await ctx.db.patch(thread._id, {
        commentStatus: "published",
        lastStatusCheck: undefined, // Force re-check
      });
      resetCount++;
    }

    // Reset realtimeRedditPosts
    const removedPosts = await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .filter((q) => q.neq(q.field("commentPublishedAt"), undefined))
      .collect();

    for (const post of removedPosts) {
      await ctx.db.patch(post._id, {
        commentStatus: "published",
        lastStatusCheck: undefined,
      });
      resetCount++;
    }

    // Reset diyRedditThreads
    const removedDiy = await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .filter((q) => q.neq(q.field("commentPublishedAt"), undefined))
      .collect();

    for (const diy of removedDiy) {
      await ctx.db.patch(diy._id, {
        commentStatus: "published",
        lastStatusCheck: undefined,
      });
      resetCount++;
    }

    // Reset commentReplies
    const removedReplies = await ctx.db
      .query("commentReplies")
      .withIndex("by_comment_status", (q) => q.eq("commentStatus", "removed"))
      .filter((q) => q.neq(q.field("commentPublishedAt"), undefined))
      .collect();

    for (const reply of removedReplies) {
      await ctx.db.patch(reply._id, {
        commentStatus: "published",
        lastStatusCheck: undefined,
      });
      resetCount++;
    }

    console.log(`[Migration] Reset ${resetCount} incorrectly removed comments back to published`);
    return { resetCount };
  },
});
