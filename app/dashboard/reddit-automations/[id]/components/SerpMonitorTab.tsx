"use client";

import React, { useState, useMemo } from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useRedditThreads,
  useRedditProjectLogs,
  useRescanProject,
} from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import ProjectOverviewCard from "./ProjectOverviewCard";
import RedditThreadsGrid from "./RedditThreadsGrid";
import RescanConfirmationModal from "./RescanConfirmationModal";
import {
  Loader2,
  Activity,
  CheckCircle,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

interface Thread {
  id: string;
  title: string;
  content?: string;
  subreddit: string;
  author: string;
  timeAgo: string;
  upvotes: number;
  comments: number;
  ranking?: number;
  keyword?: string;
  url?: string;
  aiReply?: string;
  isReplied?: boolean;
  estimatedTraffic?: number;
  commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
  orderId?: string;
  commentService?: "buyupvotes" | "crowdreply";
}

interface SerpMonitorTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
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
  const [isRescanning, setIsRescanning] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const redditThreads = useRedditThreads(projectId, convexUser?._id);
  const logs = useRedditProjectLogs(projectId, convexUser?._id);
  const rescanProject = useRescanProject();

  const handleRescan = async () => {
    if (!project || !convexUser) return;

    setIsRescanning(true);
    try {
      await rescanProject({
        projectId: project._id as Id<"redditAutomationProjects">,
        userId: convexUser._id,
      });
    } catch (error) {
      console.error("Failed to rescan project:", error);
    } finally {
      setIsRescanning(false);
    }
  };

  const keywordCount = project?.keywords?.length || 0;
  const creditCost = project?.testMode ? 0 : 500;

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
        if (
          latestLog.step === "serp_batch_progress" ||
          latestLog.step === "serp_processing_complete"
        ) {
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
      content: thread.selftext,
      subreddit: thread.subredditPrefixed,
      author: `u/${thread.author}`,
      timeAgo: `${Math.floor((Date.now() - thread.createdUtc) / (1000 * 60 * 60 * 24))}d ago`,
      upvotes: thread.score,
      comments: thread.numComments,
      ranking: thread.serpPosition,
      keyword: thread.keyword,
      url: thread.url,
      aiReply: thread.aiReply,
      isReplied: thread.isReplied,
      isArchivedByUser: thread.isArchivedByUser,
      estimatedTraffic: thread.estimatedTraffic,
      commentStatus: thread.commentStatus,
      orderId: thread.orderId,
      commentService: thread.commentService,
      crowdReplyTaskData: thread.crowdReplyTaskData,
      // Reddit monitoring fields
      submittedCommentText: thread.submittedCommentText,
      redditCommentId: thread.redditCommentId,
      currentRank: thread.currentRank,
      currentScore: thread.currentScore,
      topCommentScore: thread.topCommentScore,
      removalHistory: thread.removalHistory,
    }));
  }, [redditThreads]);

  // Create business context for AI reply generation
  const businessContext = useMemo(
    () => ({
      projectName: project.name,
      businessDescription: project.description || "",
      customWritingInstructions: project.customWritingInstructions || "",
      keywords: project.keywords.map((k) => ({
        keyword: k.keyword,
        searchVolume: k.searchVolume,
      })),
    }),
    [project],
  );

  // Show loading state while fetching threads
  if (redditThreads === undefined) {
    return (
      <TabsContent value="serp-monitor" className="mt-3 space-y-6">
        <ProjectOverviewCard project={project} />
        <div className="border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading Reddit threads...
            </p>
          </div>
        </div>
      </TabsContent>
    );
  }

  return (
    <TabsContent value="serp-monitor" className="mt-5 space-y-6">
      <ProjectOverviewCard project={project} />

      {/* Show loading state if project is running/pending, regardless of threads */}
      {project.status === "running" || project.status === "pending" ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          <div className="flex flex-col items-center justify-center h-full space-y-6 p-8">
              <div className="relative">
                <div className="absolute inset-0 animate-ping">
                  <Activity className="h-16 w-16 text-primary/20" />
                </div>
                <Activity className="h-16 w-16 text-primary relative" />
              </div>

              <div className="text-center space-y-3 max-w-md">
                <h3 className="text-lg font-semibold">
                  Reddit Discovery in Progress
                </h3>

                {progressInfo && (
                  <div className="space-y-2">
                    {/* Progress message */}
                    <p className="text-sm text-muted-foreground">
                      {progressInfo.message}
                    </p>

                    {/* Stats badges */}
                    {(progressInfo.threadCount > 0 ||
                      progressInfo.keywordCount > 0) && (
                      <div className="flex gap-3 justify-center">
                        {progressInfo.keywordCount > 0 && (
                          <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium">
                            {progressInfo.keywordCount} terms searched
                          </div>
                        )}
                        {progressInfo.threadCount > 0 && (
                          <div className="bg-green-500/10 text-green-600 px-3 py-1 rounded-full text-xs font-medium">
                            {progressInfo.threadCount} discussions found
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
                        {progressInfo.step === "rescan_clearing_old_data" &&
                          "Clearing previous results..."}
                        {progressInfo.step === "reddit_discovery_start" &&
                          "Starting discovery..."}
                        {progressInfo.step === "serp_processing_complete" &&
                          "Found relevant discussions..."}
                        {progressInfo.step === "reddit_discovery_complete" &&
                          "Discovery complete!"}
                        {!progressInfo.step && "Processing..."}
                      </span>
                    </div>
                  </div>
                )}

                {/* Fallback message if no progress info */}
                {!progressInfo && (
                  <p className="text-sm text-muted-foreground">
                    Searching Google for Reddit discussions about your
                    keywords...
                  </p>
                )}
              </div>
            </div>
        </div>
      ) : project.status === "failed" ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          <div className="flex flex-col items-center justify-center h-full space-y-6 p-8">
              <AlertCircle className="h-16 w-16 text-destructive" />
              <div className="text-center space-y-3">
                <p className="text-lg font-medium">Discovery Failed</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  {project.errorMessage ||
                    "An error occurred during Reddit thread discovery. Please try again."}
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
        </div>
      ) : threads.length === 0 ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          <div className="flex flex-col items-center justify-center h-full space-y-6 p-8">
              <CheckCircle className="h-16 w-16 text-muted-foreground/50" />
              <div className="text-center space-y-2">
                <p className="text-lg font-medium">No Reddit Threads Found</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  No Reddit discussions were found for your keywords in the
                  search results. This could mean your keywords are too specific
                  or there aren't active Reddit discussions about these topics.
                </p>
              </div>
              <Button
                onClick={() => setIsModalOpen(true)}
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
                    Rescan
                  </>
                )}
              </Button>
              <RescanConfirmationModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onConfirm={handleRescan}
                projectName={project.name}
                keywordCount={keywordCount}
                userCredits={convexUser?.currentCycleCreditsAvailable || 0}
                creditCost={creditCost}
                isTestMode={project.testMode || false}
              />
            </div>
        </div>
      ) : (
        <div className="overflow-hidden h-[700px] max-h-[700px]">
          <RedditThreadsGrid
            threads={threads}
            businessContext={businessContext}
            testMode={project.testMode}
            project={project}
          />
        </div>
      )}
    </TabsContent>
  );
}
