"use client";

import React, { useState, useEffect } from "react";
import { useCurrentConvexUser } from "@/app/../hooks/useCurrentConvexUser";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Search, Clock, TrendingUp, Wrench, Sparkles } from "lucide-react";
import ProjectHeader from "./ProjectHeader";
import SerpMonitorTab from "./SerpMonitorTab";
import RealtimeRedditMonitorTab from "./RealtimeRedditMonitorTab";
import EmptyStateTab from "./EmptyStateTab";
import AutopilotTab from "./AutopilotTab";
import DIYTab from "./DIYTab";
import DoneForYouTab from "./DoneForYouTab";
import RedditTutorialModal from "../../components/RedditTutorialModal";

interface ProjectDetailsViewProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
    status: string;
    keywordSource: "domain_extraction" | "manual_entry";
    domains?: string[];
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    testMode?: boolean;
    autopilot?: boolean;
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
  const convexUser = useCurrentConvexUser();
  const [showTutorial, setShowTutorial] = useState(false);

  // Show tutorial for first-time users who have created a project
  useEffect(() => {
    const hasSeenRedditTutorial = localStorage.getItem('reddit-tutorial-seen');
    const isFirstProject = !hasSeenRedditTutorial;
    
    if (isFirstProject && project) {
      // Show tutorial after a short delay when the project loads
      const timer = setTimeout(() => {
        setShowTutorial(true);
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [project]);

  const handleTutorialClose = () => {
    setShowTutorial(false);
    localStorage.setItem('reddit-tutorial-seen', 'true');
  };
  const tier = convexUser?.subscriptionTier || "free";
  const ADMIN_EMAILS = ["hassanhamza930@gmail.com","hello@indexsy.com","alertspeteralerts@gmail.com"];
  const isAdmin = (convexUser?.email || "").toLowerCase() && ADMIN_EMAILS.includes((convexUser?.email || "").toLowerCase());
  // Autopilot availability: only for scale and enterprise users
  const canAccessAutopilot = tier?.toLowerCase() === 'scale' || tier?.toLowerCase() === 'enterprise';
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

          <TabsTrigger
            value="diy"
            className="group rounded-none border-b-2 border-transparent data-[state=active]:border-primary dark:data-[state=active]:border-foreground data-[state=active]:bg-primary/5 dark:data-[state=active]:bg-primary/10 bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-foreground dark:data-[state=active]:text-foreground text-muted-foreground flex items-center gap-2 cursor-pointer"
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full border border-muted-foreground group-data-[state=active]:bg-foreground" />
                    DIY
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs whitespace-normal break-words">
                  <p>Add Reddit Threads Manually</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </TabsTrigger>

          {canAccessAutopilot ? (
            <TabsTrigger
              value="autopilot"
              className="group rounded-none border-b-2 border-transparent data-[state=active]:border-primary dark:data-[state=active]:border-foreground data-[state=active]:bg-primary/5 dark:data-[state=active]:bg-primary/10 bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-foreground dark:data-[state=active]:text-foreground text-muted-foreground flex items-center gap-2 cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full border border-muted-foreground group-data-[state=active]:bg-foreground" />
              Autopilot
            </TabsTrigger>
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors text-muted-foreground dark:text-muted-foreground/80 flex items-center gap-2 cursor-not-allowed hover:bg-transparent">
                    <span className="h-2 w-2 rounded-full border border-muted-foreground/80" />
                    Autopilot
                  </div>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs whitespace-normal break-words">
                  <p>Upgrade to Unlock</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          <TabsTrigger
            value="done-for-you"
            className="group rounded-none border-b-2 border-transparent data-[state=active]:border-primary dark:data-[state=active]:border-foreground data-[state=active]:bg-primary/5 dark:data-[state=active]:bg-primary/10 bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-foreground dark:data-[state=active]:text-foreground text-muted-foreground flex items-center gap-2 cursor-pointer"
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    Done For You
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs whitespace-normal break-words">
                  <p>Fully-managed Reddit growth service with AI-powered automation</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </TabsTrigger>
        </TabsList>

        <SerpMonitorTab project={project} />

        <RealtimeRedditMonitorTab project={project} />

        <DIYTab project={project} />

{canAccessAutopilot ? (
          <AutopilotTab project={project} />
        ) : (
          <EmptyStateTab
            value="autopilot"
            icon={TrendingUp}
            title="Autopilot"
            description="This feature will be available soon"
          />
        )}

        <DoneForYouTab project={project} />
      </Tabs>

      {/* Reddit Tutorial Modal */}
      <RedditTutorialModal
        isOpen={showTutorial}
        onClose={handleTutorialClose}
      />
    </div>
  );
}
