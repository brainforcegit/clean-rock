import { v } from "convex/values";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { Id, type Doc } from "./_generated/dataModel";
import { upvoteOrdersTableFields } from "./schema";
import { generateCreditDescription } from "./creditLedger";

const BUYUPVOTES_API_KEY = process.env.BUYUPVOTES_API_KEY!;
const BUYUPVOTES_API_URL = "https://api.buyupvotes.io";
const CREDITS_PER_UPVOTE = 2;
const MIN_UPVOTE_QUANTITY = 5; // BuyUpvotes API minimum
const MAX_UPVOTE_QUANTITY = 500; // BuyUpvotes API maximum

/**
 * Submit upvote order to BuyUpvotes API
 */
export const submitUpvoteOrder = action({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    targetType: v.union(v.literal("thread_comment"), v.literal("comment_reply"), v.literal("diy_post")),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("diy_posts"), v.literal("historical")),
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    commentReplyId: v.optional(v.id("commentReplies")),
    crowdReplyPostTaskId: v.optional(v.id("crowdReplyPostTasks")),
    redditCommentUrl: v.string(),
    redditCommentId: v.string(),
    quantity: v.number(), // 1-500
    speed: v.number(), // 12, 30, 60, 120, 180, 240, 300
    testMode: v.optional(v.boolean()),
  },
  handler: async (ctx, args): Promise<{ upvoteOrderId: Id<"upvoteOrders">; buyUpvotesOrderId: string; creditsCharged: number }> => {
    // 1. Validate user and check credits
    const user = await ctx.runQuery(api.users.getUserById, { id: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // 2. Validate quantity (skip in test mode for flexibility)
    if (!args.testMode) {
      if (args.quantity < MIN_UPVOTE_QUANTITY) {
        throw new Error(`Minimum ${MIN_UPVOTE_QUANTITY} upvotes required`);
      }
      if (args.quantity > MAX_UPVOTE_QUANTITY) {
        throw new Error(`Maximum ${MAX_UPVOTE_QUANTITY} upvotes allowed`);
      }
    }

    const creditsRequired = args.testMode ? 0 : args.quantity * CREDITS_PER_UPVOTE;

    if (!args.testMode && creditsRequired > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits: ${creditsRequired} needed, ${user.currentCycleCreditsAvailable} available`
      );
    }

    // 3. Submit to BuyUpvotes API
    let buyUpvotesOrderId: string;
    let buyUpvotesResponse: any;

    if (args.testMode) {
      // Test mode: Generate fake order ID
      buyUpvotesOrderId = `test_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      buyUpvotesResponse = {
        message: "Test mode - Order not submitted to BuyUpvotes",
        order_number: buyUpvotesOrderId,
      };
    } else {
      // Production: Call BuyUpvotes API
      // Service type: 1 = post upvotes, 3 = comment upvotes
      const service = args.targetType === "diy_post" ? 1 : 3;

      const requestBody = {
        link: args.redditCommentUrl,
        quantity: args.quantity,
        service, // 1 for posts, 3 for comments/replies
        speed: args.speed,
      };

      console.log('[BuyUpvotes Submit] Request:', JSON.stringify(requestBody, null, 2));

      const response = await fetch(`${BUYUPVOTES_API_URL}/upvote_order/submit/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": BUYUPVOTES_API_KEY,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[BuyUpvotes Submit Error] Status: ${response.status}, Body: ${errorText}`);

        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || response.statusText };
        }

        throw new Error(`BuyUpvotes API error (${response.status}): ${errorData.message || errorText || response.statusText}`);
      }

      buyUpvotesResponse = await response.json();
      buyUpvotesOrderId = buyUpvotesResponse.order_number;

      if (!buyUpvotesOrderId) {
        throw new Error("BuyUpvotes API did not return order_number");
      }
    }

    // 4. Create upvote order record in database
    const upvoteOrderId: Id<"upvoteOrders"> = await ctx.runMutation(internal.upvoteOrders.createUpvoteOrder, {
      userId: args.userId,
      projectId: args.projectId,
      targetType: args.targetType,
      dataType: args.dataType,
      threadId: args.threadId,
      realtimePostId: args.realtimePostId,
      diyThreadId: args.diyThreadId,
      commentReplyId: args.commentReplyId,
      crowdReplyPostTaskId: args.crowdReplyPostTaskId,
      redditCommentUrl: args.redditCommentUrl,
      redditCommentId: args.redditCommentId,
      orderId: buyUpvotesOrderId,
      quantity: args.quantity,
      speed: args.speed,
      creditsCharged: creditsRequired,
      status: "pending" as const,
      buyUpvotesResponse,
    });

    // 5. Deduct credits from user and record in ledger (only in production mode)
    if (!args.testMode && creditsRequired > 0) {
      // Generate user-friendly description
      const description = generateCreditDescription("upvote_order", {
        quantity: args.quantity,
        serviceName: "BuyUpvotes",
      });

      // Create metadata with order details
      const metadata = JSON.stringify({
        targetType: args.targetType,
        dataType: args.dataType,
        redditCommentUrl: args.redditCommentUrl,
        redditCommentId: args.redditCommentId,
        quantity: args.quantity,
        speed: args.speed,
        buyUpvotesOrderId,
        projectId: args.projectId,
      });

      await ctx.runMutation(internal.users.deductUserCreditsAndRecord, {
        userId: args.userId,
        creditsToDeduct: creditsRequired,
        operation: "upvote_order",
        operationDetails: "buyupvotes",
        description,
        resourceId: upvoteOrderId,
        resourceType: "upvoteOrder",
        metadata,
      });
    }

    return {
      upvoteOrderId,
      buyUpvotesOrderId,
      creditsCharged: creditsRequired,
    };
  },
});

/**
 * Internal mutation: Create upvote order record
 */
export const createUpvoteOrder = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    targetType: upvoteOrdersTableFields.targetType,
    dataType: upvoteOrdersTableFields.dataType,
    threadId: v.optional(v.id("redditThreads")),
    realtimePostId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    commentReplyId: v.optional(v.id("commentReplies")),
    crowdReplyPostTaskId: v.optional(v.id("crowdReplyPostTasks")),
    redditCommentUrl: v.string(),
    redditCommentId: v.string(),
    orderId: v.string(),
    quantity: v.number(),
    speed: v.number(),
    creditsCharged: v.number(),
    status: upvoteOrdersTableFields.status,
    buyUpvotesResponse: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("upvoteOrders", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

/**
 * Query: Get upvote orders for a specific comment (thread-level or reply)
 */
export const getUpvoteOrdersForComment = query({
  args: {
    userId: v.id("users"),
    redditCommentId: v.string(),
  },
  handler: async (ctx, args) => {
    const orders = await ctx.db
      .query("upvoteOrders")
      .withIndex("by_reddit_comment", (q) => q.eq("redditCommentId", args.redditCommentId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .collect();

    return orders;
  },
});

/**
 * Query: Get upvote orders for multiple comments (for View All Comments modal)
 * More efficient than the thread-based query - just pass all comment IDs from the thread
 */
export const getUpvoteOrdersForComments = query({
  args: {
    userId: v.id("users"),
    redditCommentIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    // Fetch orders for all comment IDs in parallel
    const ordersPromises = args.redditCommentIds.map(async (commentId) => {
      return await ctx.db
        .query("upvoteOrders")
        .withIndex("by_reddit_comment", (q) => q.eq("redditCommentId", commentId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
    });

    const ordersArrays = await Promise.all(ordersPromises);
    // Flatten the array of arrays
    return ordersArrays.flat();
  },
});

/**
 * Query: Get upvote orders for a DIY post (by diyThreadId or crowdReplyPostTaskId)
 */
export const getUpvoteOrdersForDiyPost = query({
  args: {
    userId: v.id("users"),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    crowdReplyPostTaskId: v.optional(v.id("crowdReplyPostTasks")),
  },
  handler: async (ctx, args) => {
    let orders: Doc<"upvoteOrders">[] = [];

    // Try to find orders by diyThreadId
    if (args.diyThreadId) {
      const diyOrders = await ctx.db
        .query("upvoteOrders")
        .withIndex("by_diy_thread", (q) => q.eq("diyThreadId", args.diyThreadId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
      orders = [...orders, ...diyOrders];
    }

    // Try to find orders by crowdReplyPostTaskId
    if (args.crowdReplyPostTaskId) {
      const postTaskOrders = await ctx.db
        .query("upvoteOrders")
        .withIndex("by_post_task", (q) => q.eq("crowdReplyPostTaskId", args.crowdReplyPostTaskId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
      orders = [...orders, ...postTaskOrders];
    }

    if (orders.length <= 1) {
      return orders;
    }

    const seen = new Set<string>();
    const deduped: Doc<"upvoteOrders">[] = [];

    for (const order of orders) {
      if (!seen.has(order._id)) {
        seen.add(order._id);
        deduped.push(order);
      }
    }

    return deduped;
  },
});

/**
 * Query: Get upvote orders for multiple post tasks (for bulk fetching)
 */
export const getUpvoteOrdersForPostTasks = query({
  args: {
    userId: v.id("users"),
    postTaskIds: v.array(v.id("crowdReplyPostTasks")),
  },
  handler: async (ctx, args) => {
    const ordersPromises = args.postTaskIds.map(async (postTaskId) => {
      return await ctx.db
        .query("upvoteOrders")
        .withIndex("by_post_task", (q) => q.eq("crowdReplyPostTaskId", postTaskId))
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();
    });

    const ordersArrays = await Promise.all(ordersPromises);
    return ordersArrays.flat();
  },
});

/**
 * Query: Get all pending upvote orders for status polling
 */
export const getPendingUpvoteOrders = internalQuery({
  handler: async (ctx) => {
    const pendingOrders = await ctx.db
      .query("upvoteOrders")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();

    return pendingOrders;
  },
});

/**
 * Action: Check upvote order status from BuyUpvotes API
 */
export const checkUpvoteOrderStatus = action({
  args: {
    userId: v.id("users"),
    upvoteOrderId: v.id("upvoteOrders"),
  },
  handler: async (ctx, args): Promise<{ status: "pending" | "completed" | "cancelled" | "failed"; votesDelivered: number }> => {
    // Get order from database
    const order = await ctx.runQuery(internal.upvoteOrders.getUpvoteOrder, {
      upvoteOrderId: args.upvoteOrderId,
    });

    if (!order) {
      throw new Error("Upvote order not found");
    }

    if (order.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    // Skip API call for test orders
    if (order.orderId.startsWith("test_")) {
      // Test mode: Simulate completion after 5 minutes
      const orderAge: number = Date.now() - order.createdAt;
      const isCompleted: boolean = orderAge > 5 * 60 * 1000; // 5 minutes

      await ctx.runMutation(internal.upvoteOrders.updateUpvoteOrderStatus, {
        upvoteOrderId: args.upvoteOrderId,
        status: isCompleted ? "completed" : "pending",
        votesDelivered: isCompleted ? order.quantity : Math.floor(order.quantity * 0.5),
        buyUpvotesResponse: {
          message: "Test mode simulation",
          order_number: order.orderId,
          status: isCompleted ? "Completed" : "In progress",
          vote_quantity: order.quantity,
          votes_delivered: isCompleted ? order.quantity : Math.floor(order.quantity * 0.5),
        },
      });

      return {
        status: isCompleted ? "completed" : "pending",
        votesDelivered: isCompleted ? order.quantity : Math.floor(order.quantity * 0.5),
      };
    }

    // Production: Call BuyUpvotes status API
    const response = await fetch(`${BUYUPVOTES_API_URL}/upvote_order/status/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": BUYUPVOTES_API_KEY,
      },
      body: JSON.stringify({
        order_number: order.orderId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
      throw new Error(`BuyUpvotes API error: ${errorData.message || response.statusText}`);
    }

    const statusData = await response.json();

    // Map BuyUpvotes status to our system status
    let newStatus: "pending" | "completed" | "cancelled" | "failed" = "pending";
    if (statusData.status === "Completed") {
      newStatus = "completed";
    } else if (statusData.status === "Cancelled") {
      newStatus = "cancelled";
    } else if (statusData.status === "In progress") {
      newStatus = "pending";
    }

    // Update order in database
    await ctx.runMutation(internal.upvoteOrders.updateUpvoteOrderStatus, {
      upvoteOrderId: args.upvoteOrderId,
      status: newStatus,
      votesDelivered: statusData.votes_delivered,
      buyUpvotesResponse: statusData,
    });

    return {
      status: newStatus,
      votesDelivered: statusData.votes_delivered,
    };
  },
});

/**
 * Internal query: Get upvote order by ID
 */
export const getUpvoteOrder = internalQuery({
  args: {
    upvoteOrderId: v.id("upvoteOrders"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.upvoteOrderId);
  },
});

/**
 * Internal mutation: Update upvote order status
 */
export const updateUpvoteOrderStatus = internalMutation({
  args: {
    upvoteOrderId: v.id("upvoteOrders"),
    status: upvoteOrdersTableFields.status,
    votesDelivered: v.optional(v.number()),
    buyUpvotesResponse: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const updates: any = {
      status: args.status,
      lastStatusCheck: Date.now(),
      updatedAt: Date.now(),
    };

    if (args.votesDelivered !== undefined) {
      updates.votesDelivered = args.votesDelivered;
    }

    if (args.buyUpvotesResponse !== undefined) {
      updates.buyUpvotesResponse = args.buyUpvotesResponse;
    }

    if (args.status === "completed" || args.status === "cancelled") {
      updates.completedAt = Date.now();
    }

    await ctx.db.patch(args.upvoteOrderId, updates);
  },
});

/**
 * Action: Cancel upvote order
 */
export const cancelUpvoteOrder = action({
  args: {
    userId: v.id("users"),
    upvoteOrderId: v.id("upvoteOrders"),
  },
  handler: async (ctx, args) => {
    // Get order from database
    const order = await ctx.runQuery(internal.upvoteOrders.getUpvoteOrder, {
      upvoteOrderId: args.upvoteOrderId,
    });

    if (!order) {
      throw new Error("Upvote order not found");
    }

    if (order.userId !== args.userId) {
      throw new Error("You don't have permission to perform this action.");
    }

    if (order.status !== "pending") {
      throw new Error("Can only cancel pending orders");
    }

    // Skip API call for test orders
    if (!order.orderId.startsWith("test_")) {
      // Production: Call BuyUpvotes cancel API
      const response = await fetch(`${BUYUPVOTES_API_URL}/upvote_order/cancel/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": BUYUPVOTES_API_KEY,
        },
        body: JSON.stringify({
          order_number: order.orderId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
        throw new Error(`BuyUpvotes API error: ${errorData.message || response.statusText}`);
      }
    }

    // Update order status to cancelled
    await ctx.runMutation(internal.upvoteOrders.updateUpvoteOrderStatus, {
      upvoteOrderId: args.upvoteOrderId,
      status: "cancelled",
      buyUpvotesResponse: { message: "Order cancelled" },
    });

    return { success: true };
  },
});
