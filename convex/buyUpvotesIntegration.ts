import { v } from "convex/values";
import { action, mutation, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

// Submit comment to BuyUpvotes service
export const submitCommentToBuyUpvotes = action({
  args: {
    threadId: v.optional(v.id("redditThreads")),
    postId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
    userId: v.id("users"),
    redditUrl: v.string(),
    commentContent: v.string(),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
  },
  handler: async (ctx, args) => {
    // Validate that one of threadId, postId, diyThreadId, or historicalPostId is provided
    if (!args.threadId && !args.postId && !args.diyThreadId && !args.historicalPostId) {
      throw new Error("Either threadId, postId, diyThreadId, or historicalPostId must be provided");
    }

    // Validate ownership via internal queries
    if (args.dataType === "serp" && args.threadId) {
      const isAuthorized = await ctx.runQuery(internal.buyUpvotesIntegration.validateSerpThreadAccess, {
        threadId: args.threadId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Thread not found or you don't have permission to access it.");
      }
    } else if (args.dataType === "realtime" && args.postId) {
      const isAuthorized = await ctx.runQuery(internal.buyUpvotesIntegration.validateRealtimePostAccess, {
        postId: args.postId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Post not found or you don't have permission to access it.");
      }
    } else if (args.dataType === "diy" && args.diyThreadId) {
      const isAuthorized = await ctx.runQuery(internal.buyUpvotesIntegration.validateDiyThreadAccess, {
        diyThreadId: args.diyThreadId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("DIY thread not found or you don't have permission to access it.");
      }
    } else if (args.dataType === "historical" && args.historicalPostId) {
      const isAuthorized = await ctx.runQuery(internal.buyUpvotesIntegration.validateHistoricalPostAccess, {
        historicalPostId: args.historicalPostId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Historical post not found or you don't have permission to access it.");
      }
    }

    // Get user for credit checking
    const user = await ctx.runQuery(internal.buyUpvotesIntegration.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Credit cost for BuyUpvotes comment submission
    const CREDITS_PER_COMMENT = 20; // Standard credit cost for comment posting

    // Check if user has enough credits (but don't deduct yet)
    if (CREDITS_PER_COMMENT > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${CREDITS_PER_COMMENT}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Use the original Reddit URL without any cleaning
    const urlToSubmit = args.redditUrl;

    console.log("Submitting URL:", urlToSubmit);

    // Validate comment content
    if (!args.commentContent || args.commentContent.trim().length === 0) {
      throw new Error("Comment text is required and cannot be empty.");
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
          link: urlToSubmit,
          content: args.commentContent.substring(0, 100) + (args.commentContent.length > 100 ? "..." : ""),
        }
      });

      const requestBody = {
        link: urlToSubmit,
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

      // Extract subreddit from Reddit URL for context
      const subredditMatch = args.redditUrl.match(/\/r\/([^\/]+)/);
      const subreddit = subredditMatch ? subredditMatch[1] : undefined;

      // Get resource ID based on data type
      const resourceId = args.threadId || args.postId || args.diyThreadId || args.historicalPostId;
      const resourceType = args.dataType === "serp" ? "redditThread"
        : args.dataType === "realtime" ? "realtimeRedditPost"
        : args.dataType === "diy" ? "diyRedditThread"
        : "historicalRedditPost";

      // Deduct credits after successful submission and record in ledger
      await ctx.runMutation(internal.buyUpvotesIntegration.deductCredits, {
        userId: args.userId,
        creditsToDeduct: CREDITS_PER_COMMENT,
        operation: "reddit_comment",
        redditUrl: args.redditUrl,
        resourceId,
        resourceType,
        subreddit,
      });

      // Mark as replied and store order ID + service type based on data type
      if (args.dataType === "serp" && args.threadId) {
        await ctx.runMutation(internal.buyUpvotesIntegration.markSerpThreadAsReplied, {
          threadId: args.threadId,
          userId: args.userId,
          orderId: responseData.order_number,
        });
      } else if (args.dataType === "realtime" && args.postId) {
        await ctx.runMutation(internal.buyUpvotesIntegration.markRealtimePostAsReplied, {
          postId: args.postId,
          userId: args.userId,
          orderId: responseData.order_number,
        });
      } else if (args.dataType === "diy" && args.diyThreadId) {
        await ctx.runMutation(internal.buyUpvotesIntegration.markDiyThreadAsReplied, {
          diyThreadId: args.diyThreadId,
          userId: args.userId,
          orderId: responseData.order_number,
        });
      } else if (args.dataType === "historical" && args.historicalPostId) {
        await ctx.runMutation(internal.buyUpvotesIntegration.markHistoricalPostAsReplied, {
          historicalPostId: args.historicalPostId,
          userId: args.userId,
          orderId: responseData.order_number,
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
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate thread
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    // Verify ownership
    if (thread.userId !== args.userId) {
      throw new Error("Not authorized to update this thread");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.threadId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "buyupvotes",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: thread.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

export const markRealtimePostAsReplied = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate post
    const post = await ctx.db.get(args.postId);
    if (!post) {
      throw new Error("Reddit post not found. It may have been deleted or is no longer accessible.");
    }

    // Verify ownership
    if (post.userId !== args.userId) {
      throw new Error("Not authorized to update this post");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.postId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "buyupvotes",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: post.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

// Internal credit deduction with ledger recording
export const deductCredits = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToDeduct: v.number(),
    operation: v.string(), // "reddit_comment" or "reddit_reply"
    redditUrl: v.optional(v.string()),
    resourceId: v.optional(v.string()),
    resourceType: v.optional(v.string()),
    subreddit: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Calculate balance after deduction
    const balanceAfter = user.currentCycleCreditsAvailable - args.creditsToDeduct;

    // Deduct credits
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.creditsToDeduct,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.creditsToDeduct,
      updatedAt: Date.now(),
    });

    // Record transaction in credit ledger
    const { generateCreditDescription } = await import("./creditLedger");
    const description = generateCreditDescription(args.operation, {
      serviceName: "BuyUpvotes",
      subreddit: args.subreddit,
    });

    const metadata = JSON.stringify({
      redditUrl: args.redditUrl,
      subreddit: args.subreddit,
      serviceName: "buyupvotes",
    });

    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.creditsToDeduct,
      transactionType: "charge" as const,
      operation: args.operation,
      operationDetails: "buyupvotes",
      description,
      resourceId: args.resourceId,
      resourceType: args.resourceType,
      metadata,
      balanceAfter,
    });

    return { success: true, creditsDeducted: args.creditsToDeduct };
  },
});

// DIY thread validation and marking functions
export const validateDiyThreadAccess = internalQuery({
  args: {
    diyThreadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const diyThread = await ctx.db.get(args.diyThreadId);
    if (!diyThread) return false;

    return diyThread.userId === args.userId;
  },
});

export const markDiyThreadAsReplied = internalMutation({
  args: {
    diyThreadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate DIY thread
    const diyThread = await ctx.db.get(args.diyThreadId);
    if (!diyThread) {
      throw new Error("DIY thread not found");
    }

    // Verify ownership
    if (diyThread.userId !== args.userId) {
      throw new Error("Not authorized to update this DIY thread");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.diyThreadId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "buyupvotes",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: diyThread.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

// Historical post validation and marking functions
export const validateHistoricalPostAccess = internalQuery({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const historicalPost = await ctx.db.get(args.historicalPostId);
    if (!historicalPost) return false;

    return historicalPost.userId === args.userId;
  },
});

export const markHistoricalPostAsReplied = internalMutation({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate historical post
    const historicalPost = await ctx.db.get(args.historicalPostId);
    if (!historicalPost) {
      throw new Error("Historical post not found");
    }

    // Verify ownership
    if (historicalPost.userId !== args.userId) {
      throw new Error("Not authorized to update this historical post");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.historicalPostId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "buyupvotes",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: historicalPost.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});
// Submit comment reply to BuyUpvotes service (reply to a specific comment)
export const submitCommentReplyToBuyUpvotes = action({
  args: {
    userId: v.id("users"),
    commentReplyId: v.id("commentReplies"),
    parentCommentUrl: v.string(),
    replyContent: v.string(),
  },
  handler: async (ctx, args) => {
    // Get comment reply record
    const commentReply = await ctx.runQuery(internal.buyUpvotesIntegration.getCommentReplyById, {
      commentReplyId: args.commentReplyId,
    });

    if (!commentReply) {
      throw new Error("Comment reply not found");
    }

    // Get user for credit checking
    const user = await ctx.runQuery(internal.buyUpvotesIntegration.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Credit cost for BuyUpvotes comment reply submission
    const CREDITS_PER_REPLY = 20; // Standard service cost

    // Check if user has enough credits (but don't deduct yet)
    if (CREDITS_PER_REPLY > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${CREDITS_PER_REPLY}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Validate reply content
    if (!args.replyContent || args.replyContent.trim().length === 0) {
      throw new Error("Reply text is required and cannot be empty.");
    }

    // Make API call to BuyUpvotes
    try {
      const apiKey = process.env.BUYUPVOTES_API_KEY;
      if (!apiKey) {
        throw new Error("BuyUpvotes API key not configured");
      }

      console.log("Submitting comment reply to BuyUpvotes:", {
        url: "https://api.buyupvotes.io/comment_order/submit/",
        commentUrl: args.parentCommentUrl,
      });

      const requestBody = {
        link: args.parentCommentUrl, // Pass comment URL (same endpoint for both thread and comment replies)
        content: args.replyContent,
      };

      const response = await fetch("https://api.buyupvotes.io/comment_order/submit/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      let responseData;
      try {
        const responseText = await response.text();
        responseData = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`BuyUpvotes API returned invalid JSON (status: ${response.status})`);
      }

      if (!response.ok) {
        const errorMessage = responseData.message || responseData.error || response.statusText || "Unknown error";
        throw new Error(`BuyUpvotes API error (${response.status}): ${errorMessage}`);
      }

      // Extract subreddit from comment URL for context
      const subredditMatch = args.parentCommentUrl.match(/\/r\/([^\/]+)/);
      const subreddit = subredditMatch ? subredditMatch[1] : undefined;

      // Deduct credits after successful submission and record in ledger
      await ctx.runMutation(internal.buyUpvotesIntegration.deductCredits, {
        userId: args.userId,
        creditsToDeduct: CREDITS_PER_REPLY,
        operation: "reddit_reply",
        redditUrl: args.parentCommentUrl,
        resourceId: args.commentReplyId,
        resourceType: "commentReply",
        subreddit,
      });

      // Update comment reply with submission details
      await ctx.runMutation(internal.buyUpvotesIntegration.updateCommentReplyStatus, {
        commentReplyId: args.commentReplyId,
        orderId: responseData.order_number,
        commentService: "buyupvotes",
        commentStatus: "pending",
      });

      return {
        success: true,
        message: "Comment reply submitted successfully to standard network",
        orderNumber: responseData.order_number,
        creditsCharged: CREDITS_PER_REPLY,
      };
    } catch (error: any) {
      console.error("BuyUpvotes API error:", error);
      throw new Error(`Failed to submit comment reply: ${error.message || "Unknown error"}`);
    }
  },
});

// Internal helper to get comment reply by ID
export const getCommentReplyById = internalQuery({
  args: {
    commentReplyId: v.id("commentReplies"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.commentReplyId);
  },
});

// Internal mutation to update comment reply status
export const updateCommentReplyStatus = internalMutation({
  args: {
    commentReplyId: v.id("commentReplies"),
    orderId: v.string(),
    commentService: v.literal("buyupvotes"),
    commentStatus: v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled")),
  },
  handler: async (ctx, args) => {
    const commentReply = await ctx.db.get(args.commentReplyId);
    await ctx.db.patch(args.commentReplyId, {
      orderId: args.orderId,
      commentService: args.commentService,
      commentStatus: args.commentStatus,
      commentSubmittedAt: Date.now(),
      lastStatusCheck: Date.now(),
      updatedAt: Date.now(),
      submittedCommentText: commentReply?.replyContent, // Store exact submitted text for matching
    });

    return { success: true };
  },
});
