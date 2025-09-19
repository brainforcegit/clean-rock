"use client";

import React from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCcw } from "lucide-react";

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
    <Card className="h-full rounded-none border-0 p-0 gap-0">
      <CardTitle className="p-4 text-sm font-medium flex flex-row justify-between items-center border-b-2 border-border">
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
      <CardContent className="p-0">
        <div className="space-y-0 max-h-[500px] overflow-y-auto">
          {threads.map((thread) => (
            <div
              key={thread.id}
              className={`p-4 border-b cursor-pointer hover:bg-muted/50 transition-colors ${
                selectedThread === thread.id ? "bg-muted" : ""
              }`}
              onClick={() => onThreadSelect(thread.id)}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <h4 className="font-medium text-sm line-clamp-2 leading-tight">
                    {thread.title}
                  </h4>
                  <Badge variant="outline" className="ml-2 text-xs shrink-0">
                    #{thread.ranking}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {thread.subreddit}
                </div>
                <div className="text-xs text-muted-foreground">
                  Keyword:{" "}
                  <span className="font-medium">{thread.keyword}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>↑ {thread.upvotes}</span>
                  <span>💬 {thread.comments}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}