"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";

interface ProjectStatsData {
  averageRanking: number | null;
  lastScanDate: string | null;
  totalScans: number;
  isLoading: boolean;
}

export const useProjectStats = (
  projectId: Id<"projects">,
  userId: Id<"users"> | undefined
): ProjectStatsData => {
  // Get aggregated keyword data for average ranking
  const keywordsData = useQuery(
    api.projects.getProjectKeywordsAggregated,
    userId ? { projectId, userId } : "skip"
  );

  // Get latest scan run for last scan date
  const latestScanRun = useQuery(
    api.projectScanRuns.getLatestScanRun,
    userId ? { projectId, userId } : "skip"
  );

  // Get all scan runs for total count
  const allScanRuns = useQuery(
    api.projectScanRuns.getProjectScanRuns,
    userId ? { projectId, userId } : "skip"
  );

  const isLoading = keywordsData === undefined || latestScanRun === undefined || allScanRuns === undefined;

  // Calculate average ranking across all keywords and engines
  const averageRanking = (() => {
    if (!keywordsData || keywordsData.length === 0) return null;

    const allValidRankings: number[] = [];
    
    keywordsData.forEach(keyword => {
      if (keyword.hasRankingData) {
        const validRanks = [
          keyword.searchEngines.chatgpt,
          keyword.searchEngines.perplexity,
          keyword.searchEngines.claude,
          keyword.searchEngines.gemini
        ].filter((rank): rank is number => rank !== null);
        
        allValidRankings.push(...validRanks);
      }
    });

    return allValidRankings.length > 0 
      ? Math.round(allValidRankings.reduce((sum, rank) => sum + rank, 0) / allValidRankings.length)
      : null;
  })();

  // Format last scan date
  const lastScanDate = latestScanRun?.completedAt 
    ? new Date(latestScanRun.completedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : latestScanRun?.startedAt
      ? "Running..."
      : null;

  return {
    averageRanking,
    lastScanDate,
    totalScans: allScanRuns?.length || 0,
    isLoading
  };
};