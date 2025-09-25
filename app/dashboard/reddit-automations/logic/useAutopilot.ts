"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

// Hook to toggle autopilot for a project
export const useToggleAutopilot = () => {
  return useMutation(api.autopilot.toggleProjectAutopilot);
};

// Hook to get autopilot status and stats for a project
export const useAutopilotStatus = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined
) => {
  return useQuery(
    api.autopilot.getProjectAutopilotStatus,
    projectId && userId ? { projectId, userId } : "skip"
  );
};

// Hook to get autopilot logs for a project
export const useAutopilotLogs = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined,
  limit?: number
) => {
  return useQuery(
    api.autopilot.getAutopilotLogs,
    projectId && userId ? { projectId, userId, limit } : "skip"
  );
};

// Hook to get autopilot activity (combined threads and posts)
export const useAutopilotActivity = (
  projectId: Id<"redditAutomationProjects"> | undefined,
  userId: Id<"users"> | undefined,
  limit?: number
) => {
  return useQuery(
    api.autopilot.getAutopilotActivity,
    projectId && userId ? { projectId, userId, limit } : "skip"
  );
};