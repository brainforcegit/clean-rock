import { httpAction } from "../_generated/server";
import { v } from "convex/values";
import { logInfo, logError } from "../utils/logger";

// Mock database to track emulated orders
const mockOrders = new Map<string, {
  orderNumber: string;
  status: "In progress" | "Completed";
  createdAt: number;
  service?: string;
  voteQuantity?: number;
  votesDelivered?: number;
}>();

// Generate mock order ID
function generateMockOrderId(): string {
  return Math.floor(Math.random() * 9000000 + 1000000).toString();
}

// Emulate comment order submission
export const sendComment = httpAction(async (ctx, request) => {
  try {
    logInfo("emulator.sendComment.start", undefined, {});

    const body = await request.json();

    logInfo("emulator.sendComment.request", undefined, {
      hasLink: !!body.link,
      hasContent: !!body.content,
      linkPreview: body.link ? body.link.substring(0, 50) : undefined,
      contentLength: body.content ? body.content.length : 0,
    });

    // Validate required fields (same as real API)
    if (!body.link || !body.content) {
      logError("emulator.sendComment.validation_failed", undefined, {
        missingLink: !body.link,
        missingContent: !body.content,
      });
      return new Response(
        JSON.stringify({ message: "Missing required fields: link and content" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    // Validate Reddit link format
    if (!body.link.includes('reddit.com')) {
      logError("emulator.sendComment.invalid_link", undefined, {
        link: body.link,
      });
      return new Response(
        JSON.stringify({ message: "Invalid Reddit link" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    // Generate mock order
    const orderNumber = generateMockOrderId();
    const currentTime = Date.now();

    logInfo("emulator.sendComment.order_created", undefined, {
      orderNumber,
      estimatedCompletionTime: new Date(currentTime + 2 * 60 * 1000).toISOString(),
    });

    // Store mock order in memory
    mockOrders.set(orderNumber, {
      orderNumber,
      status: "In progress", // Start as in progress, will become completed after delay
      createdAt: currentTime,
    });

    logInfo("emulator.sendComment.success", undefined, {
      orderNumber,
      totalMockOrders: mockOrders.size,
    });

    // Return success response matching BuyUpvotes API format
    return new Response(
      JSON.stringify({
        message: "Comment order submitted successfully",
        order_number: orderNumber
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logError("emulator.sendComment.fatal_error", undefined, {
      error: errorMessage,
    });

    return new Response(
      JSON.stringify({ message: "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
});

// Emulate comment order status check
export const checkStatus = httpAction(async (ctx, request) => {
  try {
    logInfo("emulator.checkStatus.start", undefined, {});

    const body = await request.json();

    logInfo("emulator.checkStatus.request", undefined, {
      hasOrderNumber: !!body.order_number,
      orderNumber: body.order_number,
    });

    // Validate required field
    if (!body.order_number) {
      logError("emulator.checkStatus.validation_failed", undefined, {
        missingOrderNumber: true,
      });
      return new Response(
        JSON.stringify({ message: "Missing required field: order_number" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    // In emulator mode, always return "Completed" status regardless of order ID
    // This matches the BuyUpvotes API format for comment order status
    logInfo("emulator.checkStatus.always_completed", undefined, {
      orderNumber: body.order_number,
      note: "Emulator always returns Completed status",
    });

    // Return status response matching BuyUpvotes API format from the docs
    return new Response(
      JSON.stringify({
        order_number: body.order_number,
        status: "Completed"
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logError("emulator.checkStatus.fatal_error", undefined, {
      error: errorMessage,
    });

    return new Response(
      JSON.stringify({ message: "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
});

// Emulate upvote order submission (for completeness, even though autopilot focuses on comments)
export const upvoteSubmit = httpAction(async (ctx, request) => {
  const body = await request.json();

  // Validate required fields
  if (!body.link || !body.quantity || !body.service || !body.speed) {
    return new Response(
      JSON.stringify({ message: "Missing required fields" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  // Generate mock order
  const orderNumber = generateMockOrderId();
  const currentTime = Date.now();

  // Store mock order
  mockOrders.set(orderNumber, {
    orderNumber,
    status: "In progress",
    createdAt: currentTime,
    service: `${body.service === 1 ? "Post" : "Comment"} ${body.service <= 2 ? "upvotes" : "downvotes"}`,
    voteQuantity: body.quantity,
    votesDelivered: 0
  });

  return new Response(
    JSON.stringify({
      message: "Order submitted successfully",
      order_number: orderNumber
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }
  );
});

// Emulate upvote order status check
export const upvoteStatus = httpAction(async (ctx, request) => {
  const body = await request.json();

  if (!body.order_number) {
    return new Response(
      JSON.stringify({ message: "Missing required field: order_number" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  const order = mockOrders.get(body.order_number);

  if (!order) {
    return new Response(
      JSON.stringify({ message: "Order not found" }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  // Auto-complete orders after 2 minutes
  const currentTime = Date.now();
  const twoMinutesInMs = 2 * 60 * 1000;

  if (currentTime - order.createdAt > twoMinutesInMs) {
    order.status = "Completed";
    order.votesDelivered = order.voteQuantity || 0;
  }

  return new Response(
    JSON.stringify({
      order_number: order.orderNumber,
      service: order.service,
      status: order.status,
      vote_quantity: order.voteQuantity,
      votes_delivered: order.votesDelivered
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }
  );
});