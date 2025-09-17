"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import {
  RefreshCw,
  MessageCircle,
  Clock,
  CheckCircle,
  MoreVertical,
  Pause,
  Play
} from "lucide-react";

interface PlaybookStats {
  pending: number;
  responded: number;
  completed: number;
  total: number;
}

interface Props {
  playbook: Doc<"redditAutomationsPlaybooks">;
  stats: PlaybookStats;
  isSelected: boolean;
  onSelect: () => void;
}

export default function AutomationCard({ playbook, stats, isSelected, onSelect }: Props) {
  const isActive = playbook.status === "active";

  return (
    <Card
      className={cn(
        "cursor-pointer transition-all duration-200 border-2",
        isSelected
          ? "border-primary bg-primary/5 shadow-md"
          : "border-border hover:border-primary/50 hover:shadow-sm"
      )}
      onClick={onSelect}
    >
      <div className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate pr-2">
              {playbook.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              {isActive ? (
                <Badge variant="default" className="text-xs gap-1">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  Active
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">
                  Paused
                </Badge>
              )}
              {playbook.allowNsfw && (
                <Badge variant="outline" className="text-xs">
                  NSFW
                </Badge>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              // TODO: Show actions menu
            }}
          >
            <MoreVertical className="h-3 w-3" />
          </Button>
        </div>

        {/* Description */}
        {playbook.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {playbook.description}
          </p>
        )}

        {/* Targets */}
        <div className="space-y-2">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Subreddits</p>
            <div className="flex flex-wrap gap-1">
              {playbook.includeSubreddits.slice(0, 3).map((sub, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  r/{sub}
                </Badge>
              ))}
              {playbook.includeSubreddits.length > 3 && (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  +{playbook.includeSubreddits.length - 3}
                </Badge>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1">Keywords</p>
            <div className="flex flex-wrap gap-1">
              {playbook.keywords.slice(0, 3).map((keyword, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {keyword}
                </Badge>
              ))}
              {playbook.keywords.length > 3 && (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  +{playbook.keywords.length - 3}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-orange-600">
              <Clock className="h-3 w-3" />
              <span className="text-xs font-medium">{stats.pending}</span>
            </div>
            <p className="text-xs text-muted-foreground">Pending</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-blue-600">
              <MessageCircle className="h-3 w-3" />
              <span className="text-xs font-medium">{stats.responded}</span>
            </div>
            <p className="text-xs text-muted-foreground">Responded</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-green-600">
              <CheckCircle className="h-3 w-3" />
              <span className="text-xs font-medium">{stats.completed}</span>
            </div>
            <p className="text-xs text-muted-foreground">Completed</p>
          </div>
        </div>

        {/* Live indicator */}
        {isActive && stats.total > 0 && (
          <div className="flex items-center justify-center gap-1 text-xs text-green-600 bg-green-50 rounded py-1">
            <RefreshCw className="h-3 w-3 animate-spin" />
            <span>Monitoring {stats.pending} conversations</span>
          </div>
        )}
      </div>
    </Card>
  );
}