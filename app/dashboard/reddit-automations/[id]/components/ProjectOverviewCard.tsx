"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Hash, TrendingUp, Globe, Activity, Star } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditThreads, useGetRedditProject } from "../../logic/useRedditAutomations";
import { useProjectRealtimePosts } from "../../logic/useRealtimeRedditMonitors";
import { useDiyThreads } from "../../logic/useDiyThreads";
import { useProjectHistoricalPosts } from "../../logic/useHistoricalRedditScans";
import { Id } from "../../../../../convex/_generated/dataModel";
import EditKeywordsModal from "../../components/EditKeywordsModal";

interface ProjectOverviewCardProps {
  project: {
    _id: string;
    name: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    domains?: string[];
    keywordSource: "domain_extraction" | "manual_entry";
    totalRedditThreads?: number;
    totalComments?: number;
    status?: string;
    testMode?: boolean;
  };
  variant?: "serp" | "realtime";
}

export default function ProjectOverviewCard({
  project,
  variant = "serp",
}: ProjectOverviewCardProps) {
  const [isEditKeywordsModalOpen, setIsEditKeywordsModalOpen] = useState(false);

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleViewAllKeywords = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditKeywordsModalOpen(true);
  };

  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  // Fetch all 4 thread sources
  const serpThreads = useRedditThreads(projectId, convexUser?._id);
  const realtimePosts = useProjectRealtimePosts(projectId, convexUser?._id);
  const diyThreads = useDiyThreads(projectId, convexUser?._id);
  const historicalPosts = useProjectHistoricalPosts(projectId, convexUser?._id);
  const fullProject = useGetRedditProject(projectId, convexUser?._id);

  // Calculate thread count based on variant
  // SERP variant: Only show discovered threads (serpThreads)
  // Realtime variant: Show all threads from all sources
  const totalRedditThreads = useMemo(() => {
    if (variant === "serp") {
      // Discovery tab: Only count discovered threads from SERP
      return serpThreads?.length || 0;
    } else {
      // Realtime tab: Count all threads from all 4 sources
      const serpCount = serpThreads?.length || 0;
      const realtimeCount = realtimePosts?.length || 0;
      const diyCount = diyThreads?.length || 0;
      const historicalCount = historicalPosts?.length || 0;
      return serpCount + realtimeCount + diyCount + historicalCount;
    }
  }, [variant, serpThreads, realtimePosts, diyThreads, historicalPosts]);

  // Calculate median SERP ranking
  const medianSerpRanking = useMemo(() => {
    if (!serpThreads || serpThreads.length === 0) return null;

    const rankings = serpThreads
      .map((thread: any) => thread.serpPosition)
      .filter((pos: number) => pos > 0)
      .sort((a: number, b: number) => a - b);

    if (rankings.length === 0) return null;

    const mid = Math.floor(rankings.length / 2);
    if (rankings.length % 2 === 0) {
      return ((rankings[mid - 1] + rankings[mid]) / 2).toFixed(1);
    } else {
      return rankings[mid].toFixed(1);
    }
  }, [serpThreads]);

  // Get estimated monthly traffic from project
  const estimatedMonthlyTraffic = fullProject?.estimatedMonthlyTraffic || 0;

  return (
    <Card className="w-full rounded-none border-0 p-0">
      <CardContent className="p-0">
        {variant === "serp" ? (
          <div className="grid grid-cols-4 divide-x border">
            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Hash className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Keywords Tracked
                </span>
              </div>
              <div className="text-2xl font-bold">
                {project.keywords?.length || 0}
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Est. Traffic
                </span>
              </div>
              <div className="text-2xl font-bold">
                {formatNumber(estimatedMonthlyTraffic)}
              </div>
              <div className="text-xs text-muted-foreground">
                visits/month
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Activity className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Reddit Threads
                </span>
              </div>
              <div className="text-2xl font-bold">
                {totalRedditThreads}
              </div>
              <div className="text-xs text-muted-foreground">
                discovered from SERP
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Star className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Median SERP Rank
                </span>
              </div>
              <div className="text-2xl font-bold">
                {medianSerpRanking || "—"}
              </div>
              <div className="text-xs text-muted-foreground">position</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 divide-x border">
            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Hash className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Project Keywords
                </span>
              </div>
              <div className="text-2xl font-bold">
                {project.keywords?.length || 0}
              </div>
              <div className="text-xs text-muted-foreground">
                available for monitoring
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Activity className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Realtime Monitoring
                </span>
              </div>
              <div className="text-2xl font-bold">
                Active
              </div>
              <div className="text-xs text-muted-foreground">
                Reddit posts tracked in real-time
              </div>
            </div>
          </div>
        )}

        <div className="border-t border-l border-r border-b">
          <div className="flex">
            <div className="bg-gray-100 dark:bg-gray-800 px-4 py-1.5 border-r flex items-center justify-center min-w-[80px]">
              <span className="text-xs font-semibold uppercase font-mono text-black/80 dark:text-white/90">
                Keywords
              </span>
            </div>
            <div className="flex flex-1 relative overflow-hidden">
              <div className="flex overflow-x-hidden scrollbar-none">
                {project.keywords && project.keywords.length > 0 ? (
                  project.keywords.slice(0, 10).map((keywordObj, index) => (
                    <div
                      key={index}
                      className="px-3 py-1.5 flex-shrink-0 flex items-center border-r border-border last:border-r-0 whitespace-nowrap max-w-[150px]"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/90 whitespace-nowrap truncate">
                          {keywordObj.keyword}
                        </span>
                        {keywordObj.searchVolume > 0 && (
                          <span className="text-[10px] text-muted-foreground/60 dark:text-muted-foreground/70 whitespace-nowrap">
                            {formatNumber(keywordObj.searchVolume)}/mo
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-3 py-1.5 flex items-center">
                    <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/90">
                      No keywords available
                    </span>
                  </div>
                )}
              </div>

              {/* Fade overlay positioned within container bounds */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-r from-transparent via-background/80 to-background pointer-events-none z-10"></div>
              )}

              {/* View All button */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="absolute top-0 right-0 h-full flex items-center bg-background border-l border-border px-3 z-20">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-1 text-xs font-medium text-primary hover:text-primary/80"
                    onClick={handleViewAllKeywords}
                  >
                    View All ({project.keywords.length})
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>

      {/* Edit Keywords Modal */}
      <EditKeywordsModal
        isOpen={isEditKeywordsModalOpen}
        onClose={() => setIsEditKeywordsModalOpen(false)}
        keywords={project.keywords || []}
        projectId={project._id as Id<"redditAutomationProjects">}
        projectName={project.name}
        onKeywordsUpdated={() => setIsEditKeywordsModalOpen(false)}
      />
    </Card>
  );
}
