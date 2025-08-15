"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

export function useAnalyticsData(projectId: Id<"projects">, timeFilter: string = "30d") {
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

  // Query ranking distribution data
  const rankingDistribution = useQuery(
    api.projects.getProjectRankingDistribution,
    user?._id ? { projectId, userId: user._id, days } : "skip"
  );

  // Query keywords growth data
  const keywordsGrowth = useQuery(
    api.projects.getProjectKeywordsGrowth,
    user?._id ? { projectId, userId: user._id, days } : "skip"
  );

  // Transform and memoize the data
  const analyticsData = useMemo(() => {
    const distributionData = rankingDistribution?.distributionData || [];
    const growthData = keywordsGrowth?.growthData || [];

    return {
      // Ranking distribution chart data
      rankingDistributionData: distributionData,
      distributionHasData: rankingDistribution?.hasData || false,
      totalRankings: rankingDistribution?.totalRankings || 0,

      // Keywords growth chart data  
      keywordsGrowthData: growthData,
      growthHasData: keywordsGrowth?.hasData || false,
      growthYAxisRange: keywordsGrowth?.yAxisRange || { min: 0, max: 50 },
      totalGrowthDataPoints: keywordsGrowth?.totalDataPoints || 0,

      // Loading states
      isDistributionLoading: rankingDistribution === undefined,
      isGrowthLoading: keywordsGrowth === undefined,
      isLoading: rankingDistribution === undefined || keywordsGrowth === undefined,
    };
  }, [rankingDistribution, keywordsGrowth]);

  return analyticsData;
}