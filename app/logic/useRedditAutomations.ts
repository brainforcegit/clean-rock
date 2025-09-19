"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export const useRedditPlaybooks = (userId?: Id<"users">) => {
  const result = useQuery(
    api.redditAutomations.listUserPlaybooks,
    userId ? { userId } : "skip",
  );

  return useMemo(() => result ?? [], [result]);
};

export const useDeletePlaybook = () =>
  useMutation(api.redditAutomations.deletePlaybook);

export const useRedditMatches = (
  params?: {
    playbookId?: Id<"redditAutomationsPlaybooks">;
    userId?: Id<"users">;
    status?: "pending" | "replied" | "archived";
  },
) => {
  const { playbookId, userId, status } = params || {};
  const matches = useQuery(
    api.redditAutomations.listMatches,
    playbookId && userId
      ? {
          playbookId,
          userId,
          status: status ?? undefined,
        }
      : "skip",
  );

  return matches ?? [];
};

export const useDiscoveryLogs = (
  params?: {
    playbookId?: Id<"redditAutomationsPlaybooks">;
    userId?: Id<"users">;
    limit?: number;
  },
) => {
  const { playbookId, userId, limit } = params || {};
  const logs = useQuery(
    api.redditAutomations.listDiscoveryLogs,
    playbookId && userId
      ? {
          playbookId,
          userId,
          limit,
        }
      : "skip",
  );

  return logs ?? [];
};

export const useUpdateMatchStatus = () =>
  useMutation(api.redditAutomations.updateMatchStatus);

export const usePreviewDiscovery = () =>
  useAction(api.redditAutomations.previewDiscovery);

export const useStartDiscovery = () =>
  useMutation(api.redditAutomations.startDiscovery);

export const useRerunDiscovery = () =>
  useAction(api.redditAutomations.rerunDiscovery);

export const useRunDiscovery = () =>
  useAction(api.redditAutomations.runDiscovery);

export const useGenerateAiReply = () =>
  useAction(api.redditAutomations.generateAiReply);

// Back-compat: some components expect a consolidated hook
// that returns commonly used mutations/actions together.
export const useRedditPlaybookMutations = () => {
  const start = useMutation(api.redditAutomations.startDiscovery);
  const rerun = useAction(api.redditAutomations.rerunDiscovery);
  const del = useMutation(api.redditAutomations.deletePlaybook);
  const updateStatus = useMutation(api.redditAutomations.updateMatchStatus);
  const genReply = useMutation(api.redditAutomations.generateAiReply);
  const preview = useAction(api.redditAutomations.previewDiscovery);
  const run = useAction(api.redditAutomations.runDiscovery);

  return {
    startDiscovery: start,
    rerunDiscovery: rerun,
    deletePlaybook: del,
    updateMatchStatus: updateStatus,
    generateAiReply: genReply,
    previewDiscovery: preview,
    runDiscovery: run,
  } as const;
};
