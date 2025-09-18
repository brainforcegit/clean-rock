"use client";

import React from "react";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";

interface Props {
  match: Doc<"redditAutomationsMatches">;
  userId: Id<"users">;
  isSelected?: boolean;
  onSelect?: (m: Doc<"redditAutomationsMatches">) => void;
}

const formatDateTime = (value?: number) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "—";
  }
};

export default function TicketCard({ match, isSelected, onSelect }: Props) {
  const createdAt = match.createdUtc ? new Date(match.createdUtc * 1000) : new Date(match.firstSeenAt);
  const createdDisplay = formatDateTime(createdAt.getTime());
  const replies = match.replyCount ?? 0;
  const score = typeof match.score === "number" ? match.score : "—";
  const lastReply = match.lastReplyAt ? formatDateTime(match.lastReplyAt) : "—";
  const previewSource = `${match.title ? `${match.title}\n\n` : ""}${match.body || ""}`.trim();
  const preview = previewSource ? previewSource.slice(0, 220) + (previewSource.length > 220 ? "…" : "") : "No content";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(match)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.(match);
        }
      }}
      className={`rounded-xl border px-4 py-3 transition shadow-sm hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isSelected ? "border-primary/60 bg-primary/5" : "border-border/70 bg-background"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground/70">{match.status}</p>
          <h3 className="mt-1 text-sm font-semibold text-foreground line-clamp-1">
            {match.title || (match.kind === "post" ? "Reddit post" : "Comment thread")}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {createdDisplay} • r/{match.subreddit}
          </p>
        </div>
        <a
          href={`https://www.reddit.com${match.permalink}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-medium text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          Open
        </a>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground line-clamp-3 whitespace-pre-line">
        {preview}
      </p>

      {match.matchedKeywords?.length ? (
        <div className="mt-3 text-[11px] text-muted-foreground/80">
          Matched keywords: <span className="text-foreground/90">{match.matchedKeywords.join(", ")}</span>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
        <div>
          <p className="font-medium text-foreground">{score}</p>
          <p className="text-[11px] uppercase tracking-wide mt-1">Score</p>
        </div>
        <div>
          <p className="font-medium text-foreground">{replies}</p>
          <p className="text-[11px] uppercase tracking-wide mt-1">Replies captured</p>
        </div>
        <div>
          <p className="font-medium text-foreground">{lastReply}</p>
          <p className="text-[11px] uppercase tracking-wide mt-1">Last reply</p>
        </div>
      </div>
    </div>
  );
}
