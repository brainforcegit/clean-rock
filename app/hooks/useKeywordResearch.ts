"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCurrentConvexUser } from "./useCurrentConvexUser";
import type { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

export function useKeywordResearch() {
  const [input, setInput] = useState("");
  const user = useCurrentConvexUser();
  const userId = user?._id;
  const [isStarting, setIsStarting] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const sessions = useQuery(
    api.keywordResearch.listSessions,
    userId ? { userId } : "skip"
  );

  const [selectedSessionId, setSelectedSessionId] = useState<Id<"keywordResearchSessions"> | null>(null);
  const results = useQuery(
    api.keywordResearch.getResults,
    userId && selectedSessionId ? { userId, sessionId: selectedSessionId } : "skip"
  );

  const startSession = useMutation((api as any).keywordResearch.startSession);
  const startDomainSession = useMutation((api as any).keywordResearch.startDomainSession);
  const exploreRelatedInternal = useAction(api.keywordResearch.exploreRelated);
  const loadMoreDomainInternal = useAction((api as any).keywordResearch.loadMoreDomainKeywords);
  const editSessionKeywordsAction = useAction(api.keywordResearch.editSessionKeywords);
  const [isExploring, setIsExploring] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isEditingKeywords, setIsEditingKeywords] = useState(false);
  const clearUserHistory = useMutation(api.keywordResearch.clearUserHistory as any);

  const history = useMemo(
    () => (sessions || []).map(s => ({
      id: s._id as unknown as string,
      createdAt: s.createdAt,
      keywords: s.keywords,
      status: s.status as any,
      errorMessage: s.errorMessage,
      mode: (s as any).mode,
      seedDomain: (s as any).seedDomain,
    })),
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
    let keywords = input.split(",").map(k => k.trim()).filter(Boolean);
    if (keywords.length > 20) {
      keywords = keywords.slice(0, 20);
      setErrMsg("Limited to 20 keywords; extra were ignored.");
    } else {
      setErrMsg(null);
    }
    if (!userId || keywords.length === 0) return;
    setIsStarting(true);
    try {
      const res: any = await startSession({ userId, keywords });
      if (res?.ok && res.sessionId) {
        setSelectedSessionId(res.sessionId as Id<"keywordResearchSessions">);
        setInput("");
      } else {
        redToast(friendly(res?.error, "Not enough credits to start scan."));
      }
    } catch (e: any) {
      redToast(friendly(e, "Not enough credits to start scan."));
    } finally {
      setIsStarting(false);
    }
  }, [input, userId, startSession]);

  const discoverDomain = useCallback(async (domain: string, limit: number = 10) => {
    if (!userId) return;
    setIsStarting(true);
    try {
      const res: any = await startDomainSession({ userId, domain, limit } as any);
      if (res?.ok && res.sessionId) {
        setSelectedSessionId(res.sessionId as Id<"keywordResearchSessions">);
      } else {
        redToast(friendly(res?.error, "Not enough credits to discover domain keywords."));
      }
    } catch (e: any) {
      redToast(friendly(e, "Not enough credits to discover domain keywords."));
    } finally {
      setIsStarting(false);
    }
  }, [userId, startDomainSession]);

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
    error: errMsg,
    results: results ?? [],
    research,
    discoverDomain,
    history,
    selectSession,
    exploreRelated: async () => {
      if (!userId || !selectedSessionId) return;
      setIsExploring(true);
      try {
        await exploreRelatedInternal({ userId, sessionId: selectedSessionId, limit: 10 } as any);
      } catch (e: any) {
        redToast(friendly(e, "Not enough credits or provider error while exploring related keywords."));
      } finally {
        setIsExploring(false);
      }
    },
    loadMoreDomain: async () => {
      if (!userId || !selectedSessionId) return;
      setIsLoadingMore(true);
      try {
        const res: any = await loadMoreDomainInternal({ userId, sessionId: selectedSessionId, limit: 10 } as any);
        if (res && res.error) redToast(res.error);
      } finally {
        setIsLoadingMore(false);
      }
    },
    editSessionKeywords: async (newKeywords: string[]) => {
      if (!userId || !selectedSessionId) return;
      setIsEditingKeywords(true);
      try {
        await editSessionKeywordsAction({ userId, sessionId: selectedSessionId, keywords: newKeywords } as any);
      } catch (e: any) {
        redToast(friendly(e, "Not enough credits to add keywords."));
      } finally {
        setIsEditingKeywords(false);
      }
    },
    isEditingKeywords,
    isExploring,
    isLoadingMore,
    clearSelection,
    clearHistory: async () => {
      if (!userId) return;
      try {
        await clearUserHistory({ userId } as any);
      } finally {
        setAutoSelectFirst(false);
        setSelectedSessionId(null);
      }
    },
    selectedSessionId,
    selectedSession: (sessions || []).find(s => s._id === selectedSessionId) || null,
  };
}
  const redToast = (message: string) =>
    toast.error(message, {
      className: "bg-destructive text-white border border-destructive",
    });

  const friendly = (e: any, fallback: string) => {
    const msg = e?.data?.message || e?.message || e || "";
    if (typeof msg === "string") {
      if (msg.toLowerCase().includes("not enough credits")) return msg;
      if (msg.toLowerCase().includes("no ranked keywords")) return "No ranking keywords found for this domain in the selected locale.";
      if (msg.toLowerCase().includes("failed to fetch ranked keywords")) return "Couldn’t load more keywords right now. Please try again.";
      if (msg.toLowerCase().includes("dfs")) return "Our data provider returned an error. Please try again shortly.";
      return msg;
    }
    return fallback;
  };
