"use client";

import React, { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { api } from "../../../../../convex/_generated/api";
import RedditThreadsGrid from "./RedditThreadsGrid";
import CreateMonitorModal from "./CreateMonitorModal";
import HistoricalRedditMonitorTab from "./HistoricalRedditMonitorTab";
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
  Radio,
  History,
  Zap,
  TrendingUp,
  Users,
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
  sampleComments?: { author: string; body: string; score: number }[];
  commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
  orderId?: string;
  commentService?: "buyupvotes" | "crowdreply";
}

interface RealtimeRedditMonitorTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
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

// Helper function to format time until future timestamp
const formatTimeUntil = (timestamp: number, currentTime: number): string => {
  const diff = timestamp - currentTime;

  if (diff <= 0) {
    return 'Due now';
  }

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days} day${days > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    return `${hours} hour${hours > 1 ? 's' : ''}`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes > 1 ? 's' : ''}`;
  } else {
    return `${seconds} second${seconds > 1 ? 's' : ''}`;
  }
};

export default function RealtimeRedditMonitorTab({
  project,
}: RealtimeRedditMonitorTabProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingMonitor, setIsCreatingMonitor] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState<any>(null);
  const [isEditingMonitor, setIsEditingMonitor] = useState(false);
  // Use server time for countdowns to avoid client clock drift
  const [tick, setTick] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState<Record<string, boolean>>({});
  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const monitors = useProjectRealtimeMonitors(projectId, convexUser?._id);
  // Fetch more than the default 50 so the list better reflects totals
  const realtimePosts = useProjectRealtimePosts(projectId, convexUser?._id, 200);
  const createMonitor = useCreateRealtimeMonitor();
  const updateMonitor = useUpdateRealtimeMonitor();
  const updateMonitorStatus = useUpdateMonitorStatus();
  const deleteMonitor = useDeleteRealtimeMonitor();
  const manualPoll = useManualPollMonitor();

  // Refresh server time every 5 seconds
  React.useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Server time from Convex (falls back to client time if unavailable)
  const serverNow = useQuery(api.serverTime.now as any, { tick }) as number | undefined;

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
        const newMonitorId = await createMonitor({
          userId: convexUser._id,
          projectId,
          ...monitorData,
        });
        toast.success("Monitor created â€” running first refresh...");
        // Trigger first-time poll immediately so user sees results
        try {
          await manualPoll({ monitorId: newMonitorId, userId: convexUser._id });
          toast.success("First refresh completed");
        } catch (e) {
          console.error("First-time poll failed", e);
          toast.error("Couldn't run first refresh; will run automatically soon");
        }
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

    setIsRefreshing(prev => ({...prev, [monitorId]: true}));

    try {
      await manualPoll({
        monitorId,
        userId: convexUser._id,
      });
      toast.success("Manual refresh completed");
    } catch (error) {
      console.error("Failed to trigger manual poll:", error);
      toast.error("Failed to trigger refresh");
    } finally {
      setIsRefreshing(prev => ({...prev, [monitorId]: false}));
    }
  };

  // Transform realtime Reddit posts to match the Thread interface for RedditThreadsGrid
  // Include currentTime dependency to make time displays live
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
      redditCreatedUtc: post.redditCreatedUtc, // Pass actual Reddit timestamp for accurate sorting
      sampleComments: post.sampleComments,
      commentStatus: post.commentStatus,
      orderId: post.orderId,
      commentService: post.commentService,
      crowdReplyTaskData: post.crowdReplyTaskData,
      // Reddit monitoring fields
      submittedCommentText: post.submittedCommentText,
      redditCommentId: post.redditCommentId,
      currentRank: post.currentRank,
      currentScore: post.currentScore,
      topCommentScore: post.topCommentScore,
      removalHistory: post.removalHistory,
    }));
  }, [realtimePosts, serverNow]); // Use server time to drive live updates

  // Create business context for AI reply generation
  const businessContext = useMemo(
    () => ({
      projectName: project.name,
      businessDescription: project.description || "",
      customWritingInstructions: project.customWritingInstructions || "",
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
    <TabsContent value="realtime-reddit" className="mt-5">
      <Tabs defaultValue="realtime" className="space-y-6">
        {/* Subtabs Header */}
        <div className="flex flex-col gap-4 border border-border bg-card p-6 py-2 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-card-foreground">Reddit Monitor</span>
          </div>
          <TabsList className="grid h-9 w-full grid-cols-2 bg-muted md:w-auto">
            <TabsTrigger value="realtime" className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5" />
              Realtime
            </TabsTrigger>
            <TabsTrigger value="historical" className="flex items-center gap-2">
              <History className="h-3.5 w-3.5" />
              Historical
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Realtime Monitor Subtab */}
        <TabsContent value="realtime" className="mt-0 space-y-6">
          {/* Suggested Monitors */}
          {monitors.length === 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground">Suggested Monitors</h3>
              <div className="grid gap-3 md:grid-cols-3">
                {/* Monitor All Mentions */}
                <Card className="cursor-pointer hover:border-primary/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-primary" />
                      <CardTitle className="text-sm">Monitor All Mentions</CardTitle>
                    </div>
                    <CardDescription className="text-xs">
                      Track all mentions of your brand across Reddit
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="space-y-1">
                      <div className="p-2 border rounded-md bg-muted/30 opacity-60 backdrop-blur-sm">
                        <p className="text-xs font-medium truncate">Real-time tracking of brand mentions</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          r/entrepreneur • Live monitoring
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => setIsCreateModalOpen(true)}
                    >
                      Quick Setup
                    </Button>
                  </CardContent>
                </Card>

                {/* Monitor Competitors */}
                <Card className="cursor-pointer hover:border-primary/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <CardTitle className="text-sm">Monitor Competitors</CardTitle>
                    </div>
                    <CardDescription className="text-xs">
                      Track competitor mentions and discussions
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="space-y-1">
                      <div className="p-2 border rounded-md bg-muted/30 opacity-60 backdrop-blur-sm">
                        <p className="text-xs font-medium truncate">Stay updated on competitor conversations</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          r/business • Live monitoring
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => toast.info("Coming soon! Add competitor names to keywords.")}
                    >
                      Quick Setup
                    </Button>
                  </CardContent>
                </Card>

                {/* Trending Subreddits */}
                <Card className="cursor-pointer hover:border-primary/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <CardTitle className="text-sm">Trending Topics</CardTitle>
                    </div>
                    <CardDescription className="text-xs">
                      Track trending discussions for your keywords
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="space-y-1">
                      <div className="p-2 border rounded-md bg-muted/30 opacity-60 backdrop-blur-sm">
                        <p className="text-xs font-medium truncate">Discover trending discussions</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          r/technology • Live monitoring
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => toast.info("Coming soon! Auto-detect trending subreddits.")}
                    >
                      Quick Setup
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Monitors Management Section */}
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
                  className="p-4 border rounded-lg space-y-2 dark:border-white/15"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            monitor.status === "active"
                              ? "bg-green-500 animate-pulse"
                              : monitor.status === "paused"
                              ? "bg-yellow-500"
                              : "bg-red-500"
                          }`}
                        />
                        <span
                          className={`text-sm text-muted-foreground ${
                            monitor.status === "active" ? "animate-pulse" : ""
                          }`}
                        >
                          {monitor.status === "active"
                            ? `Monitoring ${monitor.subreddits?.length || 0} ` +
                              ((monitor.subreddits?.length || 0) === 1 ? "Subreddit" : "Subreddits")
                            : monitor.status.charAt(0).toUpperCase() + monitor.status.slice(1)}
                        </span>
                      </div>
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
                            onSelect={() => !isRefreshing[monitor._id] && monitor.status === "active" && handleManualPoll(monitor._id)}
                            disabled={monitor.status !== "active" || isRefreshing[monitor._id]}
                          >
                            {isRefreshing[monitor._id] ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Activity className="h-4 w-4 mr-2" />
                            )}
                            {isRefreshing[monitor._id] ? "Refreshing..." : "Refresh Now"}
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

                  {/* Keywords row */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-muted-foreground">Keywords:</span>
                    {monitor.keywords.slice(0, 5).map((keyword: string, index: number) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {keyword}
                      </Badge>
                    ))}
                    {monitor.keywords.length > 5 && (
                      <Badge variant="outline" className="text-xs">
                        +{monitor.keywords.length - 5} more
                      </Badge>
                    )}
                  </div>

                  {/* Subreddits row */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-muted-foreground">Subreddits:</span>
                    {monitor.subreddits.slice(0, 5).map((subreddit: string, index: number) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        r/{subreddit}
                      </Badge>
                    ))}
                    {monitor.subreddits.length > 5 && (
                      <Badge variant="secondary" className="text-xs">
                        +{monitor.subreddits.length - 5} more
                      </Badge>
                    )}
                  </div>

                  {/* Stats row */}
                  <div className="mt-4 pt-3 border-t border-border dark:border-white/15 flex items-center gap-4 text-xs text-muted-foreground">
                    <span><span className="font-medium">Posts Found:</span> {monitor.totalPostsFound || 0}</span>
                    <span><span className="font-medium">Credits Used:</span> {monitor.totalCreditsCharged || 0}</span>
                  </div>

                  {/* Last run and error info */}
                  <div className="mt-1 space-y-0">
                    {monitor.lastRunAt && (
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        <p>
                          Last scanned: {formatTimeAgo(monitor.lastRunAt)}
                        </p>
                        {monitor.nextRunAt && monitor.status === "active" && (
                          <p>
                            {(() => {
                              const now = serverNow ?? Date.now();
                              return now >= (monitor.nextRunAt as number)
                                ? "Queued"
                                : `Running again in ${formatTimeUntil(monitor.nextRunAt as number, now)}`;
                            })()}
                          </p>
                        )}
                      </div>
                    )}
                    {monitor.errorMessage && (
                      <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/20 px-2 py-1 rounded">
                        Error: {monitor.errorMessage}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

      {/* Posts Display Section - Reuse existing RedditThreadsGrid */}
      {threads.length === 0 ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px] relative">
          {/* Demo Threads with fade/blur effect */}
          <div className="absolute inset-0 pointer-events-none opacity-40 blur-sm">
            <div className="p-4 space-y-3 overflow-y-auto h-full">
              {/* Demo Thread 1 */}
              <div className="p-4 border rounded-lg hover:shadow-md transition-shadow bg-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>r/programming</span>
                      <span>•</span>
                      <span>u/AI_Enthusiast</span>
                      <span>•</span>
                      <span>2h ago</span>
                    </div>
                    <h3 className="font-medium text-sm line-clamp-2">
                      Looking for the best AI coding assistant tools in 2024
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      Hey everyone! I've been trying out different AI coding assistants and wanted to share my experience...
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>423 upvotes</span>
                      <span>187 comments</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Demo Thread 2 */}
              <div className="p-4 border rounded-lg hover:shadow-md transition-shadow bg-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>r/productivity</span>
                      <span>•</span>
                      <span>u/Auto_Master</span>
                      <span>•</span>
                      <span>5h ago</span>
                    </div>
                    <h3 className="font-medium text-sm line-clamp-2">
                      What automation tools do you use for your workflow?
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      I'm trying to streamline my daily tasks and looking for recommendations...
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>312 upvotes</span>
                      <span>94 comments</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Demo Thread 3 */}
              <div className="p-4 border rounded-lg hover:shadow-md transition-shadow bg-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>r/technology</span>
                      <span>•</span>
                      <span>u/TechPro</span>
                      <span>•</span>
                      <span>1d ago</span>
                    </div>
                    <h3 className="font-medium text-sm line-clamp-2">
                      Need help choosing the right AI development tools
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      Starting a new project and overwhelmed by all the options...
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>256 upvotes</span>
                      <span>67 comments</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Empty State Message */}
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 p-8 z-10">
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
          {/** Sum of posts found across monitors for context */}
          {/** We pass this so the grid can show "showing X of Y" */}
          <RedditThreadsGrid
            threads={threads}
            businessContext={businessContext}
            testMode={project.testMode}
            showTrafficSort={false}
            dataType="realtime"
            project={project}
            totalCount={(monitors || []).reduce((acc: number, m: any) => acc + (m.totalPostsFound || 0), 0)}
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

        {/* Historical Monitor Subtab */}
        <HistoricalRedditMonitorTab project={project} />
      </Tabs>
    </TabsContent>
  );
}
