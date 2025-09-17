"use client";

import { useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export const useRedditPlaybooks = (userId?: Id<"users">) => {
  const data = useQuery(
    api.redditEngagement.listUserPlaybooks,
    userId ? { userId } : "skip",
  );

  const playbooks = useMemo(() => data ?? [], [data]);
  return playbooks;
};

export const useRedditPlaybookMutations = () => {
  const createPlaybook = useMutation(api.redditEngagement.createPlaybook);
  const updatePlaybook = useMutation(api.redditEngagement.updatePlaybook);
  const deletePlaybook = useMutation(api.redditEngagement.deletePlaybook);

  return {
    createPlaybook,
    updatePlaybook,
    deletePlaybook,
  };
};

export const useRedditMatches = (
  params?: {
    playbookId?: Id<"redditPlaybooks">;
    userId?: Id<"users">;
    status?: "pending" | "responded" | "completed" | "ignored";
  },
) => {
  const { playbookId, userId, status } = params || {};
  const matches = useQuery(
    api.redditEngagement.listMatches,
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
    matchId?: Id<"redditMatches">;
    userId?: Id<"users">;
  },
) => {
  const { matchId, userId } = params || {};
  const replies = useQuery(
    api.redditEngagement.getRepliesForMatch,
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
  useMutation(api.redditEngagement.updateMatchStatus);

