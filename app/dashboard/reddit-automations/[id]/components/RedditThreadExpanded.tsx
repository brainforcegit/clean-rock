"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";

interface RedditComment {
  id: string;
  author: string;
  content: string;
  upvotes: number;
  timeAgo: string;
  isCollapsed?: boolean;
}

interface RedditThreadExpandedProps {
  thread: {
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
  };
  comments?: RedditComment[];
  showSerpContext?: boolean;
}

export default function RedditThreadExpanded({
  thread,
  comments = [],
  showSerpContext = false,
}: RedditThreadExpandedProps) {
  return (
    <div className="space-y-6 p-6">
      {/* SERP Context (if enabled) */}
      {showSerpContext && thread.ranking && thread.keyword && (
        <div className="bg-muted/30 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-sm">SERP Position</span>
            <Badge variant="secondary">#{thread.ranking}</Badge>
          </div>
          <div className="text-sm text-muted-foreground">
            Ranking for:{" "}
            <span className="font-medium text-foreground">
              "{thread.keyword}"
            </span>
          </div>
        </div>
      )}

      {/* Thread Header */}
      <div className="space-y-3">
        {/* Subreddit and metadata */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium">{thread.subreddit}</span>
          <span>•</span>
          <span>Posted by {thread.author}</span>
          <span>•</span>
          <span>{thread.timeAgo}</span>
        </div>

        {/* Title */}
        <h2 className="text-xl font-semibold leading-relaxed">
          {thread.title}
        </h2>

        {/* Engagement stats */}
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium">↑ {thread.upvotes}</span>
            <span className="text-muted-foreground">upvotes</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">💬 {thread.comments}</span>
            <span className="text-muted-foreground">comments</span>
          </div>
          {thread.ranking && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">SERP Rank:</span>
              <Badge variant="outline">#{thread.ranking}</Badge>
            </div>
          )}
        </div>
      </div>

      {/* Thread Content */}
      {thread.content && (
        <div className="border-l-4 border-primary/20 pl-4 py-2">
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {thread.content}
          </div>
        </div>
      )}

      {/* Comments Section */}
      {comments.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">
              Top Comments ({comments.length})
            </h3>
          </div>

          <div className="space-y-4">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className="bg-muted/20 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{comment.author}</span>
                    <span className="text-muted-foreground">•</span>
                    <span className="text-muted-foreground">{comment.timeAgo}</span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <span>↑</span>
                    <span>{comment.upvotes}</span>
                  </div>
                </div>

                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  {comment.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state for no comments */}
      {comments.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <div className="space-y-2">
            <p className="text-sm">No comments loaded</p>
            <p className="text-xs">Comments would appear here in the full implementation</p>
          </div>
        </div>
      )}
    </div>
  );
}