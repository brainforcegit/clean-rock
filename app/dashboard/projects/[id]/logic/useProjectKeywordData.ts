"use client";

import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../../../../convex/_generated/api";
import { Id, Doc } from "../../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

// Simple types that match Convex schema exactly
type KeywordEngineResult = Doc<"keywordEngineScans">;
type ScanRun = Doc<"projectScanRuns">;

// UI-friendly keyword data (no complex transformations)
export interface ProjectKeywordData {
  keyword: string;
  // Current scan data (latest completed scan run)
  currentRankings: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
  };
  currentScanAverage: number | null;
  
  // Previous scan data (second-to-last completed scan run)  
  previousScanAverage: number | null;
  positionChange: number; // currentScanAverage - previousScanAverage (negative = improvement)
  
  // Historical comprehensive data
  comprehensiveAverage: number | null; // Average across ALL scans
  totalScans: number;
  bestRank: number | null;
  lastScanned: number | null;
}

// Historical data for tooltip chart
export interface KeywordHistoricalPoint {
  date: string;
  dateFormatted: string;
  chatgpt: number | null;
  perplexity: number | null;
  claude: number | null;
  gemini: number | null;
  scanAverage: number | null;
  scanRunId: string;
}

/**
 * SINGLE SOURCE OF TRUTH for all keyword data
 * Provides simple, type-safe access to keyword rankings with minimal processing
 */
export function useProjectKeywordData(projectId: Id<"projects">) {
  const user = useCurrentConvexUser();
  
  // Get the project data (includes basic keywords array)
  const project = useQuery(
    api.projects.getProject,
    user?._id && projectId ? { projectId, userId: user._id } : "skip"
  );
  
  // Get latest completed scan run
  const latestScanRun = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    user?._id && projectId ? { 
      scanRunId: "latest", 
      projectId: projectId, 
      userId: user._id 
    } : "skip"
  );
  
  // Get previous completed scan run  
  const previousScanRun = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    user?._id && projectId ? { 
      scanRunId: "previous", 
      projectId: projectId, 
      userId: user._id 
    } : "skip"
  );
  
  // Get project keywords for comprehensive averages (from existing Convex query)
  const projectKeywords = useQuery(
    api.projects.getProjectKeywords,
    user?._id && projectId ? { projectId, userId: user._id } : "skip"
  );

  return useMemo(() => {
    if (!user) return [];

    // If there are scan results, use them
    if (latestScanRun && latestScanRun.length > 0) {
      return latestScanRun.map((current): ProjectKeywordData => {
      // Current scan rankings
      const currentRankings = {
        chatgpt: current.engines.chatgpt?.projectRank || null,
        perplexity: current.engines.perplexity?.projectRank || null,
        claude: current.engines.claude?.projectRank || null,
        gemini: current.engines.gemini?.projectRank || null,
      };

      // Calculate current scan average
      const currentValidRanks = Object.values(currentRankings).filter(r => r !== null) as number[];
      const currentScanAverage = currentValidRanks.length > 0 
        ? currentValidRanks.reduce((sum, rank) => sum + rank, 0) / currentValidRanks.length
        : null;

      // Find previous scan data for this keyword
      const previousKeywordData = previousScanRun?.find(prev => prev.keyword === current.keyword);
      
      let previousScanAverage: number | null = null;
      if (previousKeywordData) {
        const prevRankings = {
          chatgpt: previousKeywordData.engines.chatgpt?.projectRank || null,
          perplexity: previousKeywordData.engines.perplexity?.projectRank || null,
          claude: previousKeywordData.engines.claude?.projectRank || null,
          gemini: previousKeywordData.engines.gemini?.projectRank || null,
        };
        const prevValidRanks = Object.values(prevRankings).filter(r => r !== null) as number[];
        previousScanAverage = prevValidRanks.length > 0 
          ? prevValidRanks.reduce((sum, rank) => sum + rank, 0) / prevValidRanks.length
          : null;
      }

      // Calculate position change (negative = improvement since lower rank is better)
      const positionChange = (currentScanAverage && previousScanAverage) 
        ? Math.round((currentScanAverage - previousScanAverage) * 10) / 10
        : 0;

      // Get comprehensive data from project keywords (simpler approach)
      const projectKeywordData = projectKeywords?.find(pk => pk.keyword === current.keyword);
      
      let comprehensiveAverage: number | null = null;
      let totalScans = 0;
      let bestRank: number | null = null;
      
      if (projectKeywordData) {
        // Use comprehensive averages from Convex projects query
        comprehensiveAverage = projectKeywordData.averageRank;
        totalScans = projectKeywordData.totalScans || 1;
        
        // Calculate best rank from current data
        bestRank = currentValidRanks.length > 0 ? Math.min(...currentValidRanks) : null;
      } else {
        // Fallback to current data if no project data
        comprehensiveAverage = currentScanAverage;
        totalScans = currentScanAverage ? 1 : 0;
        bestRank = currentValidRanks.length > 0 ? Math.min(...currentValidRanks) : null;
      }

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
      };
    });
    }

    // If no scan results but we have project keywords, show them with empty data
    if (project?.keywords && project.keywords.length > 0) {
      return project.keywords.map((keyword): ProjectKeywordData => ({
        keyword,
        currentRankings: {
          chatgpt: null,
          perplexity: null,
          claude: null,
          gemini: null,
        },
        currentScanAverage: null,
        previousScanAverage: null,
        positionChange: 0,
        comprehensiveAverage: null,
        totalScans: 0,
        bestRank: null,
        lastScanned: null,
      }));
    }

    // If no scans and no project keywords, return empty array
    return [];
  }, [latestScanRun, previousScanRun, project, projectKeywords, user]);
}

/**
 * Get historical chart data for a specific keyword
 */
export function useKeywordHistoricalData(
  projectId: Id<"projects">, 
  keyword: string
): KeywordHistoricalPoint[] {
  const user = useCurrentConvexUser();
  
  const keywordHistory = useQuery(
    api.keywordEngineScans.getKeywordHistory,
    user?._id && keyword && projectId
      ? { keyword, projectId, userId: user._id, limit: 30 }
      : "skip"
  );

  return useMemo(() => {
    if (!keywordHistory) return [];

    return keywordHistory.map((scan): KeywordHistoricalPoint => {
      const rankings = {
        chatgpt: scan.engines.chatgpt?.projectRank || null,
        perplexity: scan.engines.perplexity?.projectRank || null,
        claude: scan.engines.claude?.projectRank || null,
        gemini: scan.engines.gemini?.projectRank || null,
      };

      // Calculate average for this specific scan
      const validRanks = Object.values(rankings).filter(rank => rank !== null) as number[];
      const scanAverage = validRanks.length > 0 
        ? validRanks.reduce((sum, rank) => sum + rank, 0) / validRanks.length
        : null;

      return {
        date: new Date(scan.scanDate).toISOString().split('T')[0],
        dateFormatted: new Date(scan.scanDate).toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric' 
        }),
        chatgpt: rankings.chatgpt,
        perplexity: rankings.perplexity,
        claude: rankings.claude,
        gemini: rankings.gemini,
        scanAverage,
        scanRunId: scan.scanRunId,
      };
    }).reverse(); // Chronological order for chart
  }, [keywordHistory]);
}

// useScanRunAverage removed - now calculated directly in ScanCard from existing keywordResults