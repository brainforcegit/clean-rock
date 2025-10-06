"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

/**
 * CONSOLIDATED PROJECT DATA HOOK
 * Single source of truth for all project-related data
 * Replaces: useAnalyticsData, useProjectStats, useRankingTrends, useProjectKeywordData
 */
export function useProjectData(projectId: Id<"projects">, isShareMode: boolean = false) {
  const user = useCurrentConvexUser();

  // Core data queries - use isShareMode to bypass user authentication
  const project = useQuery(
    api.projects.getProject,
    isShareMode 
      ? { projectId, isShareMode: true }
      : user?._id 
        ? { projectId, userId: user._id } 
        : "skip"
  );

  const scanRuns = useQuery(
    api.projectScanRuns.getProjectScanRuns,
    isShareMode
      ? { projectId, isShareMode: true }
      : user?._id 
        ? { projectId, userId: user._id } 
        : "skip"
  );

  const keywordsData = useQuery(
    api.projects.getProjectKeywords,
    isShareMode
      ? { projectId, isShareMode: true }
      : user?._id 
        ? { projectId, userId: user._id } 
        : "skip"
  );

  const rankingDistribution = useQuery(
    api.projects.getProjectRankingDistribution,
    isShareMode
      ? { projectId, isShareMode: true }
      : user?._id 
        ? { projectId, userId: user._id } 
        : "skip"
  );

  // Latest scan data queries  
  const latestScanRun = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    isShareMode
      ? { scanRunId: "latest", projectId: projectId, isShareMode: true }
      : user?._id 
        ? { scanRunId: "latest", projectId: projectId, userId: user._id } 
        : "skip"
  );
  
  const previousScanRun = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    isShareMode
      ? { scanRunId: "previous", projectId: projectId, isShareMode: true }
      : user?._id 
        ? { scanRunId: "previous", projectId: projectId, userId: user._id } 
        : "skip"
  );

  // Memoized calculations
  const calculations = useMemo(() => {
    // Project stats
    const latestCompletedScan = scanRuns?.find(run => run.status === "completed");
    const averageRanking = (() => {
      if (!keywordsData || keywordsData.length === 0) return null;
      const allValidRankings = keywordsData.flatMap(keyword => 
        [keyword.chatgpt, keyword.perplexity, keyword.claude, keyword.gemini, keyword.google_ai_overview, (keyword as any).google_organic]
          .filter((rank): rank is number => rank !== null)
      );
      return allValidRankings.length > 0 
        ? Math.round(allValidRankings.reduce((sum, rank) => sum + rank, 0) / allValidRankings.length)
        : null;
    })();

    const lastScanDate = latestCompletedScan?.completedAt 
      ? new Date(latestCompletedScan.completedAt).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        })
      : latestCompletedScan?.startedAt ? "Running..." : null;

    // Analytics data
    const distributionData = rankingDistribution ? Object.entries(rankingDistribution).map(([range, count]) => {
      const colors = {
        "1": "#facc15", "2-3": "#22c55e", "4-5": "#3b82f6", 
        "6-10": "#f97316", "11-20": "#ef4444", "Not ranked": "#6b7280"
      };
      
      const totalRankings = Object.values(rankingDistribution).reduce((sum, c) => sum + (c as number), 0);
      const percentage = totalRankings > 0 ? ((count as number) / totalRankings) * 100 : 0;
      
      return {
        position: range,
        count: count as number,
        percentage: Math.round(percentage * 100) / 100,
        color: colors[range as keyof typeof colors] || "#6b7280"
      };
    }) : [];

    const growthData = scanRuns && project
      ? scanRuns
          .filter(run => run.status === "completed")
          .map((run, index) => ({
            date: `Scan ${index + 1}`,
            keywords: project.keywords.length,
            scans: index + 1
          }))
      : [];

    // Keyword data with rankings
    let hasAnyEngineErrors = false;
    const keywordDataWithRankings = (() => {
      if (latestScanRun && latestScanRun.length > 0) {
        return latestScanRun.map((current) => {
          const currentRankings = {
            chatgpt: current.engines.chatgpt?.projectRank || null,
            perplexity: current.engines.perplexity?.projectRank || null,
            claude: current.engines.claude?.projectRank || null,
            gemini: current.engines.gemini?.projectRank || null,
            google_ai_overview: current.engines.google_ai_overview?.projectRank || null,
            google_organic: (current.engines as any).google_organic?.projectRank || null,
          };

          // Determine engine error states for this keyword
          const errorEngines: string[] = [];
          const check = (e: any) => {
            if (!e) return false;
            const rankingsEmpty = !e.rankings || e.rankings.length === 0;
            const sourcesEmpty = !e.sources || e.sources.length === 0;
            return e.status === 'failed' || (rankingsEmpty && sourcesEmpty && !!e.error);
          };
          if (check(current.engines.chatgpt)) errorEngines.push('chatgpt');
          if (check(current.engines.perplexity)) errorEngines.push('perplexity');
          if (check(current.engines.claude)) errorEngines.push('claude');
          if (check(current.engines.gemini)) errorEngines.push('gemini');
          if (check(current.engines.google_ai_overview)) errorEngines.push('google_ai_overview');
          if (check((current.engines as any).google_organic)) errorEngines.push('google_organic');
          const hasError = errorEngines.length > 0;
          if (hasError) hasAnyEngineErrors = true;

          const currentValidRanks = Object.values(currentRankings).filter(r => r !== null) as number[];
          const currentScanAverage = currentValidRanks.length > 0 
            ? currentValidRanks.reduce((sum, rank) => sum + rank, 0) / currentValidRanks.length
            : null;

          const previousKeywordData = previousScanRun?.find(prev => prev.keyword === current.keyword);
          let previousScanAverage: number | null = null;
          if (previousKeywordData) {
            const prevRankings = {
              chatgpt: previousKeywordData.engines.chatgpt?.projectRank || null,
              perplexity: previousKeywordData.engines.perplexity?.projectRank || null,
              claude: previousKeywordData.engines.claude?.projectRank || null,
              gemini: previousKeywordData.engines.gemini?.projectRank || null,
              google_ai_overview: previousKeywordData.engines.google_ai_overview?.projectRank || null,
              google_organic: (previousKeywordData.engines as any).google_organic?.projectRank || null,
            };
            const prevValidRanks = Object.values(prevRankings).filter(r => r !== null) as number[];
            previousScanAverage = prevValidRanks.length > 0 
              ? prevValidRanks.reduce((sum, rank) => sum + rank, 0) / prevValidRanks.length
              : null;
          }

          const positionChange = (currentScanAverage && previousScanAverage) 
            ? Math.round((currentScanAverage - previousScanAverage) * 10) / 10
            : 0;

          const projectKeywordData = keywordsData?.find(pk => pk.keyword === current.keyword);
          const comprehensiveAverage = projectKeywordData?.averageRank || currentScanAverage;
          const totalScans = projectKeywordData?.totalScans || (currentScanAverage ? 1 : 0);
          const bestRank = currentValidRanks.length > 0 ? Math.min(...currentValidRanks) : null;

          return {
            keyword: current.keyword,
            currentRankings,
            currentScanAverage,
            previousScanAverage,
            positionChange,
            comprehensiveAverage,
            totalScans,
            bestRank,
            lastScanned: current.lastScanned,
            hasError,
            errorEngines,
          };
        });
      } else if (project?.keywords) {
        return project.keywords.map((keyword) => ({
          keyword,
          currentRankings: { chatgpt: null, perplexity: null, claude: null, gemini: null, google_ai_overview: null, google_organic: null },
          currentScanAverage: null,
          previousScanAverage: null,
          positionChange: 0,
          comprehensiveAverage: null,
          totalScans: 0,
          bestRank: null,
          lastScanned: null,
          hasError: false,
          errorEngines: [],
        }));
      }
      return [];
    })();

    return {
      // Project stats
      averageRanking,
      lastScanDate,
      totalScans: scanRuns?.length || 0,
      
      // Analytics
      distributionData,
      distributionHasData: distributionData.some(item => item.count > 0),
      totalRankings: distributionData.reduce((sum, item) => sum + item.count, 0),
      
      // Growth data
      growthData,
      growthHasData: growthData.length > 0,
      
      // Keywords
      keywordDataWithRankings,
      hasAnyEngineErrors,
    };
  }, [project, scanRuns, keywordsData, rankingDistribution, latestScanRun, previousScanRun]);

  return {
    // Raw data
    project,
    scanRuns: scanRuns || [],
    keywordsData: keywordsData || [],
    
    // Calculated data
    ...calculations,
    
    // Loading states
    isLoading: project === undefined || scanRuns === undefined || keywordsData === undefined,
    isDistributionLoading: rankingDistribution === undefined,
  };
}

/**
 * Get historical chart data for a specific keyword
 * Simplified version of useRankingTrends for single keyword
 */
export function useKeywordHistory(projectId: Id<"projects">, keyword: string, limit: number = 30, isShareMode: boolean = false) {
  const user = useCurrentConvexUser();
  
  const keywordHistory = useQuery(
    api.keywordEngineScans.getKeywordHistory,
    isShareMode
      ? keyword && projectId
        ? { keyword, projectId, isShareMode: true, limit }
        : "skip"
      : user?._id && keyword && projectId
        ? { keyword, projectId, userId: user._id, limit }
        : "skip"
  );

  return useMemo(() => {
    if (!keywordHistory) return [];

    return keywordHistory.map((scan) => {
      const rankings = {
        chatgpt: scan.engines.chatgpt?.projectRank || null,
        perplexity: scan.engines.perplexity?.projectRank || null,
        claude: scan.engines.claude?.projectRank || null,
        gemini: scan.engines.gemini?.projectRank || null,
        google_ai_overview: scan.engines.google_ai_overview?.projectRank || null,
        google_organic: scan.engines.google_organic?.projectRank || null,
      };

      const validRanks = Object.values(rankings).filter(rank => rank !== null) as number[];
      const scanAverage = validRanks.length > 0 
        ? validRanks.reduce((sum, rank) => sum + rank, 0) / validRanks.length
        : null;

      return {
        date: new Date(scan.scanDate).toISOString().split('T')[0],
        dateFormatted: new Date(scan.scanDate).toLocaleDateString('en-US', { 
          month: 'short', day: 'numeric' 
        }),
        chatgpt: rankings.chatgpt,
        perplexity: rankings.perplexity,
        claude: rankings.claude,
        gemini: rankings.gemini,
        google_ai_overview: rankings.google_ai_overview,
        google_organic: rankings.google_organic,
        scanAverage,
        scanRunId: scan.scanRunId,
      };
    }).reverse();
  }, [keywordHistory]);
}
