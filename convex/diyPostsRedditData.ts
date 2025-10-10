import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { logError, logInfo } from "./utils/logger";
import { Id } from "./_generated/dataModel";

/**
 * Fetch live Reddit data for a published CrowdReply post
 * Extracts post ID from URL and fetches current score, comment count
 */
export const fetchRedditPostData = internalAction({
  args: {
    postTaskId: v.id("crowdReplyPostTasks"),
    publishedUrl: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      // Extract Reddit post ID from URL
      // Example URL: https://www.reddit.com/r/subreddit/comments/1e3psy4/post_title/
      const urlMatch = args.publishedUrl.match(/\/comments\/([a-z0-9]+)\//i);
      if (!urlMatch) {
        throw new Error(`Could not extract Reddit post ID from URL: ${args.publishedUrl}`);
      }

      const redditId = urlMatch[1];

      // Fetch post data from Reddit API
      const redditUrl = `https://www.reddit.com/${redditId}.json`;
      const response = await fetch(redditUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RedditAutomation/1.0)",
        },
      });

      if (!response.ok) {
        throw new Error(`Reddit API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Reddit returns an array with [post_listing, comments_listing]
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Unexpected Reddit API response format");
      }

      const postListing = data[0];
      const postData = postListing?.data?.children?.[0]?.data;

      if (!postData) {
        throw new Error("Could not extract post data from Reddit API response");
      }

      // Extract relevant fields
      const currentScore = postData.score || 0;
      const currentCommentCount = postData.num_comments || 0;
      const redditAuthor = postData.author || "";

      // Update the post task with Reddit data
      await ctx.runMutation(internal.diyPostsRedditData.updatePostRedditData, {
        postTaskId: args.postTaskId,
        redditId,
        redditAuthor,
        currentScore,
        currentCommentCount,
        lastRedditDataFetch: Date.now(),
      });

      logInfo("diy_posts.reddit_data.fetched", undefined, {
        postTaskId: args.postTaskId,
        redditId,
        currentScore,
        currentCommentCount,
      });

      return {
        success: true,
        redditId,
        currentScore,
        currentCommentCount,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("diy_posts.reddit_data.fetch_failed", undefined, {
        postTaskId: args.postTaskId,
        publishedUrl: args.publishedUrl,
        error: errorMessage,
      });

      return {
        success: false,
        error: errorMessage,
      };
    }
  },
});

/**
 * Internal mutation: Update post task with Reddit data
 */
export const updatePostRedditData = internalMutation({
  args: {
    postTaskId: v.id("crowdReplyPostTasks"),
    redditId: v.string(),
    redditAuthor: v.string(),
    currentScore: v.number(),
    currentCommentCount: v.number(),
    lastRedditDataFetch: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.postTaskId, {
      redditId: args.redditId,
      redditAuthor: args.redditAuthor,
      currentScore: args.currentScore,
      currentCommentCount: args.currentCommentCount,
      lastRedditDataFetch: args.lastRedditDataFetch,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Internal query: Get published posts that need Reddit data updates
 * Returns posts that:
 * 1. Are published (have publishedUrl)
 * 2. Haven't been fetched in the last 15 minutes OR never fetched
 */
export const getPostsNeedingRedditDataUpdate = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const fifteenMinutesAgo = now - 15 * 60 * 1000;

    // Get all published posts
    const publishedPosts = await ctx.db
      .query("crowdReplyPostTasks")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();

    // Filter posts that need updates
    const postsNeedingUpdate = publishedPosts.filter((post) => {
      if (!post.publishedUrl) return false;

      // Never fetched OR last fetch was more than 15 minutes ago
      return !post.lastRedditDataFetch || post.lastRedditDataFetch < fifteenMinutesAgo;
    });

    return postsNeedingUpdate.map((post) => ({
      postTaskId: post._id,
      publishedUrl: post.publishedUrl!,
      projectId: post.projectId,
      userId: post.userId,
    }));
  },
});

/**
 * Internal action: Poll all published posts for Reddit data updates
 * Called by cron job every 15 minutes
 */
export const pollPublishedPostsRedditData = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      logInfo("cron.diy_posts_reddit_data.start");

      const postsToUpdate = await ctx.runQuery(
        internal.diyPostsRedditData.getPostsNeedingRedditDataUpdate,
        {}
      );

      logInfo("cron.diy_posts_reddit_data.posts_found", undefined, {
        count: postsToUpdate.length,
      });

      if (postsToUpdate.length === 0) {
        logInfo("cron.diy_posts_reddit_data.no_posts");
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      for (const post of postsToUpdate) {
        try {
          const result = await ctx.runAction(
            internal.diyPostsRedditData.fetchRedditPostData,
            {
              postTaskId: post.postTaskId,
              publishedUrl: post.publishedUrl,
            }
          );

          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }

          // Small delay to avoid rate limiting
          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          logError("cron.diy_posts_reddit_data.processing_error", undefined, {
            postTaskId: post.postTaskId,
            error: errorMessage,
          });
          errorCount++;
        }
      }

      logInfo("cron.diy_posts_reddit_data.complete", undefined, {
        total: postsToUpdate.length,
        success: successCount,
        errors: errorCount,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("cron.diy_posts_reddit_data.fatal", undefined, {
        error: errorMessage,
      });
    }
  },
});
