"use client";

import React, { useState, useMemo } from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useProjectRealtimeMonitors,
  useProjectRealtimePosts,
  useCreateRealtimeMonitor,
  useUpdateRealtimeMonitor,
  useUpdateMonitorStatus,
  useDeleteRealtimeMonitor,
  useManualPollMonitor,
} from "../../logic/useRealtimeRedditMonitors";
import { Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadsGrid from "./RedditThreadsGrid";
import CreateMonitorModal from "./CreateMonitorModal";
import {
  Loader2,
  Activity,
  CheckCircle,
  AlertCircle,
  Plus,
  Settings,
  Play,
  Pause,
  Trash2,
  Clock,
  MoreVertical,
  Edit,
} from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Thread {
  id: string;
  title: string;
  content?: string;
  subreddit: string;
  author: string;
  timeAgo: string;
  upvotes: number;
  comments: number;
  ranking?: number;
  keyword?: string;
  url?: string;
  aiReply?: string;
  isReplied?: boolean;
  estimatedTraffic?: number;
}

interface RealtimeRedditMonitorTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    domains?: string[];
    keywordSource: "domain_extraction" | "manual_entry";
    totalRedditThreads?: number;
    totalComments?: number;
    status?: string;
    progress?: number;
    progressMessage?: string;
    errorMessage?: string;
    testMode?: boolean;
  };
}

// Helper function to format time ago
const formatTimeAgo = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (years > 0) {
    return `${years} year${years > 1 ? 's' : ''} ago`;
  } else if (months > 0) {
    return `${months} month${months > 1 ? 's' : ''} ago`;
  } else if (days > 0) {
    return `${days} day${days > 1 ? 's' : ''} ago`;
  } else if (hours > 0) {
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else {
    return 'Just now';
  }
};

export default function RealtimeRedditMonitorTab({
  project,
}: RealtimeRedditMonitorTabProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingMonitor, setIsCreatingMonitor] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState<any>(null);
  const [isEditingMonitor, setIsEditingMonitor] = useState(false);
  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const monitors = useProjectRealtimeMonitors(projectId, convexUser?._id);
  const realtimePosts = useProjectRealtimePosts(projectId, convexUser?._id);
  const createMonitor = useCreateRealtimeMonitor();
  const updateMonitor = useUpdateRealtimeMonitor();
  const updateMonitorStatus = useUpdateMonitorStatus();
  const deleteMonitor = useDeleteRealtimeMonitor();
  const manualPoll = useManualPollMonitor();

  const handleCreateMonitor = async (monitorData: {
    name: string;
    keywords: string[];
    subreddits: string[];
    allowNsfw?: boolean;
  }) => {
    if (!convexUser) return;

    setIsCreatingMonitor(true);
    try {
      if (editingMonitor) {
        // Update existing monitor
        await updateMonitor({
          monitorId: editingMonitor._id,
          userId: convexUser._id,
          ...monitorData,
        });
        toast.success("Monitor updated successfully");
        setEditingMonitor(null);
        setIsCreateModalOpen(false);
      } else {
        // Create new monitor
        await createMonitor({
          userId: convexUser._id,
          projectId,
          ...monitorData,
        });
        toast.success("Monitor created successfully");
        setIsCreateModalOpen(false);
      }
    } catch (error) {
      console.error("Failed to save monitor:", error);
      toast.error("Failed to save monitor");
    } finally {
      setIsCreatingMonitor(false);
    }
  };

  const handleEditMonitor = (monitor: any) => {
    setEditingMonitor(monitor);
    setIsCreateModalOpen(true);
  };

  const handleToggleMonitor = async (
    monitorId: Id<"realtimeRedditMonitors">,
    currentStatus: string
  ) => {
    if (!convexUser) return;

    try {
      const newStatus = currentStatus === "active" ? "paused" : "active";
      await updateMonitorStatus({
        monitorId,
        userId: convexUser._id,
        status: newStatus,
      });
      toast.success(`Monitor ${newStatus === "active" ? "activated" : "paused"}`);
    } catch (error) {
      console.error("Failed to toggle monitor:", error);
      toast.error("Failed to update monitor");
    }
  };

  const handleDeleteMonitor = async (monitorId: Id<"realtimeRedditMonitors">) => {
    if (!convexUser) return;

    try {
      await deleteMonitor({
        monitorId,
        userId: convexUser._id,
      });
      toast.success("Monitor deleted");
    } catch (error) {
      console.error("Failed to delete monitor:", error);
      toast.error("Failed to delete monitor");
    }
  };

  const handleManualPoll = async (monitorId: Id<"realtimeRedditMonitors">) => {
    if (!convexUser) return;

    try {
      await manualPoll({
        monitorId,
        userId: convexUser._id,
      });
      toast.success("Manual poll triggered");
    } catch (error) {
      console.error("Failed to trigger manual poll:", error);
      toast.error("Failed to trigger poll");
    }
  };

  // Transform realtime Reddit posts to match the Thread interface for RedditThreadsGrid
  const threads: Thread[] = useMemo(() => {
    if (!realtimePosts) return [];

    return realtimePosts.map((post: any) => ({
      id: post._id,
      title: post.title,
      content: post.selftext,
      subreddit: post.subredditPrefixed,
      author: `u/${post.author}`,
      timeAgo: formatTimeAgo(post.redditCreatedUtc),
      upvotes: post.score,
      comments: post.numComments,
      ranking: undefined, // No SERP ranking for realtime posts
      keyword: post.matchedKeywords.join(", "),
      url: post.url,
      aiReply: post.aiReply,
      isReplied: post.isReplied,
      isArchivedByUser: post.isArchivedByUser,
      estimatedTraffic: undefined, // No traffic estimates for realtime posts
    }));
  }, [realtimePosts]);

  // Create business context for AI reply generation
  const businessContext = useMemo(
    () => ({
      projectName: project.name,
      businessDescription: project.description || "",
      keywords: project.keywords.map((k) => ({
        keyword: k.keyword,
        searchVolume: k.searchVolume,
      })),
    }),
    [project]
  );

  // Show loading state while fetching data
  if (monitors === undefined || realtimePosts === undefined) {
    return (
      <TabsContent value="realtime-reddit" className="mt-3 space-y-6">
        <ProjectOverviewCard project={project} />
        <div className="border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading realtime monitors...
            </p>
          </div>
        </div>
      </TabsContent>
    );
  }

  return (
    <TabsContent value="realtime-reddit" className="mt-5 space-y-6">
      {/* Monitors Management Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold">Active Monitors</h2>
            <p className="text-sm text-muted-foreground">
              Real-time Reddit monitoring for project keywords
            </p>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Monitor
          </Button>
        </div>
        <div>
          {monitors.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Active Monitors</h3>
              <p className="text-muted-foreground mb-4">
                Create your first monitor to start tracking Reddit conversations
                in real-time
              </p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Monitor
              </Button>
            </div>
          ) : (
            <div className="grid gap-4">
              {monitors.map((monitor: any) => (
                <div
                  key={monitor._id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-medium">{monitor.name}</h4>
                      <Badge
                        variant={
                          monitor.status === "active"
                            ? "default"
                            : monitor.status === "paused"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {monitor.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>
                        Keywords: {monitor.keywords.join(", ")}
                      </span>
                      <span>
                        Subreddits: {monitor.subreddits.join(", ")}
                      </span>
                      <span>
                        Posts Found: {monitor.totalPostsFound || 0}
                      </span>
                      <span>
                        Credits Used: {monitor.totalCreditsCharged || 0}
                      </span>
                    </div>
                    {monitor.lastRunAt && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Last run:{" "}
                        {new Date(monitor.lastRunAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleToggleMonitor(monitor._id, monitor.status)
                      }
                    >
                      {monitor.status === "active" ? (
                        <>
                          <Pause className="h-4 w-4 mr-1" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-1" />
                          Start
                        </>
                      )}
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditMonitor(monitor)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Monitor
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleManualPoll(monitor._id)}
                          disabled={monitor.status !== "active"}
                        >
                          <Activity className="h-4 w-4 mr-2" />
                          Poll Now
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDeleteMonitor(monitor._id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Monitor
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Posts Display Section - Reuse existing RedditThreadsGrid */}
      {threads.length === 0 ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          <div className="flex flex-col items-center justify-center h-full space-y-4 p-8">
            <CheckCircle className="h-16 w-16 text-muted-foreground/50" />
            <div className="text-center space-y-2">
              <p className="text-lg font-medium">No Posts Found Yet</p>
              <p className="text-sm text-muted-foreground max-w-md">
                {monitors.length === 0
                  ? "Create a monitor to start tracking Reddit conversations in real-time."
                  : "Your monitors are running. New Reddit posts matching your keywords will appear here automatically."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden h-[700px] max-h-[700px]">
          <RedditThreadsGrid
            threads={threads}
            businessContext={businessContext}
            testMode={project.testMode}
            project={project}
          />
        </div>
      )}

      {/* Create/Edit Monitor Modal */}
      <CreateMonitorModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingMonitor(null);
        }}
        onSubmit={handleCreateMonitor}
        isCreating={isCreatingMonitor}
        projectKeywords={project.keywords.map((k) => k.keyword)}
        editingMonitor={editingMonitor}
        isEditing={!!editingMonitor}
      />
    </TabsContent>
  );
}