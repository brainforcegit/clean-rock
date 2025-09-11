"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCurrentConvexUser } from "./useCurrentConvexUser";
import type { Id } from "../../convex/_generated/dataModel";

export function useKeywordResearch() {
  const [input, setInput] = useState("");
  const user = useCurrentConvexUser();
  const userId = user?._id;
  const [isStarting, setIsStarting] = useState(false);

  const sessions = useQuery(
    api.keywordResearch.listSessions,
    userId ? { userId } : "skip"
  );

  const [selectedSessionId, setSelectedSessionId] = useState<Id<"keywordResearchSessions"> | null>(null);
  const results = useQuery(
    api.keywordResearch.getResults,
    userId && selectedSessionId ? { userId, sessionId: selectedSessionId } : "skip"
  );

  const startSession = useMutation(api.keywordResearch.startSession);
  const exploreRelatedInternal = useMutation(api.keywordResearch.processRelated);

  const history = useMemo(
    () => (sessions || []).map(s => ({ id: s._id as unknown as string, createdAt: s.createdAt, keywords: s.keywords, status: s.status, errorMessage: s.errorMessage })),
    [sessions]
  );

  const [autoSelectFirst, setAutoSelectFirst] = useState(true);
  useEffect(() => {
    if (!autoSelectFirst) return;
    if (sessions && sessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(sessions[0]._id as Id<"keywordResearchSessions">);
    }
  }, [sessions, selectedSessionId, autoSelectFirst]);

  const research = useCallback(async () => {
    const keywords = input.split(",").map(k => k.trim()).filter(Boolean);
    if (!userId || keywords.length === 0) return;
    setIsStarting(true);
    try {
      const id = await startSession({ userId, keywords });
      setSelectedSessionId(id as Id<"keywordResearchSessions">);
      setInput("");
    } finally {
      setIsStarting(false);
    }
  }, [input, userId, startSession]);

  const selectSession = useCallback((id: string) => {
    setSelectedSessionId(id as unknown as Id<"keywordResearchSessions">);
  }, []);

  const clearSelection = useCallback(() => {
    setAutoSelectFirst(false);
    setSelectedSessionId(null);
  }, []);

  return {
    input,
    setInput,
    sessionsLoading: sessions === undefined,
    resultsLoading: userId && selectedSessionId ? results === undefined : false,
    isStarting,
    error: null as string | null,
    results: results ?? [],
    research,
    history,
    selectSession,
    exploreRelated: async () => {
      if (!userId || !selectedSessionId) return;
      await exploreRelatedInternal({ userId, sessionId: selectedSessionId, limit: 10 } as any);
    },
    clearSelection,
    clearHistory: () => {},
    selectedSessionId,
    selectedSession: (sessions || []).find(s => s._id === selectedSessionId) || null,
  };
}
