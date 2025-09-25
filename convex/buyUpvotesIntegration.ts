import { v } from "convex/values";
import { action, mutation, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

// Submit comment to BuyUpvotes service
export const submitCommentToBuyUpvotes = action({
  args: {
    threadId: v.optional(v.id("redditThreads")),
    postId: v.optional(v.id("realtimeRedditPosts")),
    userId: v.id("users"),
    redditUrl: v.string(),
    commentContent: v.string(),
    dataType: v.union(v.literal("serp"), v.literal("realtime")),
  },
  handler: async (ctx, args) => {
    // Validate that either threadId or postId is provided
    if (!args.threadId && !args.postId) {
      throw new Error("Either threadId or postId must be provided");
    }

    // Validate ownership via internal queries
    if (args.dataType === "serp" && args.threadId) {
      const isAuthorized = await ctx.runQuery(internal.buyUpvotesIntegration.validateSerpThreadAccess, {
        threadId: args.threadId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Thread not found or unauthorized");
      }
    } else if (args.dataType === "realtime" && args.postId) {
      const isAuthorized = await ctx.runQuery(internal.buyUpvotesIntegration.validateRealtimePostAccess, {
        postId: args.postId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Post not found or unauthorized");
      }
    }

    // Get user for credit checking
    const user = await ctx.runQuery(internal.buyUpvotesIntegration.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("User not found");
    }

    // Credit cost for BuyUpvotes comment submission
    const CREDITS_PER_COMMENT = 20; // Standard credit cost for comment posting

    // Check if user has enough credits
    if (CREDITS_PER_COMMENT > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${CREDITS_PER_COMMENT}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Clean and validate Reddit URL format for BuyUpvotes
    let cleanUrl = args.redditUrl;

    // Convert www.reddit.com to reddit.com (BuyUpvotes seems to prefer reddit.com)
    cleanUrl = cleanUrl.replace('https://www.reddit.com', 'https://reddit.com');

    // Remove title slug from URL - keep only: /r/subreddit/comments/post_id
    const urlMatch = cleanUrl.match(/https:\/\/reddit\.com\/r\/[^\/]+\/comments\/[^\/]+/);
    if (!urlMatch) {
      throw new Error("Invalid Reddit URL format. Must be a Reddit post URL.");
    }
    cleanUrl = urlMatch[0]; // This removes trailing slash and title slug

    // Validate it's not a mobile link
    if (cleanUrl.includes('m.reddit.com')) {
      throw new Error("Invalid Reddit URL format. Must be a desktop Reddit link, not mobile.");
    }

    console.log("Original URL:", args.redditUrl);
    console.log("Cleaned URL:", cleanUrl);

    // Validate comment content
    if (!args.commentContent || args.commentContent.trim().length === 0) {
      throw new Error("Comment content cannot be empty");
    }

    // Make API call to BuyUpvotes
    try {
      const apiKey = process.env.BUYUPVOTES_API_KEY;
      if (!apiKey) {
        throw new Error("BuyUpvotes API key not configured");
      }

      console.log("Submitting to BuyUpvotes:", {
        url: "https://api.buyupvotes.io/comment_order/submit/",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey.substring(0, 8) + "...",
        },
        body: {
          link: cleanUrl,
          content: args.commentContent.substring(0, 100) + (args.commentContent.length > 100 ? "..." : ""),
        }
      });

      const requestBody = {
        link: cleanUrl,
        content: args.commentContent,
      };

      const response = await fetch("https://api.buyupvotes.io/comment_order/submit/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      console.log("BuyUpvotes response status:", response.status);
      console.log("BuyUpvotes response content-type:", response.headers.get('content-type'));

      let responseData;
      try {
        const responseText = await response.text();
        console.log("BuyUpvotes raw response:", responseText);
        responseData = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse BuyUpvotes response as JSON:", parseError);
        throw new Error(`BuyUpvotes API returned invalid JSON (status: ${response.status})`);
      }

      console.log("BuyUpvotes parsed response data:", responseData);

      if (!response.ok) {
        const errorMessage = responseData.message || responseData.error || response.statusText || "Unknown error";
        console.error("BuyUpvotes API error details:", {
          status: response.status,
          statusText: response.statusText,
          responseData,
        });
        throw new Error(`BuyUpvotes API error (${response.status}): ${errorMessage}`);
      }

      // Deduct credits after successful submission
      await ctx.runMutation(internal.buyUpvotesIntegration.deductCredits, {
        userId: args.userId,
        creditsToDeduct: CREDITS_PER_COMMENT,
      });

      // Mark as replied based on data type
      if (args.dataType === "serp" && args.threadId) {
        await ctx.runMutation(internal.buyUpvotesIntegration.markSerpThreadAsReplied, {
          threadId: args.threadId,
          userId: args.userId,
        });
      } else if (args.dataType === "realtime" && args.postId) {
        await ctx.runMutation(internal.buyUpvotesIntegration.markRealtimePostAsReplied, {
          postId: args.postId,
          userId: args.userId,
        });
      }

      return {
        success: true,
        message: "Comment order submitted successfully",
        orderNumber: responseData.order_number,
        creditsCharged: CREDITS_PER_COMMENT,
      };
    } catch (error: any) {
      console.error("BuyUpvotes API error:", error);
      throw new Error(`Failed to submit comment: ${error.message || "Unknown error"}`);
    }
  },
});

// Internal helper queries
export const getUserById = internalQuery({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

// Internal validation queries
export const validateSerpThreadAccess = internalQuery({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const thread = await ctx.db.get(args.threadId);
    if (!thread) return false;

    return thread.userId === args.userId;
  },
});

export const validateRealtimePostAccess = internalQuery({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const post = await ctx.db.get(args.postId);
    if (!post) return false;

    return post.userId === args.userId;
  },
});

// Internal mutations for marking as replied
export const markSerpThreadAsReplied = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get and validate thread
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Thread not found");
    }

    // Verify ownership
    if (thread.userId !== args.userId) {
      throw new Error("Not authorized to update this thread");
    }

    // Mark as replied
    await ctx.db.patch(args.threadId, {
      isReplied: true,
      repliedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const markRealtimePostAsReplied = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get and validate post
    const post = await ctx.db.get(args.postId);
    if (!post) {
      throw new Error("Post not found");
    }

    // Verify ownership
    if (post.userId !== args.userId) {
      throw new Error("Not authorized to update this post");
    }

    // Mark as replied
    await ctx.db.patch(args.postId, {
      isReplied: true,
      repliedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Internal credit deduction
export const deductCredits = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToDeduct: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Deduct credits
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - args.creditsToDeduct,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.creditsToDeduct,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.creditsToDeduct,
      updatedAt: Date.now(),
    });

    return { success: true, creditsDeducted: args.creditsToDeduct };
  },
});