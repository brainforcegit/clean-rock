"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export const useRedditPlaybooks = (userId?: Id<"users">) => {
  const data = useQuery(
    api.redditAutomations.listUserPlaybooks,
    userId ? { userId } : "skip",
  );

  const playbooks = useMemo(() => data ?? [], [data]);
  return playbooks;
};

export const useRedditPlaybookMutations = () => {
  const createPlaybook = useMutation(api.redditAutomations.createPlaybook);
  const updatePlaybook = useMutation(api.redditAutomations.updatePlaybook);
  const deletePlaybook = useMutation(api.redditAutomations.deletePlaybook);

  return {
    createPlaybook,
    updatePlaybook,
    deletePlaybook,
  };
};

export const useRedditMatches = (
  params?: {
    playbookId?: Id<"redditAutomationsPlaybooks">;
    userId?: Id<"users">;
    status?: "pending" | "responded" | "completed" | "ignored";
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

export const useRedditReplies = (
  params?: {
    matchId?: Id<"redditAutomationsMatches">;
    userId?: Id<"users">;
  },
) => {
  const { matchId, userId } = params || {};
  const replies = useQuery(
    api.redditAutomations.getRepliesForMatch,
    matchId && userId
      ? {
          matchId,
          userId,
        }
      : "skip",
  );

  return replies ?? [];
};

export const useUpdateMatchStatus = () =>
  useMutation(api.redditAutomations.updateMatchStatus);

export const useRunPlaybookNow = () =>
  useAction(api.redditAutomations.runPlaybookOncePublic);
