"use client";

import React, { useState } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCcw } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRescanProject } from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadPreview from "./RedditThreadPreview";
import RescanConfirmationModal from "./RescanConfirmationModal";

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
}

interface RedditThreadsListProps {
  threads: Thread[];
  selectedThread: string | null;
  onThreadSelect: (threadId: string) => void;
  onRescanStarted?: () => void;
  project?: {
    _id: string;
    name: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    testMode?: boolean;
  };
}

export default function RedditThreadsList({
  threads,
  selectedThread,
  onThreadSelect,
  onRescanStarted,
  project,
}: RedditThreadsListProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const convexUser = useCurrentConvexUser();
  const rescanProject = useRescanProject();

  const handleRescan = async () => {
    if (!project || !convexUser) return;

    // Clear selected thread when rescan starts
    onRescanStarted?.();

    await rescanProject({
      projectId: project._id as Id<"redditAutomationProjects">,
      userId: convexUser._id,
    });
  };

  // Calculate credit cost (20 credits per keyword, 0 for test mode)
  const keywordCount = project?.keywords?.length || 0;
  const creditCost = project?.testMode ? 0 : keywordCount * 20;
  return (
    <Card className="h-full rounded-none border-0 p-0 gap-0 flex flex-col">
      <CardTitle className="p-4 text-sm font-medium flex flex-row justify-between items-center border-b-2 border-border flex-shrink-0">
        Reddit Threads
        <Button
          variant="ghost"
          size="sm"
          className="h-auto p-1 text-xs font-medium text-primary hover:text-primary/80"
          onClick={() => setIsModalOpen(true)}
          disabled={!project}
        >
          <RefreshCcw />
          Scan Again
        </Button>
      </CardTitle>
      <CardContent className="p-0 flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border hover:scrollbar-thumb-muted-foreground/30 scrollbar-thumb-rounded-full">
          {threads.map((thread) => (
            <RedditThreadPreview
              key={thread.id}
              thread={{
                id: thread.id,
                title: thread.title,
                subreddit: thread.subreddit,
                author: thread.author,
                timeAgo: `${Math.floor((Date.now() - thread.created) / (1000 * 60 * 60 * 24))}d ago`,
                upvotes: thread.upvotes,
                comments: thread.comments,
                ranking: thread.ranking,
                keyword: thread.keyword,
              }}
              isSelected={selectedThread === thread.id}
              onClick={() => onThreadSelect(thread.id)}
            />
          ))}
        </div>
      </CardContent>

      {/* Rescan Confirmation Modal */}
      {project && (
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
      )}
    </Card>
  );
}