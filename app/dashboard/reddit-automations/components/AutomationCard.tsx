"use client";

import React from "react";
import { ArrowRight, RefreshCw, Trash2 } from "lucide-react";

import type { Doc } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PlaybookStats {
  pending: number;
  replied: number;
  archived: number;
  total: number;
}

interface Props {
  automation: Doc<"redditAutomationsPlaybooks">;
  stats: PlaybookStats;
  onSelect: () => void;
  onRerun?: () => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
}

const statusBadge = (status: Doc<"redditAutomationsPlaybooks">["status"]) => {
  switch (status) {
    case "active":
      return <Badge className="bg-primary text-primary-foreground">Active</Badge>;
    case "paused":
      return <Badge variant="outline">Paused</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const formatTimestamp = (value?: number) => {
  if (!value) return "Never";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "Never";
  }
};

export default function AutomationCard({ automation, stats, onSelect, onRerun, onDelete }: Props) {
  const keywordPreview = automation.recommendedKeywords
    .slice(0, 3)
    .map((item) => item.rewritten)
    .join(", ");
  const moreKeywords = automation.recommendedKeywords.length > 3 ? ` +${automation.recommendedKeywords.length - 3}` : "";

  return (
    <div className="h-full rounded-lg border bg-card p-4 transition-all hover:shadow-md">
      <div className="flex h-full flex-col justify-between gap-3">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onSelect}
                className="text-sm font-semibold text-foreground hover:text-primary transition-colors truncate"
              >
                {automation.name}
              </button>
              {statusBadge(automation.status)}
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {onRerun ? (
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onRerun} title="Run discovery again">
                  <RefreshCw className="h-3 w-3" />
                </Button>
              ) : null}
              {onDelete ? (
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onDelete} title="Delete automation">
                  <Trash2 className="h-3 w-3" />
                </Button>
              ) : null}
              <Button size="icon" className="h-6 w-6" onClick={onSelect} title="Open details">
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground font-medium truncate">
            {automation.domain}
          </p>

          <div className="space-y-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Keywords</p>
              <p className="text-xs text-foreground truncate">
                {keywordPreview || "No keywords yet"}{moreKeywords}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Status</p>
              <p className="text-xs text-foreground">
                {automation.latestDiscoveryStatus ? automation.latestDiscoveryStatus.toUpperCase() : "COMPLETED"}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <div className="flex items-center gap-1">
              <span className="font-bold text-foreground">{stats.pending}</span>
              <span className="text-muted-foreground">pending</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-foreground">{stats.replied}</span>
              <span className="text-muted-foreground">replied</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-foreground">{stats.archived}</span>
              <span className="text-muted-foreground">archived</span>
            </div>
          </div>

          <div className="text-xs text-muted-foreground truncate">
            Last run: {formatTimestamp(automation.lastDiscoveryCompletedAt)}
          </div>
        </div>
      </div>
    </div>
  );
}
