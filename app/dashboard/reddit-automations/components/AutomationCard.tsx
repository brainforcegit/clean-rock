"use client";

import React from "react";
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
  automation: Doc<"redditAutomationsPlaybooks">;
  stats: PlaybookStats;
  isSelected: boolean;
  onSelect: () => void;
  onSync?: (id: Id<"redditAutomationsPlaybooks">) => Promise<void> | void;
}

export default function AutomationCard({ automation, stats, isSelected, onSelect, onSync }: Props) {
  const isActive = automation.status === "active";
  const [syncing, setSyncing] = React.useState(false);

  return (
    <div
      className={cn(
        "cursor-pointer transition-colors duration-150 rounded-md px-3 py-3",
        isSelected ? "bg-primary/10" : "hover:bg-muted/40"
      )}
      onClick={onSelect}
    >
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate pr-2">
              {automation.name}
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
              {automation.allowNsfw && (
                <Badge variant="outline" className="text-xs">
                  NSFW
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="h-7"
              onClick={async (e) => {
                e.stopPropagation();
                if (!onSync || syncing) return;
                try {
                  setSyncing(true);
                  await onSync(automation._id as Id<"redditAutomationsPlaybooks">);
                } finally {
                  setSyncing(false);
                }
              }}
            >
              <RefreshCw className={cn("h-3 w-3 mr-1", syncing && "animate-spin")} />
              Sync now
            </Button>
          </div>
        </div>

        {/* Description */}
        {automation.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {automation.description}
          </p>
        )}

        {/* Targets */}
        <div className="space-y-2">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Subreddits</p>
            <div className="flex flex-wrap gap-1">
              {automation.includeSubreddits.slice(0, 3).map((sub, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  r/{sub}
                </Badge>
              ))}
              {automation.includeSubreddits.length > 3 && (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  +{automation.includeSubreddits.length - 3}
                </Badge>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1">Keywords</p>
            <div className="flex flex-wrap gap-1">
              {automation.keywords.slice(0, 3).map((keyword, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {keyword}
                </Badge>
              ))}
              {automation.keywords.length > 3 && (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  +{automation.keywords.length - 3}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 pt-2">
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
          <div className="flex items-center justify-center gap-1 text-xs text-green-600">
            <RefreshCw className="h-3 w-3 animate-spin" />
            <span>Monitoring {stats.pending} conversations</span>
          </div>
        )}
      </div>
    </div>
  );
}
