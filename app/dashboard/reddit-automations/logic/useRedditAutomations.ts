"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

export interface CreateRedditProjectArgs {
  name: string;
  keywordSource: "domain_extraction" | "manual_entry";
  domains?: string[];
  keywords?: string[];
  testMode?: boolean;
  description?: string;
}

export const useRedditProjects = (userId: Id<"users"> | undefined) => {
  return useQuery(
    api.redditAutomations.getUserProjects,
    userId ? { userId } : "skip"
  );
};

export const useRedditProjectsWithMetrics = (userId: Id<"users"> | undefined) => {
  return useQuery(
    api.redditAutomations.getUserProjectsWithMetrics,
    userId ? { userId } : "skip"
  );
};

export const useCreateRedditProject = () => {
  return useMutation(api.redditAutomations.createProject);
};

export const useGetRedditProject = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.redditAutomations.getProject,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

export const useUpdateRedditProject = () => {
  return useMutation(api.redditAutomations.updateProjectProgress);
};

export const useDeleteRedditProject = () => {
  return useMutation(api.redditAutomations.deleteProject);
};

export const useRedditProjectLogs = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.redditAutomations.getProjectLogs,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

export const useRedditThreads = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.redditAutomations.getProjectThreads,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

export const useRedditComments = (
  threadId: Id<"redditThreads"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.redditAutomations.getThreadComments,
    threadId && userId ? { threadId, userId } : "skip"
  );
};

export const useRescanProject = () => {
  return useMutation(api.redditAutomations.rescanProject);
};

export const useSaveAIReply = () => {
  return useMutation(api.redditAutomations.saveAIReply);
};

export const useMarkAsReplied = () => {
  return useMutation(api.redditAutomations.markAsReplied);
};

export const useUpdateBusinessDescription = () => {
  return useMutation(api.redditAutomations.updateBusinessDescription);
};

export const useUpdateProjectSettings = () => {
  return useMutation(api.redditAutomations.updateProjectSettings);
};

export const useToggleProjectPause = () => {
  return useMutation(api.redditAutomations.toggleProjectPause);
};

export const useUpdateProjectKeywords = () => {
  return useMutation(api.redditAutomations.updateProjectKeywords);
};

export const useToggleThreadArchive = () => {
  return useMutation(api.redditAutomations.toggleThreadArchive);
};

export const useChargeAIReplyCredits = () => {
  return useMutation(api.redditAutomations.chargeAIReplyCredits);
};

