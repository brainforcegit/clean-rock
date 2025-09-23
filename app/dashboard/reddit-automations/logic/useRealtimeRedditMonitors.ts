"use client";

import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

export interface CreateRealtimeMonitorArgs {
  projectId: Id<"redditAutomationProjects">;
  name: string;
  description?: string;
  keywords: string[];
  subreddits: string[];
  excludeSubreddits?: string[];
  allowNsfw?: boolean;
}

// Get monitors for a project
export const useProjectRealtimeMonitors = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.realtimeRedditMonitors.getProjectMonitors,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

// Get a specific monitor
export const useRealtimeMonitor = (
  monitorId: Id<"realtimeRedditMonitors"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.realtimeRedditMonitors.getMonitor,
    monitorId && userId ? { monitorId, userId } : "skip"
  );
};

// Get posts found by realtime monitors for a project
export const useProjectRealtimePosts = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined,
  limit?: number
) => {
  return useQuery(
    api.realtimeRedditMonitors.getProjectRealtimePosts,
    projectId && userId ? { projectId, userId, limit } : "skip"
  );
};

// Get posts found by a specific monitor
export const useMonitorPosts = (
  monitorId: Id<"realtimeRedditMonitors"> | undefined,
  userId: Id<"users"> | undefined,
  limit?: number
) => {
  return useQuery(
    api.realtimeRedditMonitors.getMonitorPosts,
    monitorId && userId ? { monitorId, userId, limit } : "skip"
  );
};

// Create a new realtime monitor
export const useCreateRealtimeMonitor = () => {
  return useMutation(api.realtimeRedditMonitors.createMonitor);
};

// Update monitor status
export const useUpdateMonitorStatus = () => {
  return useMutation(api.realtimeRedditMonitors.updateMonitorStatus);
};

// Update monitor details
export const useUpdateRealtimeMonitor = () => {
  return useMutation(api.realtimeRedditMonitors.updateMonitor);
};

// Delete monitor
export const useDeleteRealtimeMonitor = () => {
  return useMutation(api.realtimeRedditMonitors.deleteMonitor);
};

// Save AI reply for a realtime post
export const useSaveRealtimeAIReply = () => {
  return useMutation(api.realtimeRedditMonitors.saveAIReply);
};

// Mark realtime post as replied
export const useMarkRealtimeAsReplied = () => {
  return useMutation(api.realtimeRedditMonitors.markAsReplied);
};

// Toggle archive status for realtime post
export const useToggleRealtimePostArchive = () => {
  return useMutation(api.realtimeRedditMonitors.togglePostArchive);
};

// Manual poll trigger (for testing)
export const useManualPollMonitor = () => {
  return useAction(api.realtimeRedditPolling.manualPollMonitor);
};