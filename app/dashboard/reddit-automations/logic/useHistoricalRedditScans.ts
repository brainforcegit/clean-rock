"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

export interface CreateHistoricalScanArgs {
  userId: Id<"users">;
  projectId: Id<"redditAutomationProjects">;
  name: string;
  keywords: string[];
  searchSort: "top" | "relevance" | "comments";
  searchWindow: "all" | "year" | "month" | "week";
}

// Get historical scans for a project
export const useProjectHistoricalScans = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.reddit.historicalSearch.getProjectHistoricalScans,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

// Get a specific historical scan
export const useHistoricalScan = (
  scanId: Id<"historicalRedditScans"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.reddit.historicalSearch.getHistoricalScan,
    scanId && userId ? { scanId, userId } : "skip"
  );
};

// Get posts found by a specific scan
export const useHistoricalPostsByScan = (
  scanId: Id<"historicalRedditScans"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.reddit.historicalSearch.getHistoricalPostsByScan,
    scanId && userId ? { scanId, userId } : "skip"
  );
};

// Get all historical posts for a project
export const useProjectHistoricalPosts = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.reddit.historicalSearch.getProjectHistoricalPosts,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

// Create a new historical scan
export const useCreateHistoricalScan = () => {
  return useMutation(api.reddit.historicalSearch.createHistoricalScan);
};

// Save AI reply for a historical post
export const useSaveHistoricalPostAIReply = () => {
  return useMutation(api.reddit.historicalSearch.saveHistoricalPostAIReply);
};

// Toggle archive status for historical post
export const useToggleHistoricalPostArchive = () => {
  return useMutation(api.reddit.historicalSearch.toggleHistoricalPostArchive);
};
