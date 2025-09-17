"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditReplies } from "@/logic/useRedditAutomations";

interface Props {
  match: Doc<"redditAutomationsMatches"> | null;
  onOpenChange: (open: boolean) => void;
}

export default function ReplyDialog({ match, onOpenChange }: Props) {
  const open = !!match;
  const convexUser = useCurrentConvexUser();
  const replies = useRedditReplies(
    match && convexUser?._id
      ? { matchId: match._id as Id<"redditAutomationsMatches">, userId: convexUser._id }
      : undefined,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Discord Replies</DialogTitle>
          <DialogDescription>Replies linked to this Reddit match.</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[420px] pr-2">
          <div className="space-y-3">
            {(!replies || replies.length === 0) && (
              <div className="text-sm text-muted-foreground">No replies yet.</div>
            )}
            {replies?.map((r) => (
              <div key={r._id} className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{r.discordAuthorName || r.discordAuthorId || "User"}</div>
                  <div className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</div>
                </div>
                <div className="mt-1 text-sm text-foreground whitespace-pre-wrap">{r.content}</div>
                <div className="mt-2 flex items-center gap-2">
                  {r.completionDetected && <Badge>Completed</Badge>}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

