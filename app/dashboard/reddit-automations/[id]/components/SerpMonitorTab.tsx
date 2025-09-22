"use client";

import React, { useState, useMemo } from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditThreads, useRedditProjectLogs, useRescanProject } from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import ProjectOverviewCard from "./ProjectOverviewCard";
import RedditThreadsList from "./RedditThreadsList";
import ThreadDetails from "./ThreadDetails";
import { Loader2, Activity, CheckCircle, AlertCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";

interface Thread {
  id: string;
  title: string;
  subreddit: string;
  ranking: number;
  keyword: string;
  upvotes: number;
  comments: number;
  created: number;
  author: string;
  url?: string;
  selftext?: string;
  aiReply?: string;
  isReplied?: boolean;
}

interface SerpMonitorTabProps {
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
    progress?: number;
    progressMessage?: string;
    errorMessage?: string;
    testMode?: boolean;
  };
}

export default function SerpMonitorTab({ project }: SerpMonitorTabProps) {
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [isRescanning, setIsRescanning] = useState(false);
  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const redditThreads = useRedditThreads(projectId, convexUser?._id);
  const logs = useRedditProjectLogs(projectId, convexUser?._id);
  const rescanProject = useRescanProject();

  // Get the latest log for progress information
  const latestLog = Array.isArray(logs) && logs.length > 0 ? logs[0] : null;
  const progressInfo = useMemo(() => {
    if (!latestLog) return null;

    // Parse data field if it exists to get thread counts
    let threadCount = 0;
    let keywordCount = 0;

    if (latestLog.data) {
      try {
        const data = JSON.parse(latestLog.data);
        threadCount = data.totalThreadsFound || data.threads || 0;
        // Only show keywords processed during actual batch processing steps, not during initialization
        if (latestLog.step === 'serp_batch_progress' || latestLog.step === 'serp_processing_complete') {
          keywordCount = data.keywordsProcessed || 0;
        }
      } catch (e) {
        // Invalid JSON, ignore
      }
    }

    return {
      step: latestLog.step,
      message: latestLog.message,
      level: latestLog.level,
      threadCount,
      keywordCount,
      timestamp: latestLog.createdAt,
    };
  }, [latestLog]);

  // Transform Reddit threads data to match the UI interface
  const threads: Thread[] = useMemo(() => {
    if (!redditThreads) return [];

    return redditThreads.map((thread: any) => ({
      id: thread._id,
      title: thread.title,
      subreddit: thread.subredditPrefixed,
      ranking: thread.serpPosition,
      keyword: thread.keyword,
      upvotes: thread.score,
      comments: thread.numComments,
      created: thread.createdUtc,
      author: `u/${thread.author}`,
      url: thread.url,
      selftext: thread.selftext,
      aiReply: thread.aiReply,
      isReplied: thread.isReplied,
    }));
  }, [redditThreads]);

  // Handle rescan functionality
  const handleRescan = async () => {
    if (!convexUser || isRescanning) return;

    setIsRescanning(true);
    try {
      await rescanProject({
        projectId,
        userId: convexUser._id,
      });

      toast.success("Scan restarted successfully!");
      setSelectedThread(null); // Clear selected thread
    } catch (error) {
      console.error("Failed to rescan project:", error);
      toast.error("Failed to restart scan. Please try again.");
    } finally {
      setIsRescanning(false);
    }
  };

  // Show loading state while fetching threads
  if (redditThreads === undefined) {
    return (
      <TabsContent value="serp-monitor" className="mt-3 space-y-6">
        <ProjectOverviewCard project={project} />
        <div className="border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading Reddit threads...</p>
          </div>
        </div>
      </TabsContent>
    );
  }

  return (
    <TabsContent value="serp-monitor" className="mt-3 space-y-6">
      <ProjectOverviewCard project={project} />

      {threads.length === 0 ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          {project.status === "running" || project.status === "pending" ? (
            // Show progress indicator when discovery is in progress
            <div className="flex flex-col items-center justify-center h-full space-y-6 p-8">
              <div className="relative">
                <div className="absolute inset-0 animate-ping">
                  <Activity className="h-16 w-16 text-primary/20" />
                </div>
                <Activity className="h-16 w-16 text-primary relative" />
              </div>

              <div className="text-center space-y-3 max-w-md">
                <h3 className="text-lg font-semibold">Reddit Discovery in Progress</h3>

                {progressInfo && (
                  <div className="space-y-2">
                    {/* Progress message */}
                    <p className="text-sm text-muted-foreground">
                      {progressInfo.message}
                    </p>

                    {/* Stats badges */}
                    {(progressInfo.threadCount > 0 || progressInfo.keywordCount > 0) && (
                      <div className="flex gap-3 justify-center">
                        {progressInfo.keywordCount > 0 && (
                          <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium">
                            {progressInfo.keywordCount} keywords processed
                          </div>
                        )}
                        {progressInfo.threadCount > 0 && (
                          <div className="bg-green-500/10 text-green-600 px-3 py-1 rounded-full text-xs font-medium">
                            {progressInfo.threadCount} threads found
                          </div>
                        )}
                      </div>
                    )}

                    {/* Progress bar if we have progress percentage */}
                    {project.progress !== undefined && project.progress > 0 && (
                      <div className="w-full max-w-xs mx-auto mt-4">
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 text-center">
                          {project.progress}% complete
                        </p>
                      </div>
                    )}

                    {/* Step indicator */}
                    <div className="flex items-center justify-center gap-2 mt-4">
                      <Loader2 className="h-3 w-3 animate-spin text-primary" />
                      <span className="text-xs text-muted-foreground">
                        {progressInfo.step === "reddit_discovery_start" && "Initializing discovery..."}
                        {progressInfo.step === "serp_processing_complete" && "Processing SERP results..."}
                        {progressInfo.step === "reddit_discovery_complete" && "Finalizing results..."}
                        {!progressInfo.step && "Processing..."}
                      </span>
                    </div>
                  </div>
                )}

                {/* Fallback message if no progress info */}
                {!progressInfo && (
                  <p className="text-sm text-muted-foreground">
                    Searching Google for Reddit discussions about your keywords...
                  </p>
                )}
              </div>
            </div>
          ) : project.status === "failed" ? (
            // Show error state with retry option
            <div className="flex flex-col items-center justify-center h-full space-y-6 p-8">
              <AlertCircle className="h-16 w-16 text-destructive" />
              <div className="text-center space-y-3">
                <p className="text-lg font-medium">Discovery Failed</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  {project.errorMessage || "An error occurred during Reddit thread discovery. Please try again."}
                </p>
              </div>
              <Button
                onClick={handleRescan}
                disabled={isRescanning}
                className="flex items-center gap-2"
              >
                {isRescanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Scan Again
                  </>
                )}
              </Button>
            </div>
          ) : (
            // Show completed state with no results
            <div className="flex flex-col items-center justify-center h-full space-y-4 p-8">
              <CheckCircle className="h-16 w-16 text-muted-foreground/50" />
              <div className="text-center space-y-2">
                <p className="text-lg font-medium">No Reddit Threads Found</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  No Reddit discussions were found for your keywords in the search results.
                  This could mean your keywords are too specific or there aren't active Reddit discussions about these topics.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          <div className="grid grid-cols-10 h-full">
            <div className="col-span-4 border-r overflow-hidden">
              <RedditThreadsList
                threads={threads}
                selectedThread={selectedThread}
                onThreadSelect={setSelectedThread}
                onRescanStarted={() => setSelectedThread(null)}
                project={project}
              />
            </div>

            <div className="col-span-6 overflow-hidden">
              <ThreadDetails
                selectedThread={selectedThread}
                threads={threads}
                project={project}
              />
            </div>
          </div>
        </div>
      )}
    </TabsContent>
  );
}