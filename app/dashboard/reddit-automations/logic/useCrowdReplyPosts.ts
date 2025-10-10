"use client";

import { useAction, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

export const useCrowdReplyPostTasks = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined,
) => {
  return useQuery(
    api.crowdReplyIntegration.getCrowdReplyPostTasks,
    projectId && userId ? { projectId, userId } : "skip",
  );
};

export const useSubmitCrowdReplyPost = () => {
  return useAction(api.crowdReplyIntegration.submitPostToCrowdReply);
};

export const useManualCrowdReplyPostStatus = () => {
  return useAction(api.crowdReplyPostStatus.manualCheckCrowdReplyPostStatus);
};
