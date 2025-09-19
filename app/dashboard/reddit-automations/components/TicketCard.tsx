"use client";

import React from "react";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface Props {
  match: Doc<"redditAutomationsMatches">;
  isSelected?: boolean;
  onSelect?: (match: Doc<"redditAutomationsMatches">) => void;
}

const formatDate = (value?: number) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "—";
  }
};

const statusBadge = (status: Doc<"redditAutomationsMatches">["status"]) => {
  const normalized = normalizeStatus(status);
  switch (normalized) {
    case "pending":
      return <Badge variant="outline">Pending</Badge>;
    case "replied":
      return <Badge className="bg-emerald-600 text-white">Replied</Badge>;
    case "archived":
      return <Badge variant="secondary">Archived</Badge>;
    default:
      return <Badge variant="outline">{normalized}</Badge>;
  }
};

const normalizeStatus = (
  status: Doc<"redditAutomationsMatches">["status"],
): "pending" | "replied" | "archived" => {
  if (status === "responded" || status === "completed") return "replied";
  if (status === "ignored") return "archived";
  return status;
};

export default function TicketCard({ match, isSelected, onSelect }: Props) {
  const createdDisplay = match.createdUtc ? formatDate(match.createdUtc * 1000) : "—";
  const snippet = match.body ? match.body.slice(0, 220) + (match.body.length > 220 ? "…" : "") : "No body content";
  const topComment = match.topComments?.[0];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(match)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect?.(match);
        }
      }}
      className={`rounded-xl border px-4 py-3 transition shadow-sm hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isSelected ? "border-primary/60 bg-primary/5" : "border-border/70 bg-background"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            {statusBadge(match.status)}
            {match.serpRank ? (
              <Badge variant="outline">SERP #{match.serpRank}</Badge>
            ) : null}
            {match.keyword ? (
              <Badge variant="secondary" className="max-w-[160px] truncate">
                {match.keyword}
              </Badge>
            ) : null}
          </div>
          <h3 className="text-sm font-semibold text-foreground line-clamp-2">
            {match.title || "Reddit thread"}
          </h3>
          <p className="text-xs text-muted-foreground">
            r/{match.subreddit} • {createdDisplay}
          </p>
        </div>
        <a
          href={match.permalink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          Open
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground whitespace-pre-line line-clamp-4">
        {snippet}
      </p>

      <div className="mt-3 grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
        <div>
          <p className="font-semibold text-foreground">{match.score ?? "—"}</p>
          <p className="text-[10px] uppercase tracking-wide mt-1">Score</p>
        </div>
        <div>
          <p className="font-semibold text-foreground">{match.numComments ?? "—"}</p>
          <p className="text-[10px] uppercase tracking-wide mt-1">Comments</p>
        </div>
        <div>
          <p className="font-semibold text-foreground">{match.lastAiReplyGeneratedAt ? formatDate(match.lastAiReplyGeneratedAt) : "—"}</p>
          <p className="text-[10px] uppercase tracking-wide mt-1">AI reply</p>
        </div>
      </div>

      {topComment ? (
        <div className="mt-3 rounded-lg border border-dashed border-muted-foreground/40 bg-muted/30 p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Top comment</p>
          <p className="mt-1 text-[11px] text-muted-foreground/90 line-clamp-3 whitespace-pre-line">
            {topComment.body}
          </p>
        </div>
      ) : null}
    </div>
  );
}
