"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import ReplyDialog from "./ReplyDialog";

interface Props {
  matches: Doc<"redditAutomationsMatches">[] | undefined;
  userId: Id<"users">;
}

function snippet(text?: string, n: number = 160) {
  if (!text) return "";
  return text.length <= n ? text : text.slice(0, n) + "…";
}

export default function MatchList({ matches, userId }: Props) {
  const updateStatus = useMutation(api.redditAutomations.updateMatchStatus);
  const [replyFor, setReplyFor] = React.useState<Doc<"redditAutomationsMatches"> | null>(null);

  if (!matches) {
    return (
      <div className="text-sm text-muted-foreground">Loading…</div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
        No matches yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {matches.map((m) => (
        <Card key={m._id} className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">r/{m.subreddit}</Badge>
              <Badge>{m.kind.toUpperCase()}</Badge>
              {m.status !== "pending" && (
                <Badge variant="secondary">{m.status}</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground">{new Date(m.firstSeenAt).toLocaleString()}</div>
          </div>
          <Separator className="my-3" />
          <div className="space-y-1">
            {m.title && <div className="font-medium text-sm">{m.title}</div>}
            {m.body && <div className="text-sm text-muted-foreground">{snippet(m.body)}</div>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(m.matchedKeywords || []).map((k) => (
              <Badge key={k} variant="secondary" className="rounded-sm">{k}</Badge>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button variant="secondary" size="sm" asChild>
              <a href={`https://www.reddit.com${m.permalink}`} target="_blank" rel="noreferrer">Open Reddit</a>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setReplyFor(m)}>View Replies</Button>
            {m.status !== "completed" && (
              <Button
                size="sm"
                onClick={() => updateStatus({ matchId: m._id, userId, status: "completed" })}
              >
                Mark Completed
              </Button>
            )}
          </div>
        </Card>
      ))}

      <ReplyDialog match={replyFor} onOpenChange={(o) => !o && setReplyFor(null)} />
    </div>
  );
}

