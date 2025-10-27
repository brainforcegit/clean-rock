"use client";

import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { toast } from "sonner";
import { extractConvexError } from "@/lib/convex-error-utils";
import type { UpvoteBoostConfig } from "../components/UpvoteBoostDialog";

interface UseUpvoteBoostProps {
  userId: Id<"users"> | undefined;
  projectId: Id<"redditAutomationProjects"> | undefined;
  testMode?: boolean;
}

export function useUpvoteBoost({ userId, projectId, testMode = false }: UseUpvoteBoostProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  const submitUpvoteOrder = useAction(api.upvoteOrders.submitUpvoteOrder);
  const checkStatus = useAction(api.upvoteOrders.checkUpvoteOrderStatus);
  const cancelOrder = useAction(api.upvoteOrders.cancelUpvoteOrder);

  const handleSubmitBoost = async (params: {
    targetType: "thread_comment" | "comment_reply" | "diy_post";
    dataType: "serp" | "realtime" | "diy" | "diy_posts" | "historical";
    threadId?: Id<"redditThreads">;
    realtimePostId?: Id<"realtimeRedditPosts">;
    diyThreadId?: Id<"diyRedditThreads">;
    commentReplyId?: Id<"commentReplies">;
    crowdReplyPostTaskId?: Id<"crowdReplyPostTasks">;
    redditCommentUrl: string;
    redditCommentId?: string;
    config: UpvoteBoostConfig;
  }) => {
    if (!userId || !projectId) {
      toast.error("User or project not found");
      return null;
    }

    setIsSubmitting(true);

    try {
      const result = await submitUpvoteOrder({
        userId,
        projectId,
        targetType: params.targetType,
        dataType: params.dataType,
        threadId: params.threadId,
        realtimePostId: params.realtimePostId,
        diyThreadId: params.diyThreadId,
        commentReplyId: params.commentReplyId,
        crowdReplyPostTaskId: params.crowdReplyPostTaskId,
        redditCommentUrl: params.redditCommentUrl,
        redditCommentId: params.redditCommentId ?? "",
        quantity: params.config.quantity,
        speed: params.config.speed,
        testMode,
      });

      toast.success("Upvote boost submitted!", {
        description: testMode
          ? `Test order created: ${params.config.quantity} upvotes (0 credits)`
          : `${params.config.quantity} upvotes ordered for ${result.creditsCharged} credits`,
      });

      return result;
    } catch (error) {
      console.error("Error submitting upvote boost:", error);
      toast.error("Failed to submit boost", {
        description: extractConvexError(error, "Unknown error occurred"),
      });
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckStatus = async (upvoteOrderId: Id<"upvoteOrders">) => {
    if (!userId) {
      toast.error("User not found");
      return null;
    }

    setIsCheckingStatus(true);

    try {
      const result = await checkStatus({
        userId,
        upvoteOrderId,
      });

      toast.success("Status updated", {
        description: `Order is ${result.status}. Votes delivered: ${result.votesDelivered}`,
      });

      return result;
    } catch (error) {
      console.error("Error checking status:", error);
      toast.error("Failed to check status", {
        description: extractConvexError(error, "Unknown error occurred"),
      });
      return null;
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleCancelOrder = async (upvoteOrderId: Id<"upvoteOrders">) => {
    if (!userId) {
      toast.error("User not found");
      return null;
    }

    try {
      await cancelOrder({
        userId,
        upvoteOrderId,
      });

      toast.success("Order cancelled", {
        description: "Upvote order has been cancelled successfully",
      });

      return true;
    } catch (error) {
      console.error("Error cancelling order:", error);
      toast.error("Failed to cancel order", {
        description: extractConvexError(error, "Unknown error occurred"),
      });
      return false;
    }
  };

  return {
    isSubmitting,
    isCheckingStatus,
    handleSubmitBoost,
    handleCheckStatus,
    handleCancelOrder,
  };
}
