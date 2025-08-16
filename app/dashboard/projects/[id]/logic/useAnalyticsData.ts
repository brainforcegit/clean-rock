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
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Get project scan runs for keywords scanned per run chart
  const scanRuns = useQuery(
    api.projectScanRuns.getProjectScanRuns,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Get project data to know total keywords
  const project = useQuery(
    api.projects.getProject,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Transform and memoize the data
  const analyticsData = useMemo(() => {
    // Transform rankingDistribution object to chart data array
    const distributionData = rankingDistribution ? Object.entries(rankingDistribution).map(([range, count]) => {
      const colors = {
        "1": "#facc15", // yellow
        "2-3": "#22c55e", // green
        "4-5": "#3b82f6", // blue
        "6-10": "#f97316", // orange
        "11-20": "#ef4444", // red
        "Not ranked": "#6b7280" // gray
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
    
    const hasDistributionData = distributionData.some(item => item.count > 0);
    const totalRankings = distributionData.reduce((sum, item) => sum + item.count, 0);

    // Transform scan runs to keywords scanned per run data
    const growthData = scanRuns && project
      ? scanRuns
          .filter(run => run.status === "completed")
          .map((run, index) => ({
            date: `Scan ${index + 1}`,
            keywords: project.keywords.length, // Each completed scan processes all project keywords
            scans: index + 1 // Running count of scans
          }))
      : [];

    return {
      // Ranking distribution chart data
      rankingDistributionData: distributionData,
      distributionHasData: hasDistributionData,
      totalRankings,

      // Keywords growth chart data  
      keywordsGrowthData: growthData,
      growthHasData: growthData.length > 0,
      growthYAxisRange: { 
        min: 0, 
        max: Math.max(10, ...growthData.map(d => d.keywords)) + 2 
      },
      totalGrowthDataPoints: growthData.length,

      // Loading states
      isDistributionLoading: rankingDistribution === undefined,
      isGrowthLoading: scanRuns === undefined || project === undefined,
      isLoading: rankingDistribution === undefined || scanRuns === undefined || project === undefined,
    };
  }, [rankingDistribution, scanRuns, project]);

  return analyticsData;
}