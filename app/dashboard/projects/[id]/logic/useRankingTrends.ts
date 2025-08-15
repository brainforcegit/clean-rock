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

  // Query ranking trends data
  const rankingTrends = useQuery(
    api.projects.getProjectRankingTrends,
    user?._id ? { projectId, userId: user._id, days } : "skip"
  );

  // Transform data for chart display (invert rankings so higher = better on chart)
  const chartData = useMemo(() => {
    if (!rankingTrends?.trends) return [];

    return rankingTrends.trends.map(dataPoint => ({
      date: dataPoint.date,
      ChatGPT: dataPoint.ChatGPT ? 6 - dataPoint.ChatGPT : null,
      Perplexity: dataPoint.Perplexity ? 6 - dataPoint.Perplexity : null,
      Claude: dataPoint.Claude ? 6 - dataPoint.Claude : null,
      Gemini: dataPoint.Gemini ? 6 - dataPoint.Gemini : null,
      keywords: dataPoint.keywords
    })).filter(dataPoint => {
      // Only include data points that have at least one ranking
      return [dataPoint.ChatGPT, dataPoint.Perplexity, dataPoint.Claude, dataPoint.Gemini]
        .some(value => value !== null);
    });
  }, [rankingTrends]);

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
      if (dataPoint.ChatGPT !== null) engines.ChatGPT = true;
      if (dataPoint.Perplexity !== null) engines.Perplexity = true;
      if (dataPoint.Claude !== null) engines.Claude = true;
      if (dataPoint.Gemini !== null) engines.Gemini = true;
    });

    return Object.entries(engines)
      .filter(([_, hasData]) => hasData)
      .map(([engine, _]) => engine);
  }, [chartData]);

  return {
    chartData,
    availableEngines,
    isLoading: rankingTrends === undefined,
    hasData: rankingTrends?.hasAnyData || false,
    totalDataPoints: rankingTrends?.totalDataPoints || 0
  };
}