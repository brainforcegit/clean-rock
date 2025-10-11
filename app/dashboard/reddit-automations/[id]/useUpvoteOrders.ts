import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Doc, Id } from "../../../../convex/_generated/dataModel";

export const useUpvoteOrders = (projectId?: Id<"redditAutomationProjects">, userId?: Id<"users">) => {
  return useQuery(
    api.upvoteOrders.getUpvoteOrdersForComments as any,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

export const useUpvoteOrdersForDiyPost = (diyThreadId?: Id<"diyRedditThreads">, crowdReplyPostTaskId?: Id<"crowdReplyPostTasks">, userId?: Id<"users">) => {
  return useQuery(
    api.upvoteOrders.getUpvoteOrdersForDiyPost,
    userId ? { userId, diyThreadId, crowdReplyPostTaskId } : "skip"
  );
};

export const useSubmitUpvoteOrder = () => {
  return useAction(api.upvoteOrders.submitUpvoteOrder);
};

export const useUpvoteOrdersForPostTasks = (postTaskIds: Id<"crowdReplyPostTasks">[], userId?: Id<"users">) => {
  // Fetch upvote orders for all post tasks
  return useQuery(
    api.upvoteOrders.getUpvoteOrdersForPostTasks,
    userId && postTaskIds.length > 0 ? { userId, postTaskIds } : "skip"
  );
};
