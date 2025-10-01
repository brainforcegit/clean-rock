import { useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export function useSubmitCommentReplyToCrowdReply() {
  const submitReply = useAction(api.crowdReplyIntegration.submitCommentReplyToCrowdReply);

  return {
    submitReply,
  };
}

export function useSubmitCommentReplyToBuyUpvotes() {
  const submitReply = useAction(api.buyUpvotesIntegration.submitCommentReplyToBuyUpvotes);

  return {
    submitReply,
  };
}

export function useManualCheckCommentReplyStatus() {
  const manualCheck = useAction(api.commentStatus.manualCheckCommentReplyStatus);

  return {
    manualCheck,
  };
}
