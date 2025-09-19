"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, ExternalLink } from "lucide-react";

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
    <Card className="h-full rounded-none border-0">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">SERP Details</CardTitle>
        <p className="text-sm text-muted-foreground">
          Detailed view of selected Reddit thread in SERP context
        </p>
      </CardHeader>
      <CardContent>
        {thread ? (
          <div className="space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">SERP Position</span>
                <Badge variant="secondary">#{thread.ranking}</Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                Ranking for:{" "}
                <span className="font-medium text-foreground">
                  "{thread.keyword}"
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">{thread.title}</h3>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{thread.subreddit}</span>
                  <span>•</span>
                  <span>by {thread.author}</span>
                  <span>•</span>
                  <span>{new Date(thread.created).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">↑ {thread.upvotes}</span>
                  <span className="text-xs text-muted-foreground">upvotes</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">💬 {thread.comments}</span>
                  <span className="text-xs text-muted-foreground">comments</span>
                </div>
                <Button variant="outline" size="sm" className="ml-auto">
                  <ExternalLink className="h-3 w-3 mr-1" />
                  View on Reddit
                </Button>
              </div>

              <div className="border-l-4 border-primary/20 pl-4 py-2">
                <p className="text-sm text-muted-foreground italic">
                  "I'm looking for recommendations on the best SEO tools
                  available. I've been using some free tools but I think it's
                  time to invest in something more comprehensive. What do you all
                  recommend?"
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium">Top Comments</h4>
                <div className="space-y-3">
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">u/seoexpert123</span>
                      <span className="text-xs text-muted-foreground">↑ 45</span>
                    </div>
                    <p className="text-sm">
                      "I've been using Ahrefs for years and it's fantastic. The
                      keyword research features are top-notch and the competitor
                      analysis is invaluable."
                    </p>
                  </div>
                  <div className="bg-muted/20 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">u/digitalmarketer</span>
                      <span className="text-xs text-muted-foreground">↑ 32</span>
                    </div>
                    <p className="text-sm">
                      "SEMrush is also great, especially for tracking rankings and
                      doing technical SEO audits. Worth checking out both."
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-[400px] text-muted-foreground">
            <div className="text-center">
              <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Select a Reddit thread to view SERP details</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}