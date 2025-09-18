"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import type { Id } from "../../../convex/_generated/dataModel";
import { useRedditPlaybooks, useRedditMatches, useRunPlaybookNow } from "@/logic/useRedditAutomations";
import { Plus, RefreshCw, CheckCircle, Clock, MessageCircle, AlertCircle, Activity } from "lucide-react";
import CreateAutomationDialog from "./components/CreateAutomationDialog";
import AutomationCard from "./components/AutomationCard";
import TicketCard from "./components/TicketCard";
import MatchDetails from "./components/MatchDetails";
import { Skeleton } from "@/components/ui/skeleton";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";

export default function RedditAutomationsPage() {
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbooks = useRedditPlaybooks(userId);

  const [selectedAutomation, setSelectedAutomation] = useState<Id<"redditAutomationsPlaybooks"> | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [tab, setTab] = useState<"pending" | "responded" | "completed">("pending");
  const [selectedMatch, setSelectedMatch] = useState<any | null>(null);

  const selected = playbooks?.find((p) => p.playbook._id === selectedAutomation)?.playbook;
  const matches = useRedditMatches(
    selected && userId
      ? { playbookId: selected._id, userId, status: tab }
      : undefined,
  );

  const stats = React.useMemo(() => {
    if (!playbooks) return { total: 0, active: 0, pending: 0, completed: 0 };
    return playbooks.reduce((acc, { playbook, stats }) => {
      acc.total += stats.total;
      acc.pending += stats.pending;
      acc.completed += stats.completed;
      if (playbook.status === "active") acc.active += 1;
      return acc;
    }, { total: 0, active: 0, pending: 0, completed: 0 });
  }, [playbooks]);

  const runPlaybookNow = useRunPlaybookNow();
  const handleSyncNow = async (id: Id<"redditAutomationsPlaybooks">) => {
    if (!userId) return;
    await runPlaybookNow({ playbookId: id, userId });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reddit Automations</h1>
          <p className="text-muted-foreground">Monitor Reddit conversations and engage with your target audience</p>
        </div>
        <Button size="lg" onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-5 w-5" /> Create Automation
        </Button>
      </div>

      {/* Stats row removed per request */}

      <ResizablePanelGroup direction="horizontal" className="min-h-[60vh] rounded-lg border">
        <ResizablePanel defaultSize={28} minSize={20} className="p-4">
          <div className="h-full flex flex-col">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Automations</h2>
              <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)} className="h-7">New</Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-1">
                {playbooks === undefined ? (
                  Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-14" />))
                ) : playbooks.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">No automations yet.</div>
                ) : (
                  playbooks.map(({ playbook, stats }) => (
                    <AutomationCard
                      key={playbook._id}
                      automation={playbook}
                      stats={stats}
                      isSelected={selectedAutomation === playbook._id}
                      onSelect={() => { setSelectedAutomation(playbook._id); setSelectedMatch(null); }}
                      onSync={handleSyncNow}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={42} minSize={30} className="p-4">
          <div className="p-2 h-full">
            {!selectedAutomation ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4"><MessageCircle className="h-8 w-8 text-muted-foreground" /></div>
                <h3 className="text-lg font-semibold mb-2">Select an Automation</h3>
                <p className="text-muted-foreground text-sm">Choose an automation from the list to view tickets</p>
              </div>
            ) : (
              <div className="space-y-4 h-full">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2">{selected?.name}{selected?.status === "active" && (<Badge variant="default" className="text-xs">Active</Badge>)}</h3>
                    <p className="text-sm text-muted-foreground">{selected?.includeSubreddits.join(", ")} • {selected?.keywords.join(", ")}</p>
                  </div>
                  <div className="flex items-center gap-1 text-green-600"><RefreshCw className="h-3 w-3 animate-spin" /><span className="text-xs">Live</span></div>
                </div>
                <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="h-[calc(100%-44px)] flex flex-col">
                  <TabsList className="grid w-full grid-cols-3"><TabsTrigger value="pending">Pending</TabsTrigger><TabsTrigger value="responded">Responded</TabsTrigger><TabsTrigger value="completed">Completed</TabsTrigger></TabsList>
                  <TabsContent value={tab} className="mt-3 flex-1 overflow-y-auto">
                    {matches === undefined ? (
                      <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-32" />))}</div>
                    ) : matches.length === 0 ? (
                      <div className="p-8 text-center text-sm text-muted-foreground">No {tab} tickets</div>
                    ) : (
                      <div className="space-y-1">
                        {matches.map((match) => (
                          <TicketCard key={match._id} match={match} userId={userId!} isSelected={selectedMatch?._id === match._id} onSelect={setSelectedMatch} />
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={30} minSize={20} className="p-4">
          <MatchDetails match={selectedMatch} />
        </ResizablePanel>
      </ResizablePanelGroup>

      <CreateAutomationDialog open={createOpen} onOpenChange={setCreateOpen} userId={userId} />
    </div>
  );
}
