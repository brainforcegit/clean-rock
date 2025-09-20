"use client";

import React from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCcw } from "lucide-react";
import RedditThreadPreview from "./RedditThreadPreview";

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
}

export default function RedditThreadsList({
  threads,
  selectedThread,
  onThreadSelect,
}: RedditThreadsListProps) {
  return (
    <Card className="h-full rounded-none border-0 p-0 gap-0 flex flex-col">
      <CardTitle className="p-4 text-sm font-medium flex flex-row justify-between items-center border-b-2 border-border flex-shrink-0">
        Reddit Threads
        <Button
          variant="ghost"
          size="sm"
          className="h-auto p-1 text-xs font-medium text-primary hover:text-primary/80"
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
    </Card>
  );
}