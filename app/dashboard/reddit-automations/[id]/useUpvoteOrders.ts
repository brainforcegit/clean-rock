import { useQuery, useMutation } from "convex/react";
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
  return useMutation(api.upvoteOrders.submitUpvoteOrder);
};

export const useUpvoteOrder = (upvoteOrderId: Id<"upvoteOrders">) => {
  return useQuery(api.upvoteOrders.getUpvoteOrder, { upvoteOrderId });
};

export const usePendingUpvoteOrders = (userId?: Id<"users">) => {
  return useQuery(api.upvoteOrders.getPendingUpvoteOrders, userId ? { userId } : "skip");
};
