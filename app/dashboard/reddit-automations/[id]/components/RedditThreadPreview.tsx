"use client";

import React from "react";
import { ArrowUp, MessageCircle } from "lucide-react";

interface RedditThreadPreviewProps {
  thread: {
    id: string;
    title: string;
    subreddit: string;
    author: string;
    timeAgo: string;
    upvotes: number;
    comments: number;
    ranking?: number;
    keyword?: string;
  };
  isSelected?: boolean;
  onClick?: () => void;
}

export default function RedditThreadPreview({
  thread,
  isSelected = false,
  onClick,
}: RedditThreadPreviewProps) {
  return (
    <div
      className={`p-4 border-b cursor-pointer hover:bg-muted/50 transition-colors ${
        isSelected ? "bg-muted" : ""
      }`}
      onClick={onClick}
    >
      <div className="space-y-3">
        {/* Subreddit and metadata */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium">{thread.subreddit}</span>
          <span>•</span>
          <span>{thread.timeAgo}</span>
        </div>

        {/* Title */}
        <h4 className="font-medium text-sm line-clamp-3 leading-relaxed">
          {thread.title}
        </h4>

        {/* Author and engagement */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            by {thread.author}
          </span>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <ArrowUp className="h-3 w-3" />
              <span>{thread.upvotes}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle className="h-3 w-3" />
              <span>{thread.comments}</span>
            </div>
          </div>
        </div>

        {/* SERP Information - below separator */}
        {(thread.keyword || thread.ranking) && (
          <>
            <div className="border-t border-border/50 pt-3">
              <div className="flex items-center justify-between text-xs">
                {thread.keyword && (
                  <div className="text-muted-foreground">
                    Keyword:{" "}
                    <span className="font-medium text-foreground">
                      {thread.keyword}
                    </span>
                  </div>
                )}
                {thread.ranking && (
                  <div className="text-muted-foreground font-medium">
                    #{thread.ranking}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
