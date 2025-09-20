"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Hash, Search, Globe, Activity, Star } from "lucide-react";

interface ProjectOverviewCardProps {
  project: {
    keywords?: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    domains?: string[];
    keywordSource: "domain_extraction" | "manual_entry";
  };
  mockThreadsCount: number;
}

export default function ProjectOverviewCard({
  project,
  mockThreadsCount,
}: ProjectOverviewCardProps) {
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Calculate combined search volume from original keywords only
  const combinedSearchVolume = project.keywords
    ?.filter(k => k.source !== "openrouter") // Exclude OpenRouter keywords
    ?.reduce((total, k) => total + k.searchVolume, 0) || 0;

  return (
    <Card className="w-full rounded-none border-0 p-0">
      <CardContent className="p-0">
        <div className="grid grid-cols-5 divide-x border">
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
              <Search className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                Search Volume
              </span>
            </div>
            <div className="text-2xl font-bold">
              {formatNumber(combinedSearchVolume)}
            </div>
            <div className="text-xs text-muted-foreground">
              searches/month
            </div>
          </div>

          {project.keywordSource === "domain_extraction" ? (
            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Globe className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Source Domains
                </span>
              </div>
              <div className="text-2xl font-bold">
                {project.domains?.length || 0}
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Hash className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Manual Keywords
                </span>
              </div>
              <div className="text-2xl font-bold">
                {project.keywords?.length || 0}
              </div>
            </div>
          )}

          <div className="p-4 space-y-1">
            <div className="flex items-center gap-1">
              <Activity className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                Reddit Threads
              </span>
            </div>
            <div className="text-2xl font-bold">{mockThreadsCount}</div>
            <div className="text-xs text-muted-foreground">
              currently monitored
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="flex items-center gap-1">
              <Star className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                Avg. SERP Ranking
              </span>
            </div>
            <div className="text-2xl font-bold">4.2</div>
            <div className="text-xs text-muted-foreground">position</div>
          </div>
        </div>

        <div className="border-t border-l border-r border-b">
          <div className="flex">
            <div className="bg-gray-100 dark:bg-gray-800 px-4 py-1.5 border-r flex items-center justify-center min-w-[80px]">
              <span className="text-xs font-semibold uppercase font-mono text-black/80 dark:text-black">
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
                        <span className="text-xs font-medium text-muted-foreground/80 whitespace-nowrap truncate">
                          {keywordObj.keyword}
                        </span>
                        {keywordObj.searchVolume > 0 && (
                          <span className="text-[10px] text-muted-foreground/60 whitespace-nowrap">
                            {formatNumber(keywordObj.searchVolume)}/mo
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-3 py-1.5 flex items-center">
                    <span className="text-xs font-medium text-muted-foreground/80">
                      No keywords available
                    </span>
                  </div>
                )}
              </div>

              {/* Fade overlay positioned within container bounds */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-r from-transparent via-white/50 to-white dark:from-transparent dark:via-black/50 dark:to-black pointer-events-none z-10"></div>
              )}

              {/* View All button */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="absolute top-0 right-0 h-full flex items-center bg-white dark:bg-black border-l border-border px-3 z-20">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-1 text-xs font-medium text-primary hover:text-primary/80"
                  >
                    View All ({project.keywords.length})
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}