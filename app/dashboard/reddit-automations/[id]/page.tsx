"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";

import type { Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

import MatchDetails from "../components/MatchDetails";
import TicketCard from "../components/TicketCard";
import {
  useDiscoveryLogs,
  useRedditMatches,
  useRerunDiscovery,
} from "@/logic/useRedditAutomations";

const STATUS_TABS: Array<{ value: MatchStatus; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "replied", label: "Replied" },
  { value: "archived", label: "Archived" },
];

type MatchStatus = "pending" | "replied" | "archived";

type DocRedditPlaybook = Doc<"redditAutomationsPlaybooks">;
type DocRedditMatch = Doc<"redditAutomationsMatches">;
type DocRedditLog = Doc<"redditAutomationsLogs">;

const DISCOVERY_PHASE_LABELS: Record<string, { title: string; description: string }> = {
  queued: {
    title: "Queued",
    description: "We queued your discovery job and will start collecting SERP data next.",
  },
  "collecting-serp": {
    title: "Collecting SERP data",
    description: "Fetching Google SERP results for your high-intent keywords via DataForSEO.",
  },
  "hydrating-threads": {
    title: "Hydrating Reddit threads",
    description: "Pulling Reddit posts and comments that ranked on Google.",
  },
  "saving-results": {
    title: "Saving matches",
    description: "Writing hydrated Reddit threads back into your dashboard.",
  },
  completed: {
    title: "Completed",
    description: "Discovery finished and your dashboard is up to date.",
  },
};

const STEP_SEQUENCE: Array<"collecting-serp" | "hydrating-threads" | "saving-results"> = [
  "collecting-serp",
  "hydrating-threads",
  "saving-results",
];

export default function RedditAutomationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbookId = params?.id as string | undefined;

  const playbookData = useQuery(
    api.redditAutomations.getPlaybook,
    userId && playbookId ? { playbookId: playbookId as Id<"redditAutomationsPlaybooks">, userId } : "skip",
  );
  const playbook = playbookData?.playbook as DocRedditPlaybook | undefined;
  const stats = playbookData?.stats;

  const [activeStatus, setActiveStatus] = useState<MatchStatus>("pending");
  const matches = useRedditMatches(
    playbook && userId
      ? {
          playbookId: playbook._id as Id<"redditAutomationsPlaybooks">,
          userId,
          status: activeStatus,
        }
      : undefined,
  ) as DocRedditMatch[];

  const logs = useDiscoveryLogs(
    playbook && userId
      ? {
          playbookId: playbook._id as Id<"redditAutomationsPlaybooks">,
          userId,
          limit: 100,
        }
      : undefined,
  ) as DocRedditLog[];

  const [selectedMatch, setSelectedMatch] = useState<DocRedditMatch | null>(null);

  React.useEffect(() => {
    if (!selectedMatch || !matches.find((match) => match._id === selectedMatch._id)) {
      setSelectedMatch(matches[0] ?? null);
    }
  }, [matches, selectedMatch]);

  const rerunDiscovery = useRerunDiscovery();

  const latestPhase = playbook?.latestDiscoveryPhase;
  const latestStatus = playbook?.latestDiscoveryStatus;
  const phaseInfo = latestPhase ? DISCOVERY_PHASE_LABELS[latestPhase] : undefined;

  const activeStepIndex = useMemo(() => {
    if (!latestPhase) return -1;
    if (latestPhase === "queued") return -1;
    if (latestPhase === "completed") return STEP_SEQUENCE.length;
    const idx = STEP_SEQUENCE.indexOf(latestPhase as (typeof STEP_SEQUENCE)[number]);
    return idx;
  }, [latestPhase]);

  const discoveryHeadline = useMemo(() => {
    if (!latestStatus) return "No discovery runs yet.";
    if (latestStatus === "running") {
      const label = phaseInfo?.title ?? "Processing";
      return `Currently running: ${label}`;
    }
    if (latestStatus === "completed") {
      if (playbook?.lastDiscoveryCompletedAt) {
        return `Last discovery finished ${new Date(playbook.lastDiscoveryCompletedAt).toLocaleString()}`;
      }
      return "Last discovery finished.";
    }
    if (latestStatus === "failed") {
      return "Last discovery failed. Please rerun the job.";
    }
    if (latestStatus === "pending" || latestStatus === "scheduled") {
      return "Discovery queued and waiting to start.";
    }
    return `Last job status: ${latestStatus}`;
  }, [latestStatus, phaseInfo?.title, playbook?.lastDiscoveryCompletedAt]);

  const parseMetadata = React.useCallback((value?: string | null) => {
    if (!value) return null;
    try {
      return JSON.parse(value);
    } catch (error) {
      console.warn("Failed to parse discovery log metadata", error);
      return null;
    }
  }, []);

  const handleRerun = async () => {
    if (!playbook || !userId) return;
    try {
      await rerunDiscovery({ playbookId: playbook._id as Id<"redditAutomationsPlaybooks">, userId });
      toast.success("Discovery job triggered");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to rerun discovery");
    }
  };

  const headerStats = useMemo(() => {
    if (!stats) {
      return [
        { label: "Pending", value: "—" },
        { label: "Replied", value: "—" },
        { label: "Archived", value: "—" },
        { label: "Matches", value: "—" },
      ];
    }
    return [
      { label: "Pending", value: stats.pending },
      { label: "Replied", value: stats.replied },
      { label: "Archived", value: stats.archived },
      { label: "Matches", value: stats.total },
    ];
  }, [stats]);

  if (!playbookId) {
    return null;
  }

  if (!playbook) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="h-9 w-28 rounded bg-muted animate-pulse" />
        <div className="h-32 rounded-xl border border-dashed border-muted-foreground/40 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col gap-6">
        <button
          onClick={() => router.push("/dashboard/reddit-automations")}
          className="flex items-center gap-2 w-fit text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to automations
        </button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Image src="/favicon.ico" alt="trackings.ai" width={40} height={40} className="rounded" />
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">{playbook?.name ?? "Loading…"}</h1>
              <p className="text-xs text-muted-foreground">{playbook?.domain}</p>
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <Badge variant="outline">{playbook?.status ?? "—"}</Badge>
                {latestStatus ? (
                  <Badge variant="secondary">
                    {latestStatus === "running"
                      ? phaseInfo?.title
                        ? `Running • ${phaseInfo.title}`
                        : "Discovery running"
                      : `Last job: ${latestStatus}`}
                  </Badge>
                ) : null}
                {latestPhase && latestStatus !== "running" ? (
                  <Badge variant="outline">Phase: {phaseInfo?.title ?? latestPhase}</Badge>
                ) : null}
                {playbook?.lastDiscoveryCompletedAt ? (
                  <Badge variant="outline">Completed {new Date(playbook.lastDiscoveryCompletedAt).toLocaleString()}</Badge>
                ) : null}
              </div>
            </div>
          </div>
          <Button onClick={handleRerun} className="sm:w-auto" variant="outline">
            Rerun discovery
          </Button>
        </div>

        <div className="rounded-xl border border-border/70 bg-muted/10 p-4 space-y-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-foreground">Discovery status</p>
                <p className="text-sm text-muted-foreground mt-1">{discoveryHeadline}</p>
                {latestStatus === "running" && phaseInfo ? (
                  <p className="text-xs text-muted-foreground">{phaseInfo.description}</p>
                ) : null}
              </div>
              {latestPhase ? <Badge variant="outline">{phaseInfo?.title ?? latestPhase}</Badge> : null}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {playbook?.lastDiscoveryStartedAt ? (
                <span>Started: {new Date(playbook.lastDiscoveryStartedAt).toLocaleString()}</span>
              ) : null}
              {playbook?.lastDiscoveryCompletedAt ? (
                <span>Completed: {new Date(playbook.lastDiscoveryCompletedAt).toLocaleString()}</span>
              ) : null}
            </div>
          </div>

          <div className="space-y-3">
            {STEP_SEQUENCE.map((step, index) => {
              const info = DISCOVERY_PHASE_LABELS[step];
              const isComplete = activeStepIndex > index;
              const isActive = activeStepIndex === index;
              return (
                <div key={step} className="flex items-start gap-3">
                  <div
                    className={`mt-1 h-2.5 w-2.5 rounded-full ${
                      isComplete
                        ? "bg-primary"
                        : isActive
                        ? "border border-primary bg-primary/20"
                        : "border border-border bg-background"
                    }`}
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">{info.title}</p>
                    <p className="text-xs text-muted-foreground">{info.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-border/60 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">Recent activity</p>
              <span className="text-xs text-muted-foreground">
                Showing latest {Math.min(logs.length, 10)} of {logs.length}
              </span>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {logs.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  We will log each keyword step here while discovery runs.
                </p>
              ) : (
                logs.slice(0, 10).map((log) => {
                  const metadata = parseMetadata(log.metadata);
                  return (
                    <div key={log._id} className="flex items-start gap-3">
                      <span className="text-xs text-muted-foreground w-20 shrink-0">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
                            {log.level}
                          </Badge>
                          <span className="text-xs text-muted-foreground uppercase tracking-wide">
                            {log.step}
                          </span>
                          {log.keyword ? (
                            <Badge variant="secondary" className="text-[10px]">
                              {log.keyword}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-foreground">{log.message}</p>
                        {metadata ? (
                          <pre className="text-[11px] leading-4 text-muted-foreground bg-muted/40 rounded-md px-2 py-1 overflow-x-auto">
                            {JSON.stringify(metadata, null, 2)}
                          </pre>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4 text-center border border-border/70 rounded-xl py-4 px-4 bg-muted/20">
          {headerStats.map((stat) => (
            <div key={stat.label}>
              <p className="text-sm font-semibold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,1fr)]">
        <div className="space-y-4">
          <Tabs value={activeStatus} onValueChange={(value) => setActiveStatus(value as MatchStatus)}>
            <TabsList className="mb-1">
              {STATUS_TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {STATUS_TABS.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="space-y-3">
                {matches.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-muted-foreground/40 py-10 text-center text-sm text-muted-foreground">
                    No {tab.label.toLowerCase()} threads yet.
                  </div>
                ) : (
                  matches.map((match) => (
                    <TicketCard
                      key={match._id}
                      match={match}
                      isSelected={selectedMatch?._id === match._id}
                      onSelect={() => setSelectedMatch(match)}
                    />
                  ))
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/80 min-h-[400px]">
          <MatchDetails match={selectedMatch as DocRedditMatch | null} />
        </div>
      </div>
    </div>
  );
}
