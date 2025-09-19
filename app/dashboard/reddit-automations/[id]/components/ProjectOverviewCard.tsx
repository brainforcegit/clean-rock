"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Hash, Search, Globe, Activity, Star } from "lucide-react";

interface ProjectOverviewCardProps {
  project: {
    keywords?: string[];
    domains?: string[];
    keywordSource: "domain_extraction" | "manual_entry";
  };
  mockSearchVolume: number;
  mockThreadsCount: number;
}

export default function ProjectOverviewCard({
  project,
  mockSearchVolume,
  mockThreadsCount,
}: ProjectOverviewCardProps) {
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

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
              {formatNumber(mockSearchVolume)}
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
            <div className="flex flex-1 relative">
              <div className="flex divide-x overflow-hidden flex-1">
                {project.keywords && project.keywords.length > 0 ? (
                  project.keywords.slice(0, 6).map((keyword, index) => (
                    <div
                      key={index}
                      className="px-3 py-1.5 min-w-0 flex-shrink-0 flex items-center"
                    >
                      <span className="text-xs font-medium text-muted-foreground/80 whitespace-nowrap truncate">
                        {keyword}
                      </span>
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

              {project.keywords && project.keywords.length > 0 && (
                <div className="absolute top-0 right-20 bg-gradient-to-l from-transparent to-transparent via-background/60 w-16 h-full pointer-events-none"></div>
              )}

              {project.keywords && project.keywords.length > 0 && (
                <div className="border-l px-3 py-1.5 bg-background flex items-center z-10 relative">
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