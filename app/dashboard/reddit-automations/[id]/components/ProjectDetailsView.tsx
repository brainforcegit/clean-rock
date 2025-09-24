"use client";

import React from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Search, Clock, TrendingUp } from "lucide-react";
import ProjectHeader from "./ProjectHeader";
import SerpMonitorTab from "./SerpMonitorTab";
import RealtimeRedditMonitorTab from "./RealtimeRedditMonitorTab";
import EmptyStateTab from "./EmptyStateTab";

interface ProjectDetailsViewProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    status: string;
    keywordSource: "domain_extraction" | "manual_entry";
    domains?: string[];
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    testMode?: boolean;
    progress?: number;
    progressMessage?: string;
    totalRedditThreads?: number;
    totalComments?: number;
    errorMessage?: string;
    createdAt: number;
    completedAt?: number;
    _creationTime: number;
  };
}

export default function ProjectDetailsView({
  project,
}: ProjectDetailsViewProps) {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-6">
      <ProjectHeader project={project} />

      <Tabs defaultValue="serp-monitor" className="mb-0">
        <TabsList className="w-fit rounded-none bg-transparent border-b border-border p-0 h-auto [&>*]:bg-transparent">
          <TabsTrigger
            value="serp-monitor"
            className="group rounded-none border-b-2 border-transparent data-[state=active]:border-primary dark:data-[state=active]:border-foreground data-[state=active]:bg-primary/5 dark:data-[state=active]:bg-primary/10 bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-foreground dark:data-[state=active]:text-foreground text-muted-foreground flex items-center gap-2 cursor-pointer"
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full border border-muted-foreground group-data-[state=active]:bg-foreground" />
                    Discover
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs whitespace-normal break-words">
                  <p>Find High Traffic Reddit Threads that rank for your keywords and get instant visability</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </TabsTrigger>

          <TabsTrigger
            value="realtime-reddit"
            className="group rounded-none border-b-2 border-transparent data-[state=active]:border-primary dark:data-[state=active]:border-foreground data-[state=active]:bg-primary/5 dark:data-[state=active]:bg-primary/10 bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-foreground dark:data-[state=active]:text-foreground text-muted-foreground flex items-center gap-2 cursor-pointer"
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full border border-muted-foreground group-data-[state=active]:bg-foreground" />
                    Reddit Signals
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs whitespace-normal break-words">
                  <p>Monitor Subreddits in realtime to get posts that match your keywords and get instant AI generated replies.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </TabsTrigger>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors text-muted-foreground/50 dark:text-muted-foreground/30 flex items-center gap-2 cursor-not-allowed opacity-50 hover:bg-transparent">
                  <span className="h-2 w-2 rounded-full border border-muted-foreground" />
                  Auto Comment
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs whitespace-normal break-words">
                <p>Coming Soon</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </TabsList>

        <SerpMonitorTab project={project} />

        <RealtimeRedditMonitorTab project={project} />

        <EmptyStateTab
          value="historical-best"
          icon={TrendingUp}
          title="Auto Comment"
          description="This feature will be available soon"
        />
      </Tabs>
    </div>
  );
}

