"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

// Hook to get DIY threads for a project
export const useDiyThreads = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.diyRedditThreads.getDiyThreads,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

// Hook to add a new DIY thread
export const useAddDiyThread = () => {
  return useMutation(api.diyRedditThreads.addDiyThread);
};

// Hook to save AI reply for DIY thread
export const useSaveDiyAIReply = () => {
  return useMutation(api.diyRedditThreads.saveDiyAIReply);
};

// Hook to mark DIY thread as replied
export const useMarkDiyAsReplied = () => {
  return useMutation(api.diyRedditThreads.markDiyAsReplied);
};

// Hook to toggle archive status for DIY thread
export const useToggleDiyThreadArchive = () => {
  return useMutation(api.diyRedditThreads.toggleDiyThreadArchive);
};

// Hook to delete DIY thread
export const useDeleteDiyThread = () => {
  return useMutation(api.diyRedditThreads.deleteDiyThread);
};