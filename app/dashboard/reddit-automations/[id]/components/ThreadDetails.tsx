"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search } from "lucide-react";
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
}

interface ThreadDetailsProps {
  selectedThread: string | null;
  threads: Thread[];
}

export default function ThreadDetails({
  selectedThread,
  threads,
}: ThreadDetailsProps) {
  const thread = threads.find((t) => t.id === selectedThread);

  return (
    <Card className="h-full rounded-none border-0 flex flex-col">
      <CardHeader className="pb-3 flex-shrink-0">
        <CardTitle className="text-lg">SERP Details</CardTitle>
        <p className="text-sm text-muted-foreground">
          Detailed view of selected Reddit thread in SERP context
        </p>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border hover:scrollbar-thumb-muted-foreground/30 scrollbar-thumb-rounded-full">
          {thread ? (
            <RedditThreadExpanded
              thread={{
                id: thread.id,
                title: thread.title,
                content: "I'm looking for recommendations on the best SEO tools available. I've been using some free tools but I think it's time to invest in something more comprehensive. What do you all recommend?",
                subreddit: thread.subreddit,
                author: thread.author,
                timeAgo: `${Math.floor((Date.now() - thread.created) / (1000 * 60 * 60 * 24))}d ago`,
                upvotes: thread.upvotes,
                comments: thread.comments,
                ranking: thread.ranking,
                keyword: thread.keyword,
              }}
              comments={[
                {
                  id: "1",
                  author: "u/seoexpert123",
                  content: "I've been using Ahrefs for years and it's fantastic. The keyword research features are top-notch and the competitor analysis is invaluable.",
                  upvotes: 45,
                  timeAgo: "2h ago",
                },
                {
                  id: "2",
                  author: "u/digitalmarketer",
                  content: "SEMrush is also great, especially for tracking rankings and doing technical SEO audits. Worth checking out both.",
                  upvotes: 32,
                  timeAgo: "4h ago",
                },
              ]}
              showSerpContext={true}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center">
                <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Select a Reddit thread to view SERP details</p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}