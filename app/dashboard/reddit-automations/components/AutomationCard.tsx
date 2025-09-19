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
    <div className="rounded-xl border border-border/70 bg-background/80 px-4 py-4 shadow-sm transition hover:border-primary/50 hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <button
            type="button"
            onClick={onSelect}
            className="text-left text-sm font-semibold text-foreground hover:text-primary"
          >
            {automation.name}
          </button>
          <p className="text-xs text-muted-foreground truncate">
            {automation.domain}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-wide">
            <span>Last run: {formatTimestamp(automation.lastDiscoveryCompletedAt)}</span>
            <span>Results: {stats.total}</span>
            {statusBadge(automation.status)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onRerun ? (
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onRerun} title="Run discovery again">
              <RefreshCw className="h-4 w-4" />
            </Button>
          ) : null}
          {onDelete ? (
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onDelete} title="Delete automation">
              <Trash2 className="h-4 w-4" />
            </Button>
          ) : null}
          <Button size="icon" className="h-8 w-8" onClick={onSelect} title="Open details">
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground/80">High-intent keywords</p>
          <p className="text-xs text-muted-foreground/90 truncate">
            {keywordPreview || "—"}{moreKeywords}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground/80">Discovery status</p>
          <p className="text-xs text-muted-foreground/90">
            {automation.latestDiscoveryStatus ? automation.latestDiscoveryStatus.toUpperCase() : "COMPLETED"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-semibold text-foreground">{stats.pending}</span>
          <span>pending</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-semibold text-foreground">{stats.replied}</span>
          <span>replied</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-semibold text-foreground">{stats.archived}</span>
          <span>archived</span>
        </div>
      </div>
    </div>
  );
}
