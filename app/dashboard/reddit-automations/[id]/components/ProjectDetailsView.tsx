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
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-primary/5 dark:data-[state=active]:bg-primary/10 bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary dark:data-[state=active]:text-primary text-muted-foreground flex items-center gap-2"
          >
            <Search className="h-4 w-4" />
            SERP Monitor
          </TabsTrigger>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors text-muted-foreground/50 dark:text-muted-foreground/30 flex items-center gap-2 cursor-not-allowed opacity-50 hover:bg-transparent">
                  <Clock className="h-4 w-4" />
                  Realtime Reddit Monitor
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Coming Soon</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors text-muted-foreground/50 dark:text-muted-foreground/30 flex items-center gap-2 cursor-not-allowed opacity-50 hover:bg-transparent">
                  <TrendingUp className="h-4 w-4" />
                  Historical Best Reddit
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Coming Soon</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </TabsList>

        <SerpMonitorTab project={project} />

        <EmptyStateTab
          value="realtime-reddit"
          icon={Clock}
          title="Realtime Reddit Monitor"
          description="This feature will be available soon"
        />

        <EmptyStateTab
          value="historical-best"
          icon={TrendingUp}
          title="Historical Best Reddit"
          description="This feature will be available soon"
        />
      </Tabs>
    </div>
  );
}
