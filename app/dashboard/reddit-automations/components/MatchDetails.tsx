"use client";

import * as React from "react";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { useRedditReplies } from "@/logic/useRedditAutomations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

interface Props {
  match?: Doc<"redditAutomationsMatches"> | null;
}

const formatDate = (value?: number) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "—";
  }
};

export default function MatchDetails({ match }: Props) {
  const convexUser = useCurrentConvexUser();
  const replies = useRedditReplies(
    match && convexUser?._id
      ? { matchId: match._id as Id<"redditAutomationsMatches">, userId: convexUser._id }
      : undefined,
  );

  if (!match) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground px-6 text-center">
        Select a conversation to see Reddit content and Discord replies.
      </div>
    );
  }

  const text = (match.title ? match.title + "\n\n" : "") + (match.body || "");
  const created = match.createdUtc ? formatDate(match.createdUtc * 1000) : formatDate(match.firstSeenAt);
  const notified = formatDate(match.discordNotifiedAt);
  const firstReply = formatDate(match.firstReplyAt);
  const lastReply = formatDate(match.lastReplyAt);
  const upvotes = typeof match.score === "number" ? match.score : "—";
  const ratio = typeof match.upvoteRatio === "number" ? `${Math.round(match.upvoteRatio * 100)}%` : "—";
  const comments = typeof match.numComments === "number" ? match.numComments : "—";

  return (
    <div className="h-full flex flex-col">
      <header className="border-b border-border/70 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted-foreground/70">r/{match.subreddit} • {match.kind}</p>
            <h2 className="mt-2 text-base font-semibold text-foreground line-clamp-2">
              {match.title || (match.kind === "post" ? "Reddit post" : "Comment")}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{created}</p>
          </div>
          <a
            href={`https://www.reddit.com${match.permalink}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-primary hover:underline"
          >
            Open on Reddit
          </a>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        <section>
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground/70 mb-2">Content</h3>
          <p className="text-sm text-muted-foreground whitespace-pre-line">
            {text || "No content"}
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 text-xs text-muted-foreground">
          <div>
            <p className="uppercase tracking-wide text-[10px] text-muted-foreground/70">Reddit metrics</p>
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between"><span>Score</span><span className="text-foreground font-medium">{upvotes}</span></div>
              <div className="flex items-center justify-between"><span>Upvote ratio</span><span className="text-foreground font-medium">{ratio}</span></div>
              <div className="flex items-center justify-between"><span>Comments</span><span className="text-foreground font-medium">{comments}</span></div>
            </div>
          </div>
          <div>
            <p className="uppercase tracking-wide text-[10px] text-muted-foreground/70">Discord activity</p>
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between"><span>Alert sent</span><span className="text-foreground font-medium">{notified}</span></div>
              <div className="flex items-center justify-between"><span>First reply</span><span className="text-foreground font-medium">{firstReply}</span></div>
              <div className="flex items-center justify-between"><span>Last reply</span><span className="text-foreground font-medium">{lastReply}</span></div>
              <div className="flex items-center justify-between"><span>Reply count</span><span className="text-foreground font-medium">{match.replyCount ?? 0}</span></div>
            </div>
          </div>
        </section>

        {match.matchedKeywords?.length ? (
          <section>
            <p className="text-xs uppercase tracking-wide text-muted-foreground/70 mb-2">Matched keywords</p>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {match.matchedKeywords.map((keyword) => (
                <span
                  key={keyword}
                  className="rounded-full border border-border/70 px-3 py-1 bg-muted/20 text-foreground/90"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-muted-foreground/70">Discord replies</p>
            <span className="text-[11px] text-muted-foreground">{replies?.length ?? 0} captured</span>
          </div>
          {(!replies || replies.length === 0) ? (
            <div className="rounded-lg border border-dashed border-muted-foreground/40 py-6 text-center text-sm text-muted-foreground">
              No replies yet.
            </div>
          ) : (
            <div className="space-y-3">
              {replies.map((reply) => (
                <div key={reply._id} className="rounded-xl border border-border/70 bg-muted/10 px-3 py-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{reply.discordAuthorName || reply.discordAuthorId || "Member"}</span>
                    <span>{formatDate(reply.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm text-foreground whitespace-pre-line">{reply.content}</p>
                  {reply.completionDetected && (
                    <p className="mt-2 text-[11px] uppercase tracking-wide text-green-600">Marked complete</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
