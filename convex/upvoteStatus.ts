import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

const BUYUPVOTES_API_KEY = process.env.BUYUPVOTES_API_KEY!;
const BUYUPVOTES_API_URL = "https://api.buyupvotes.io";

/**
 * Cron job: Poll pending upvote orders and update their status
 * Runs every 5 minutes
 */
export const pollPendingUpvoteOrders = internalAction({
  handler: async (ctx) => {
    try {
      console.log("[Cron] Starting upvote order status polling...");

      // Get all pending upvote orders
      const pendingOrders = await ctx.runQuery(internal.upvoteOrders.getPendingUpvoteOrders, {});

      if (pendingOrders.length === 0) {
        console.log("[Cron] No pending upvote orders to check");
        return;
      }

      console.log(`[Cron] Found ${pendingOrders.length} pending upvote orders`);

      let successCount = 0;
      let errorCount = 0;

      // Check status for each pending order
      for (const order of pendingOrders) {
        try {
          // Skip test orders - they're handled differently
          if (order.orderId.startsWith("test_")) {
            // Test mode: Auto-complete after 5 minutes
            const orderAge = Date.now() - order.createdAt;
            if (orderAge > 5 * 60 * 1000) {
              await ctx.runMutation(internal.upvoteOrders.updateUpvoteOrderStatus, {
                upvoteOrderId: order._id,
                status: "completed",
                votesDelivered: order.quantity,
                buyUpvotesResponse: {
                  message: "Test mode - auto-completed",
                  order_number: order.orderId,
                  status: "Completed",
                  vote_quantity: order.quantity,
                  votes_delivered: order.quantity,
                  service: "Comment upvotes",
                },
              });
              console.log(`[Cron] Test order ${order.orderId} auto-completed`);
              successCount++;
            }
            continue;
          }

          // Production: Check status via BuyUpvotes API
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
            throw new Error(`API returned ${response.status}: ${response.statusText}`);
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
            upvoteOrderId: order._id,
            status: newStatus,
            votesDelivered: statusData.votes_delivered,
            buyUpvotesResponse: statusData,
          });

          console.log(
            `[Cron] Updated order ${order.orderId}: ${newStatus} (${statusData.votes_delivered}/${order.quantity} votes)`
          );
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(
            `[Cron] Error checking order ${order.orderId}:`,
            error instanceof Error ? error.message : "Unknown error"
          );
        }

        // Add small delay between API calls to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      console.log(
        `[Cron] Upvote order polling complete: ${successCount} success, ${errorCount} errors`
      );
    } catch (error) {
      console.error(
        "[Cron] Fatal error in upvote order polling:",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  },
});
