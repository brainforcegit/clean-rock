import { useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

interface SubmitCommentArgs {
  threadId?: Id<"redditThreads">;
  postId?: Id<"realtimeRedditPosts">;
  diyThreadId?: Id<"diyRedditThreads">;
  userId: Id<"users">;
  redditUrl: string;
  commentContent: string;
  dataType: "serp" | "realtime" | "diy" | "historical";
}

export const useCrowdReplyIntegration = () => {
  const submitComment = useAction(api.crowdReplyIntegration.submitCommentToCrowdReply);

  const submitCommentToCrowdReply = async (args: SubmitCommentArgs) => {
    try {
      const result = await submitComment(args);
      return result;
    } catch (error) {
      console.error("Failed to submit comment to CrowdReply:", error);
      throw error;
    }
  };

  return {
    submitCommentToCrowdReply,
  };
};