"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import {
  MessageCircle,
  ExternalLink,
  Clock,
  CheckCircle,
  User,
  Hash,
  Calendar
} from "lucide-react";

interface Props {
  match: Doc<"redditAutomationsMatches">;
  userId: Id<"users">;
  isSelected?: boolean;
  onSelect?: (m: Doc<"redditAutomationsMatches">) => void;
}

export default function TicketCard({ match, userId, isSelected, onSelect }: Props) {
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "text-orange-600 bg-orange-50 border-orange-200";
      case "responded":
        return "text-blue-600 bg-blue-50 border-blue-200";
      case "completed":
        return "text-green-600 bg-green-50 border-green-200";
      default:
        return "text-muted-foreground bg-muted/50 border-border";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "responded":
        return <MessageCircle className="h-4 w-4" />;
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <MessageCircle className="h-4 w-4" />;
    }
  };

  const isPost = match.kind === "post";
  const content = match.body || match.title || "";
  const preview = content.slice(0, 150) + (content.length > 150 ? "..." : "");

  return (
    <div
      className={`px-3 py-3 transition-colors duration-150 cursor-pointer ${isSelected ? "bg-primary/10" : "hover:bg-muted/40"}`}
      onClick={() => onSelect && onSelect(match)}
    >
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge
                variant="outline"
                className={cn("text-xs gap-1", getStatusColor(match.status))}
              >
                {getStatusIcon(match.status)}
                {match.status.charAt(0).toUpperCase() + match.status.slice(1)}
              </Badge>
              <Badge variant="secondary" className="text-xs gap-1">
                {isPost ? <Hash className="h-3 w-3" /> : <MessageCircle className="h-3 w-3" />}
                {isPost ? "Post" : "Comment"}
              </Badge>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(match.firstSeenAt)}</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground" aria-hidden />
              <Hash className="h-3 w-3" />
              <span>{match.redditId}</span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1"
            onClick={() => window.open(`https://reddit.com${match.permalink}`, '_blank')}
          >
            <ExternalLink className="h-3 w-3" />
            View
          </Button>
        </div>

        {/* Content */}
        <div className="space-y-2">
          <h4 className="font-medium text-sm leading-tight line-clamp-2">
            {match.title || (isPost ? "Post" : "Comment")}
          </h4>

          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
            {preview}
          </p>
        </div>

        {/* Match Info */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium">
              N/A
            </span>
            <span className="h-1 w-1 rounded-full bg-muted-foreground" aria-hidden />
            <span>r/{match.subreddit}</span>
          </div>

          <div className="flex items-center gap-1 text-xs text-primary">
            <MessageCircle className="h-3 w-3" />
            <span>N/A</span>
          </div>
        </div>

        {/* Action Buttons */}
        {match.status === "pending" && (
          <div className="flex gap-2 pt-2">
            <Button
              variant="default"
              size="sm"
              className="flex-1 text-xs h-8"
              // TODO: Implement respond action
              onClick={() => {
                // Will connect to Discord/respond functionality
              }}
            >
              Respond
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-8"
              // TODO: Implement dismiss action
              onClick={() => {
                // Will implement dismiss functionality
              }}
            >
              Dismiss
            </Button>
          </div>
        )}

        {match.status === "responded" && (
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs h-8 gap-1"
              // TODO: Implement mark complete action
              onClick={() => {
                // Will implement mark complete functionality
              }}
            >
              <CheckCircle className="h-3 w-3" />
              Mark Complete
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
