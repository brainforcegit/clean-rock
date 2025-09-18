"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditMatches, useRedditPlaybooks, useRunPlaybookNow } from "@/logic/useRedditAutomations";
import { api } from "../../../../convex/_generated/api";
import { useQuery } from "convex/react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, RefreshCw } from "lucide-react";
import TicketCard from "../components/TicketCard";
import MatchDetails from "../components/MatchDetails";

const formatList = (values: string[]) => {
  if (!values.length) return "—";
  if (values.length <= 3) return values.join(", ");
  return `${values.slice(0, 3).join(", ")} +${values.length - 3}`;
};

export default function RedditAutomationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbookId = (params?.id as string) as unknown as Id<"redditAutomationsPlaybooks">;

  const playbook = useQuery(api.redditAutomations.getPlaybook, userId && playbookId ? { playbookId, userId } : "skip");
  const userPlaybooks = useRedditPlaybooks(userId);
  const summary = useMemo(() => userPlaybooks?.find((p) => p.playbook._id === playbookId), [userPlaybooks, playbookId]);

  const [tab, setTab] = useState<"pending" | "responded" | "completed">("pending");
  const matches = useRedditMatches(playbook && userId ? { playbookId, userId, status: tab } : undefined);
  const [selectedMatch, setSelectedMatch] = useState<any | null>(null);

  useEffect(() => {
    if (matches && matches.length > 0) {
      setSelectedMatch((prev) => prev && matches.some((m) => m._id === prev._id) ? prev : matches[0]);
    } else {
      setSelectedMatch(null);
    }
  }, [matches]);

  const runPlaybookNow = useRunPlaybookNow();
  const [syncing, setSyncing] = useState(false);

  const onSyncNow = async () => {
    if (!userId) return;
    setSyncing(true);
    try {
      await runPlaybookNow({ playbookId, userId });
    } finally {
      setSyncing(false);
    }
  };

  const headerSubtitle = useMemo(() => {
    if (!summary) return "";
    return `${formatList(summary.playbook.includeSubreddits.map((s) => `r/${s}`))} • ${formatList(summary.playbook.keywords)}`;
  }, [summary]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground cursor-pointer w-fit" onClick={() => router.push("/dashboard/reddit-automations")}> 
          <ChevronLeft className="h-4 w-4" /> Back to automations
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Image src="/favicon.ico" alt="trackings.ai" width={40} height={40} className="rounded" />
            <div>
              <h1 className="text-2xl font-semibold">{summary?.playbook.name || "Loading"}</h1>
              <p className="text-sm text-muted-foreground mt-1">{headerSubtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="text-xs text-muted-foreground px-3 py-2 rounded-full border border-border/70">
              {summary?.playbook.status === "active" ? "Active" : summary?.playbook.status}
            </div>
            <Button onClick={onSyncNow} disabled={syncing} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
              Sync now
            </Button>
          </div>
        </div>

        {summary && (
          <div className="grid gap-4 sm:grid-cols-4 text-center border border-border/70 rounded-xl py-4 px-4 bg-muted/10">
            <div>
              <p className="text-sm font-semibold text-foreground">{summary.stats.pending}</p>
              <p className="text-xs text-muted-foreground mt-1">Pending</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{summary.stats.responded}</p>
              <p className="text-xs text-muted-foreground mt-1">Responded</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{summary.stats.completed}</p>
              <p className="text-xs text-muted-foreground mt-1">Completed</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{summary.stats.total}</p>
              <p className="text-xs text-muted-foreground mt-1">Total tracked</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,1fr)]">
        <div className="space-y-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList className="mb-1">
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="responded">Responded</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
            </TabsList>
            <TabsContent value={tab} className="space-y-3">
              {matches === undefined ? (
                Array.from({ length: 3 }).map((_, idx) => <Skeleton key={idx} className="h-28 rounded-xl" />)
              ) : matches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-muted-foreground/40 py-10 text-center text-sm text-muted-foreground">
                  No {tab} conversations yet.
                </div>
              ) : (
                matches.map((match) => (
                  <TicketCard
                    key={match._id}
                    match={match}
                    userId={userId!}
                    isSelected={selectedMatch?._id === match._id}
                    onSelect={setSelectedMatch}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/80 min-h-[400px]">
          <MatchDetails match={selectedMatch} />
        </div>
      </div>
    </div>
  );
}
