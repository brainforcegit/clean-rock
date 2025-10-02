"use client";

import React, { useState, useMemo } from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useDiyThreads,
  useAddDiyThread,
} from "../../logic/useDiyThreads";
import { Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadsGrid from "./RedditThreadsGrid";
import {
  Wrench,
  Plus,
  Loader2,
  Link,
  MessageSquare,
  AlertCircle,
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
  isArchivedByUser?: boolean;
  estimatedTraffic?: number;
  redditCreatedUtc?: number;
  commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
  orderId?: string;
  commentService?: "buyupvotes" | "crowdreply";
}

interface DIYTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    status: string;
    totalRedditThreads?: number;
    totalComments?: number;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    testMode?: boolean;
  };
}

export default function DIYTab({ project }: DIYTabProps) {
  const [isAddingThread, setIsAddingThread] = useState(false);
  const [newThreadUrl, setNewThreadUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const diyThreads = useDiyThreads(projectId, convexUser?._id);
  const addDiyThread = useAddDiyThread();

  const handleAddThread = async () => {
    if (!convexUser || !newThreadUrl.trim()) return;

    // Strict Reddit URL validation
    const redditUrlPattern = /^https?:\/\/(www\.)?reddit\.com\/r\/[^\/]+\/comments\/[a-z0-9]+\/.+/i;

    if (!redditUrlPattern.test(newThreadUrl.trim())) {
      toast.error("Invalid Reddit URL format. Expected: https://www.reddit.com/r/subreddit/comments/abc123/thread-title/");
      return;
    }

    setIsSubmitting(true);
    try {
      await addDiyThread({
        userId: convexUser._id,
        projectId,
        url: newThreadUrl.trim(),
      });

      toast.success("Reddit thread added successfully!");
      setNewThreadUrl("");
      setIsAddingThread(false);
    } catch (error) {
      console.error("Failed to add DIY thread:", error);
      toast.error(error instanceof Error ? error.message : "Failed to add thread");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Transform DIY threads data to match the RedditThreadsGrid interface
  const threads: Thread[] = useMemo(() => {
    if (!diyThreads) return [];

    return diyThreads.map((thread: any) => ({
      id: thread._id,
      title: thread.title || "Loading thread details...",
      content: thread.selftext,
      subreddit: thread.subredditPrefixed || "r/loading",
      author: thread.author ? `u/${thread.author}` : "u/loading",
      timeAgo: thread.redditCreatedUtc
        ? `${Math.floor((Date.now() - thread.redditCreatedUtc) / (1000 * 60 * 60 * 24))}d ago`
        : "Unknown",
      upvotes: thread.score || 0,
      comments: thread.numComments || 0,
      url: thread.url,
      aiReply: thread.aiReply,
      isReplied: thread.isReplied,
      isArchivedByUser: thread.isArchivedByUser,
      redditCreatedUtc: thread.redditCreatedUtc,
      sampleComments: thread.sampleComments || [], // Include sample comments for AI context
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
  }, [diyThreads]);

  // Create business context for AI reply generation
  const businessContext = useMemo(
    () => ({
      projectName: project.name,
      businessDescription: project.description || "",
      keywords: project.keywords.map((k) => ({
        keyword: k.keyword,
        searchVolume: k.searchVolume,
      })),
    }),
    [project],
  );

  // Show loading state while fetching threads
  if (diyThreads === undefined) {
    return (
      <TabsContent value="diy" className="mt-3 space-y-6">
        <div className="border border-border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center rounded-none bg-card">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading DIY threads...
            </p>
          </div>
        </div>
      </TabsContent>
    );
  }

  return (
    <TabsContent value="diy" className="mt-5 space-y-6">
      {/* Header with Add Thread Button */}
      <div className="border border-border rounded-none overflow-hidden bg-card">
        <div className="px-6 py-4 border-b border-border bg-black/10 dark:bg-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-card-foreground">DIY Manual Reddit Threads</span>
            </div>
            <Button
              onClick={() => setIsAddingThread(true)}
              size="sm"
              className="h-8"
              disabled={isAddingThread}
            >
              <Plus className="h-3 w-3 mr-2" />
              Add Reddit Thread
            </Button>
          </div>
        </div>

        {/* Add Thread Form */}
        {isAddingThread && (
          <div className="px-6 py-4 border-b border-border bg-muted/20">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-card-foreground mb-2 block">
                  Reddit Thread URL
                </label>
                <Input
                  value={newThreadUrl}
                  onChange={(e) => setNewThreadUrl(e.target.value)}
                  placeholder="https://www.reddit.com/r/subreddit/comments/abc123/thread-title/"
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Paste the full URL of a Reddit thread you want to track
                </p>
              </div>


              <div className="flex gap-2">
                <Button
                  onClick={handleAddThread}
                  disabled={isSubmitting || !newThreadUrl.trim()}
                  size="sm"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="h-3 w-3 mr-2" />
                      Add Thread
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setIsAddingThread(false);
                    setNewThreadUrl("");
                  }}
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Info Section */}
        <div className="px-6 py-3 bg-muted/40">
          <p className="text-xs text-muted-foreground text-center">
            Manually add specific Reddit threads to track and generate AI replies. Each thread will be hydrated with current Reddit data.
          </p>
        </div>
      </div>

      {/* Thread List or Empty State */}
      {threads.length === 0 ? (
        <div className="border border-border overflow-hidden h-[500px] rounded-none bg-card">
          <div className="flex flex-col items-center justify-center h-full space-y-6 p-8">
            <div className="relative">
              <Link className="h-16 w-16 text-muted-foreground/50" />
            </div>

            <div className="text-center space-y-3 max-w-md">
              <h3 className="text-lg font-semibold text-card-foreground">
                No Manual Threads Added
              </h3>
              <p className="text-sm text-muted-foreground">
                Add specific Reddit threads you want to track and reply to. Perfect for high-value discussions you've found manually.
              </p>
            </div>

            <Button
              onClick={() => setIsAddingThread(true)}
              className="mt-4"
              disabled={isAddingThread}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Reddit Thread
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden h-[600px] max-h-[600px]">
          <RedditThreadsGrid
            threads={threads}
            businessContext={businessContext}
            testMode={project.testMode}
            showTrafficSort={false}
            dataType="diy"
            project={project}
          />
        </div>
      )}
    </TabsContent>
  );
}