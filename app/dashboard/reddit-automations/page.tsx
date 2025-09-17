"use client";

import React, { useMemo, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import type { Id } from "../../../convex/_generated/dataModel";
import { useRedditPlaybooks, useRedditMatches } from "@/logic/useRedditAutomations";
import { PlaybookList } from "./components/PlaybookList";
import CreatePlaybookDialog from "./components/CreatePlaybookDialog";
import MatchList from "./components/MatchList";

export default function RedditAutomationsPage() {
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbooks = useRedditPlaybooks(userId);

  const [selectedPlaybook, setSelectedPlaybook] = useState<Id<"redditPlaybooks"> | undefined>(
    undefined,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [tab, setTab] = useState<"pending" | "responded" | "completed" | "all">("pending");

  const isLoading = !playbooks;
  const selected = useMemo(() => {
    return playbooks?.find((p) => p.playbook._id === selectedPlaybook)?.playbook;
  }, [playbooks, selectedPlaybook]);

  const onSelect = useCallback((id: Id<"redditPlaybooks">) => setSelectedPlaybook(id), []);

  const matches = useRedditMatches(
    selected && userId
      ? {
          playbookId: selected._id,
          userId,
          status: tab === "all" ? undefined : tab,
        }
      : undefined,
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="md:col-span-1">
        <PlaybookList
          items={playbooks}
          isLoading={isLoading}
          selectedId={selectedPlaybook}
          onSelect={onSelect}
          onCreate={() => setCreateOpen(true)}
        />
      </div>

      <div className="md:col-span-2">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-medium">Match Workspace</h2>
              <p className="text-sm text-muted-foreground">Review Reddit hits and reply progress.</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
                New Playbook
              </Button>
            </div>
          </div>
          <Separator className="my-3" />

          {!selected ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              Select a playbook to view matches.
            </div>
          ) : (
            <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
              <TabsList>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="responded">Responded</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
              <TabsContent value="pending">
                <MatchList matches={matches} userId={userId!} />
              </TabsContent>
              <TabsContent value="responded">
                <MatchList matches={matches} userId={userId!} />
              </TabsContent>
              <TabsContent value="completed">
                <MatchList matches={matches} userId={userId!} />
              </TabsContent>
              <TabsContent value="all">
                <MatchList matches={matches} userId={userId!} />
              </TabsContent>
            </Tabs>
          )}
        </Card>
      </div>

      <CreatePlaybookDialog open={createOpen} onOpenChange={setCreateOpen} userId={userId} />
    </div>
  );
}

