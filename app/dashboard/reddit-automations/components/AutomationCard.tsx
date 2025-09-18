"use client";

import React from "react";
import type { Doc } from "../../../../convex/_generated/dataModel";

interface PlaybookStats {
  pending: number;
  responded: number;
  completed: number;
  total: number;
}

interface Props {
  automation: Doc<"redditAutomationsPlaybooks">;
  stats: PlaybookStats;
  onSelect: () => void;
}

const formatDate = (value?: number) => {
  if (!value) return "Never";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "";
  }
};

export default function AutomationCard({ automation, stats, onSelect }: Props) {
  const statusCopy = automation.status === "active" ? "Active" : automation.status === "paused" ? "Paused" : "Archived";
  const keywordPreview = automation.keywords.slice(0, 3).join(", ");
  const moreKeywords = automation.keywords.length > 3 ? ` +${automation.keywords.length - 3}` : "";
  const subredditPreview = automation.includeSubreddits.slice(0, 3).map((s) => `r/${s}`).join(", ");
  const moreSubs = automation.includeSubreddits.length > 3 ? ` +${automation.includeSubreddits.length - 3}` : "";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="rounded-xl border border-border/70 bg-background/80 px-4 py-3 shadow-sm transition hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{automation.name}</p>
          <p className="text-xs text-muted-foreground mt-1 truncate">{statusCopy}</p>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p>Updated {formatDate(automation.updatedAt)}</p>
          <p className="mt-1">Created {formatDate(automation.createdAt)}</p>
        </div>
      </div>

      {automation.description && (
        <p className="mt-3 text-sm text-muted-foreground line-clamp-2 whitespace-pre-line">
          {automation.description}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{stats.pending}</span>
        <span>pending</span>
        <span className="font-medium text-foreground">{stats.responded}</span>
        <span>responded</span>
        <span className="font-medium text-foreground">{stats.completed}</span>
        <span>completed</span>
      </div>

      <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
        <div>
          <p className="uppercase tracking-wide text-[10px] mb-1 text-muted-foreground/80">Keywords</p>
          <p className="text-foreground/90 truncate">{keywordPreview}{moreKeywords}</p>
        </div>
        <div>
          <p className="uppercase tracking-wide text-[10px] mb-1 text-muted-foreground/80">Subreddits</p>
          <p className="text-foreground/90 truncate">{subredditPreview}{moreSubs}</p>
        </div>
      </div>
    </div>
  );
}
