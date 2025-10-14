"use client";

import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Loader2 } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditComments } from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadExpanded from "./RedditThreadExpanded";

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

interface ThreadDetailsProps {
  selectedThread: string | null;
  threads: Thread[];
  project?: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
    keywords?: Array<{
      keyword: string;
      searchVolume: number;
    }>;
    testMode?: boolean;
  };
}

// Format time ago helper function
const formatTimeAgo = (timestamp: number) => {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  if (seconds < 2592000) return `${Math.floor(seconds / 604800)}w ago`;
  if (seconds < 31536000) return `${Math.floor(seconds / 2592000)}mo ago`;
  return `${Math.floor(seconds / 31536000)}y ago`;
};

export default function ThreadDetails({
  selectedThread,
  threads,
  project,
}: ThreadDetailsProps) {
  const thread = threads.find((t) => t.id === selectedThread);
  const convexUser = useCurrentConvexUser();

  // Fetch comments for selected thread
  const threadId = selectedThread as Id<"redditThreads"> | undefined;
  const redditComments = useRedditComments(threadId, convexUser?._id);

  // Transform comments data
  const comments = useMemo(() => {
    if (!redditComments) return [];

    return redditComments.map((comment: any) => ({
      id: comment._id,
      author: `u/${comment.author}`,
      content: comment.body,
      upvotes: comment.score,
      timeAgo: formatTimeAgo(comment.createdUtc),
      depth: comment.depth,
      redditId: comment.redditId,
    }));
  }, [redditComments]);

  return (
    <div className="h-full flex flex-col">
      <div className="h-full overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border hover:scrollbar-thumb-muted-foreground/30 scrollbar-thumb-rounded-full">
        {thread ? (
          redditComments === undefined ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Loading comments...</p>
              </div>
            </div>
          ) : (
            <RedditThreadExpanded
              thread={{
                id: thread.id,
                title: thread.title,
                content: thread.selftext || "",
                subreddit: thread.subreddit,
                author: thread.author,
                timeAgo: formatTimeAgo(thread.created),
                upvotes: thread.upvotes,
                comments: thread.comments,
                ranking: thread.ranking,
                keyword: thread.keyword,
                url: thread.url,
                aiReply: thread.aiReply,
                isReplied: thread.isReplied,
              }}
              comments={comments}
              showSerpContext={false}
              businessContext={project ? {
                projectName: project.name,
                businessDescription: project.description || "",
                customWritingInstructions: project.customWritingInstructions || "",
                keywords: project.keywords || [],
              } : undefined}
              projectId={project?._id as Id<"redditAutomationProjects"> | undefined}
              testMode={project?.testMode}
            />
          )
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Select a Reddit thread to view details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}