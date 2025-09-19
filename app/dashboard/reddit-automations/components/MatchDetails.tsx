"use client";

import React, { useState, useTransition } from "react";
import { CheckCircle2, RefreshCw, Reply, Undo2 } from "lucide-react";
import { toast } from "sonner";

import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useGenerateAiReply, useUpdateMatchStatus } from "@/logic/useRedditAutomations";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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

const statusButtonLabel = (status: Doc<"redditAutomationsMatches">["status"]) => {
  const normalized = normalizeStatus(status);
  switch (normalized) {
    case "pending":
      return "Mark as replied";
    case "replied":
      return "Mark as pending";
    case "archived":
      return "Restore to pending";
    default:
      return "Update status";
  }
};

const nextStatus = (status: Doc<"redditAutomationsMatches">["status"]) => {
  const normalized = normalizeStatus(status);
  switch (normalized) {
    case "pending":
      return "replied";
    case "replied":
      return "pending";
    case "archived":
      return "pending";
    default:
      return "pending";
  }
};

const normalizeStatus = (
  status: Doc<"redditAutomationsMatches">["status"],
): "pending" | "replied" | "archived" => {
  if (status === "responded" || status === "completed") return "replied";
  if (status === "ignored") return "archived";
  return status;
};

export default function MatchDetails({ match }: Props) {
  const convexUser = useCurrentConvexUser();
  const updateMatchStatus = useUpdateMatchStatus();
  const generateAiReply = useGenerateAiReply();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isGenerating, startTransition] = useTransition();

  if (!match) {
    return (
      <div className="h-full flex items-center justify-center px-6 text-center text-sm text-muted-foreground">
        Select a Reddit thread to review details, generate AI replies, and track outreach.
      </div>
    );
  }

  const handleStatusUpdate = async (
    target: "pending" | "replied" | "archived",
    opts?: { archive?: boolean },
  ) => {
    if (!convexUser?._id) return;
    if (opts?.archive) setIsArchiving(true); else setIsUpdatingStatus(true);
    try {
      await updateMatchStatus({
        matchId: match._id as Id<"redditAutomationsMatches">,
        userId: convexUser._id,
        status: target,
        replyNotes: match.replyNotes,
      });
      toast.success(`Marked as ${target}.`);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to update status");
    } finally {
      setIsUpdatingStatus(false);
      setIsArchiving(false);
    }
  };

  const handleGenerateReply = () => {
    if (!convexUser?._id) return;
    startTransition(async () => {
      try {
        const response = await generateAiReply({
          userId: convexUser._id,
          playbookId: match.playbookId as Id<"redditAutomationsPlaybooks">,
          matchId: match._id as Id<"redditAutomationsMatches">,
        });
        toast.success("Draft reply generated");
        if (response.reply) {
          navigator?.clipboard?.writeText?.(response.reply).catch(() => undefined);
        }
      } catch (error) {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "Failed to generate reply");
      }
    });
  };

  const topComments = match.topComments ?? [];

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border/70 px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">r/{match.subreddit}</Badge>
              {match.keyword ? <Badge variant="secondary">{match.keyword}</Badge> : null}
            </div>
            <h2 className="text-base font-semibold text-foreground line-clamp-2">
              {match.title || "Reddit thread"}
            </h2>
            <p className="text-xs text-muted-foreground">{match.createdUtc ? formatDate(match.createdUtc * 1000) : "—"}</p>
          </div>
          <a
            href={match.permalink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View on Reddit
          </a>
        </div>

          <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline">Status: {normalizeStatus(match.status)}</Badge>
          {match.serpRank ? <Badge variant="secondary">SERP #{match.serpRank}</Badge> : null}
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isGenerating}
              onClick={handleGenerateReply}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="mr-2 h-3 w-3 animate-spin" /> Generating…
                </>
              ) : (
                <>
                  <Reply className="mr-2 h-3 w-3" /> Generate AI reply
                </>
              )}
            </Button>
            <Button
              variant={match.status === "replied" ? "outline" : "default"}
              size="sm"
              disabled={isUpdatingStatus || isArchiving}
              onClick={() => handleStatusUpdate(nextStatus(match.status))}
            >
              {isUpdatingStatus ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : match.status === "replied" ? (
                <Undo2 className="mr-2 h-3 w-3" />
              ) : (
                <CheckCircle2 className="mr-2 h-3 w-3" />
              )}
              {statusButtonLabel(match.status)}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={isArchiving || isUpdatingStatus}
              onClick={() => handleStatusUpdate("archived", { archive: true })}
            >
              {isArchiving ? <RefreshCw className="h-3 w-3 animate-spin" /> : "Archive"}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
        <section className="space-y-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground/70">Post</p>
          <p className="text-sm text-muted-foreground whitespace-pre-line">
            {(match.body && match.body.trim()) || "No body content"}
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-3 text-xs text-muted-foreground">
          <Metric label="Score" value={match.score ?? "—"} />
          <Metric label="Comments" value={match.numComments ?? "—"} />
          <Metric label="Last AI Reply" value={match.lastAiReplyGeneratedAt ? formatDate(match.lastAiReplyGeneratedAt) : "—"} />
        </section>

        {match.lastAiReply ? (
          <section className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground/70">AI draft reply</p>
            <div className="rounded-xl border border-border/70 bg-muted/10 px-3 py-3 text-sm text-foreground whitespace-pre-line">
              {match.lastAiReply}
            </div>
          </section>
        ) : null}

        {topComments.length ? (
          <section className="space-y-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground/70">Top comments</p>
            <div className="space-y-3">
              {topComments.map((comment) => (
                <CommentCard key={comment.id} comment={comment} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm font-semibold text-foreground">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">{label}</p>
    </div>
  );
}

function CommentCard({ comment }: { comment: NonNullable<Doc<"redditAutomationsMatches">["topComments"]>[number] }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/10 px-3 py-3 space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{comment.author || "Redditor"}</span>
        <span>{comment.score ?? "—"} points</span>
      </div>
      <p className="text-sm text-muted-foreground whitespace-pre-line">{comment.body}</p>
      {comment.replies && comment.replies.length ? (
        <div className="mt-2 space-y-2 border-l border-dashed border-border/60 pl-3">
          {comment.replies.slice(0, 3).map((reply) => (
            <div key={reply.id} className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{reply.author || "User"}</span>: {reply.body}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
