"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

export function useRankingTrends(projectId: Id<"projects">, timeFilter: string = "30d") {
  const user = useCurrentConvexUser();

  // Convert timeFilter to days
  const days = useMemo(() => {
    switch (timeFilter) {
      case "7d": return 7;
      case "30d": return 30;
      case "90d": return 90;
      case "1y": return 365;
      default: return 30;
    }
  }, [timeFilter]);

  // Get project data to use keywords for trends
  const project = useQuery(
    api.projects.getProject,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // For now, get trends for the first keyword as a placeholder
  // TODO: Implement proper multi-keyword trends aggregation
  const firstKeyword = project?.keywords?.[0];
  const keywordHistory = useQuery(
    api.projects.getKeywordHistory,
    user?._id && firstKeyword ? { 
      projectId, 
      keyword: firstKeyword, 
      userId: user._id, 
      limit: days 
    } : "skip"
  );

  // Transform data for chart display
  const chartData = useMemo(() => {
    if (!keywordHistory || keywordHistory.length === 0) return [];

    const maxRank = 20; // Cap rankings at 20 for inversion calculation

    return keywordHistory.map(dataPoint => ({
      date: new Date(dataPoint.scanDate).toISOString().split('T')[0], // Format as YYYY-MM-DD
      // Raw rankings for line charts and tooltips
      ChatGPT_raw: dataPoint.chatgpt,
      Perplexity_raw: dataPoint.perplexity,
      Claude_raw: dataPoint.claude,
      Gemini_raw: dataPoint.gemini,
      // Inverted rankings for bar charts (lower rank = taller bar)
      ChatGPT: dataPoint.chatgpt ? (maxRank + 1 - dataPoint.chatgpt) : null,
      Perplexity: dataPoint.perplexity ? (maxRank + 1 - dataPoint.perplexity) : null,
      Claude: dataPoint.claude ? (maxRank + 1 - dataPoint.claude) : null,
      Gemini: dataPoint.gemini ? (maxRank + 1 - dataPoint.gemini) : null,
      keywords: 1 // Single keyword for now
    })).filter(dataPoint => {
      // Only include data points that have at least one ranking
      return [dataPoint.ChatGPT_raw, dataPoint.Perplexity_raw, dataPoint.Claude_raw, dataPoint.Gemini_raw]
        .some(value => value !== null);
    });
  }, [keywordHistory]);

  // Calculate dynamic Y-axis range based on inverted data for bars
  const yAxisRange = useMemo(() => {
    if (!chartData.length) return { min: 0, max: 20 };

    const allInvertedValues = chartData.flatMap(dataPoint => 
      [dataPoint.ChatGPT, dataPoint.Perplexity, dataPoint.Claude, dataPoint.Gemini]
        .filter((value): value is number => value !== null)
    );

    if (allInvertedValues.length === 0) return { min: 0, max: 20 };

    const max = Math.ceil(Math.max(...allInvertedValues)) + 1; // +1 for some top padding
    
    return { 
      min: 0, // Always start from 0 for bars
      max: Math.max(20, max)   // Never go below 20 for minimum scale
    };
  }, [chartData]);

  // Calculate which engines have data for dynamic legend/chart rendering
  const availableEngines = useMemo(() => {
    if (!chartData.length) return [];

    const engines = {
      ChatGPT: false,
      Perplexity: false,
      Claude: false,
      Gemini: false
    };

    chartData.forEach(dataPoint => {
      if (dataPoint.ChatGPT_raw !== null) engines.ChatGPT = true;
      if (dataPoint.Perplexity_raw !== null) engines.Perplexity = true;
      if (dataPoint.Claude_raw !== null) engines.Claude = true;
      if (dataPoint.Gemini_raw !== null) engines.Gemini = true;
    });

    return Object.entries(engines)
      .filter(([_, hasData]) => hasData)
      .map(([engine, _]) => engine);
  }, [chartData]);

  return {
    chartData,
    availableEngines,
    yAxisRange,
    isLoading: keywordHistory === undefined,
    hasData: chartData.length > 0,
    totalDataPoints: chartData.length
  };
}