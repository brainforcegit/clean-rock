"use client";

import React, { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import type { Id } from "../../../convex/_generated/dataModel";
import { useRedditPlaybooks, useRedditMatches } from "@/logic/useRedditAutomations";
import {
  Plus,
  RefreshCw,
  CheckCircle,
  Clock,
  MessageCircle,
  ExternalLink,
  AlertCircle,
  Activity
} from "lucide-react";
import CreateAutomationDialog from "./components/CreateAutomationDialog";
import AutomationCard from "./components/AutomationCard";
import TicketCard from "./components/TicketCard";
import { Skeleton } from "@/components/ui/skeleton";

export default function RedditAutomationsPage() {
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbooks = useRedditPlaybooks(userId);

  const [selectedAutomation, setSelectedAutomation] = useState<Id<"redditAutomationsPlaybooks"> | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [tab, setTab] = useState<"pending" | "responded" | "completed">("pending");

  const selected = playbooks?.find((p) => p.playbook._id === selectedAutomation)?.playbook;

  const matches = useRedditMatches(
    selected && userId
      ? {
          playbookId: selected._id,
          userId,
          status: tab,
        }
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

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reddit Automations</h1>
          <p className="text-muted-foreground">
            Monitor Reddit conversations and engage with your target audience
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => setCreateOpen(true)}
          className="gap-2 shadow-lg"
        >
          <Plus className="h-5 w-5" />
          Create Automation
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-500" />
            <span className="text-sm text-muted-foreground">Active</span>
          </div>
          <div className="text-2xl font-bold mt-1">{stats.active}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-500" />
            <span className="text-sm text-muted-foreground">Pending</span>
          </div>
          <div className="text-2xl font-bold mt-1">{stats.pending}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span className="text-sm text-muted-foreground">Completed</span>
          </div>
          <div className="text-2xl font-bold mt-1">{stats.completed}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-purple-500" />
            <span className="text-sm text-muted-foreground">Total</span>
          </div>
          <div className="text-2xl font-bold mt-1">{stats.total}</div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Automations List */}
        <div className="lg:col-span-1">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Your Automations</h2>
              {playbooks?.some(p => p.playbook.status === "active") && (
                <div className="flex items-center gap-1 text-green-600">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span className="text-xs font-medium">Monitoring</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {playbooks === undefined ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24" />
                ))
              ) : playbooks.length === 0 ? (
                <Card className="p-6 border-dashed">
                  <div className="text-center space-y-3">
                    <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto" />
                    <div>
                      <p className="font-medium">No automations yet</p>
                      <p className="text-sm text-muted-foreground">
                        Create your first automation to start monitoring Reddit
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setCreateOpen(true)}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Automation
                    </Button>
                  </div>
                </Card>
              ) : (
                playbooks.map(({ playbook, stats }) => (
                  <AutomationCard
                    key={playbook._id}
                    playbook={playbook}
                    stats={stats}
                    isSelected={selectedAutomation === playbook._id}
                    onSelect={() => setSelectedAutomation(playbook._id)}
                  />
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Tickets Section */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            {!selectedAutomation ? (
              <div className="text-center py-12">
                <div className="mb-4">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Select an Automation</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Choose an automation from the list to view and manage conversation tickets
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Automation Header */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      {selected?.name}
                      {selected?.status === "active" && (
                        <Badge variant="default" className="text-xs">
                          Active
                        </Badge>
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {selected?.includeSubreddits.join(", ")} • {selected?.keywords.join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-green-600">
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span className="text-xs">Live</span>
                  </div>
                </div>

                {/* Tabs */}
                <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="pending" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Pending
                    </TabsTrigger>
                    <TabsTrigger value="responded" className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4" />
                      Responded
                    </TabsTrigger>
                    <TabsTrigger value="completed" className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Completed
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value={tab} className="mt-4">
                    {matches === undefined ? (
                      <div className="space-y-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Skeleton key={i} className="h-32" />
                        ))}
                      </div>
                    ) : matches.length === 0 ? (
                      <Card className="p-8 border-dashed">
                        <div className="text-center">
                          <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                          <p className="font-medium mb-1">No {tab} tickets</p>
                          <p className="text-sm text-muted-foreground">
                            {tab === "pending"
                              ? "No new conversations found yet. The automation is actively monitoring Reddit."
                              : tab === "responded"
                              ? "No responses pending completion."
                              : "No completed conversations yet."
                            }
                          </p>
                        </div>
                      </Card>
                    ) : (
                      <div className="space-y-3">
                        {matches.map((match) => (
                          <TicketCard
                            key={match._id}
                            match={match}
                            userId={userId!}
                          />
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </Card>
        </div>
      </div>

      <CreateAutomationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        userId={userId}
      />
    </div>
  );
}