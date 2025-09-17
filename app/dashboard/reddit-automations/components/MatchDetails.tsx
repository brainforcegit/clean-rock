"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
 
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { useRedditReplies } from "@/logic/useRedditAutomations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { ExternalLink, MessageCircle, CheckCircle } from "lucide-react";

interface Props {
  match?: Doc<"redditAutomationsMatches"> | null;
}

export default function MatchDetails({ match }: Props) {
  const convexUser = useCurrentConvexUser();
  const replies = useRedditReplies(
    match && convexUser?._id
      ? { matchId: match._id as Id<"redditAutomationsMatches">, userId: convexUser._id }
      : undefined,
  );

  if (!match) return <div className="p-4 h-full text-sm text-muted-foreground">Select a ticket to view details.</div>;

  const text = (match.title ? match.title + "\n\n" : "") + (match.body || "");

  return (
    <div className="p-0 h-full flex flex-col">
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">r/{match.subreddit}</Badge>
              <Badge>{match.kind.toUpperCase()}</Badge>
            </div>
            <h3 className="text-base font-medium mt-2 line-clamp-1">{match.title || (match.kind === "post" ? "Post" : "Comment")}</h3>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <a href={`https://www.reddit.com${match.permalink}`} target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4 mr-1" /> Open
            </a>
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium mb-2">Content</h4>
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">
              {text || "No content"}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2">Matched Keywords</h4>
            <div className="flex flex-wrap gap-2">
              {(match.matchedKeywords || []).map((k) => (
                <Badge key={k} variant="secondary" className="rounded-sm">{k}</Badge>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><MessageCircle className="h-4 w-4" /> Replies</h4>
            {(!replies || replies.length === 0) ? (
              <div className="text-sm text-muted-foreground">No replies yet.</div>
            ) : (
              <div className="space-y-3">
                {replies.map(r => (
                  <div key={r._id} className="rounded bg-muted/30 p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium">{r.discordAuthorName || r.discordAuthorId || "User"}</div>
                      <div className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="text-sm mt-1 whitespace-pre-wrap">{r.content}</div>
                    {r.completionDetected && (
                      <div className="mt-2 text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Completed
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
