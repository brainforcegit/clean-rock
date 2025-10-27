"use client";

import React, { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { format, formatDistanceToNowStrict, set } from "date-fns";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useDiyThreads,
  useAddDiyThread,
} from "../../logic/useDiyThreads";
import {
  useCrowdReplyPostTasks,
  useSubmitCrowdReplyPost,
  useManualCrowdReplyPostStatus,
} from "../../logic/useCrowdReplyPosts";
import { useUpvoteOrdersForPostTasks } from "../useUpvoteOrders";
import { Doc, Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadsGrid from "./RedditThreadsGrid";
import {
  Wrench,
  Plus,
  Loader2,
  Link,
  MessageSquare,
  AlertCircle,
  Megaphone,
  CalendarClock,
  CalendarIcon,
  Clock3,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

const normalizeSubredditInput = (value: string): string => {
  let input = value.trim();

  if (!input) {
    return "";
  }

  input = input
    .replace(/^https?:\/\/(www\.)?reddit\.com\//i, "")
    .replace(/^\/+/, "");

  if (input.toLowerCase().startsWith("r/")) {
    input = input.slice(2);
  }

  const [subreddit] = input.split(/[/?#]/);
  return subreddit || "";
};

const buildSubredditUrl = (subreddit: string) =>
  subreddit ? `https://www.reddit.com/r/${subreddit}/` : "";

const BASE_POST_CREDITS = 2000;

const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const hours = Math.floor(index / 4);
  const minutes = (index % 4) * 15;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
});

const getInitialTimeKey = () => {
  const now = new Date();
  const minutes = now.getMinutes();
  const remainder = minutes % 15;

  if (remainder !== 0) {
    now.setMinutes(minutes + (15 - remainder));
  }

  now.setSeconds(0, 0);
  return format(now, "HH:mm");
};

const combineDateAndTime = (date: Date, time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return set(date, {
    hours: Number.isFinite(hours) ? hours : 0,
    minutes: Number.isFinite(minutes) ? minutes : 0,
    seconds: 0,
    milliseconds: 0,
  });
};

interface Thread {
  id: string;
  redditId?: string;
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
  isArchivedByUser?: boolean;
  estimatedTraffic?: number;
  redditCreatedUtc?: number;
  sampleComments?: { author: string; body: string; score: number }[];
  commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
  orderId?: string;
  commentService?: "buyupvotes" | "crowdreply";
  crowdReplyTaskData?: unknown;
  submittedCommentText?: string;
  redditCommentId?: string;
  currentRank?: number;
  currentScore?: number;
  topCommentScore?: number;
  removalHistory?: Array<{
    removedAt: number;
    commentText: string;
    orderId?: string;
    commentService?: string;
  }>;
  crowdReplyPostTaskId?: string;
}

interface CrowdReplyPostTask {
  _id: string;
  subredditName?: string;
  subredditUrl: string;
  postTitle: string;
  content: string;
  flair?: string;
  scheduleAt?: string;
  orderId?: string;
  status?: "pending" | "published" | "removed" | "failed" | "cancelled" | "views_pending";
  creditsCharged?: number;
  createdAt: number;
  updatedAt?: number;
  publishedUrl?: string;
  publishedAt?: number;
  lastStatusCheck?: number;
  statusRaw?: string;
  upvoteOrderId?: string;
}

interface DIYTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
    status: string;
    totalRedditThreads?: number;
    totalComments?: number;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    testMode?: boolean;
  };
}

const STATUS_LABELS: Record<NonNullable<CrowdReplyPostTask["status"]>, string> = {
  pending: "In Progress",
  published: "Published",
  removed: "Removed",
  failed: "Failed",
  cancelled: "Cancelled",
  views_pending: "Awaiting Screenshot",
};

const RAW_STATUS_LABELS: Record<string, string> = {
  assigned: "Assigned",
  "assignment-pending": "Assignment Pending",
  submitted: "Submitted",
  published: "Published",
  "user-deleted": "Removed by User",
  "automoderation-removed": "Removed by AutoModerator",
  "mod-removed": "Removed by Moderators",
  "main-comment-removed-deleted": "Parent Comment Removed",
  "thread-archived-locked": "Thread Locked/Archived",
  cancelled: "Cancelled",
  "awaiting-approval": "Awaiting Approval",
  "views-screenshot-pending": "Awaiting Screenshot",
};

const formatNormalizedStatusLabel = (status: CrowdReplyPostTask["status"]): string => {
  if (!status) {
    return "In Progress";
  }

  return STATUS_LABELS[status] ?? "In Progress";
};

const formatTaskStatusLabel = (task: CrowdReplyPostTask): string => {
  if (task.publishedUrl) {
    return STATUS_LABELS.published;
  }

  return formatNormalizedStatusLabel(task.status);
};

const formatRawStatusLabel = (rawStatus?: string): string | undefined => {
  if (!rawStatus) {
    return undefined;
  }

  const normalized = rawStatus.toLowerCase();
  return RAW_STATUS_LABELS[normalized] ?? rawStatus;
};

export default function DIYTab({ project }: DIYTabProps) {
  const [isAddingThread, setIsAddingThread] = useState(false);
  const [newThreadUrl, setNewThreadUrl] = useState("");
  const [isSubmittingThread, setIsSubmittingThread] = useState(false);

  const [currentTimeKey] = useState(getInitialTimeKey);
  const [postSubreddit, setPostSubreddit] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postFlair, setPostFlair] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState<Date | undefined>(undefined);
  const [scheduleTime, setScheduleTime] = useState(currentTimeKey);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [checkingTaskId, setCheckingTaskId] = useState<string | null>(null);
  const [showPostForm, setShowPostForm] = useState(false);

  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const diyThreads = useDiyThreads(projectId, convexUser?._id);
  const addDiyThread = useAddDiyThread();
  const crowdReplyPostTasks = useCrowdReplyPostTasks(projectId, convexUser?._id);
  const submitCrowdReplyPost = useSubmitCrowdReplyPost();
  const manualCrowdReplyPostStatus = useManualCrowdReplyPostStatus();

  // Fetch upvote orders for all post tasks
  const postTaskIds = useMemo(
    () => (crowdReplyPostTasks || []).map(task => task._id as Id<"crowdReplyPostTasks">),
    [crowdReplyPostTasks]
  );
  const allUpvoteOrders = useUpvoteOrdersForPostTasks(postTaskIds, convexUser?._id);

  // Create a map of postTaskId -> upvote orders
  const upvoteOrdersByTaskId = useMemo(() => {
    const map = new Map<string, typeof allUpvoteOrders>();
    if (!allUpvoteOrders) return map;

    for (const order of allUpvoteOrders) {
      if (order.crowdReplyPostTaskId) {
        const existing = map.get(order.crowdReplyPostTaskId) || [];
        map.set(order.crowdReplyPostTaskId, [...existing, order]);
      }
    }
    return map;
  }, [allUpvoteOrders]);

  const isThreadsLoading = diyThreads === undefined;

  const normalizedSubreddit = useMemo(() => normalizeSubredditInput(postSubreddit), [postSubreddit]);
  const previewSubredditUrl = useMemo(() => buildSubredditUrl(normalizedSubreddit), [normalizedSubreddit]);
  const totalCreditsPreview = useMemo(() => {
    return BASE_POST_CREDITS;
  }, []);

  const manualThreads: Thread[] = useMemo(() => {
    if (!diyThreads) return [];

    return (diyThreads as Array<Doc<"diyRedditThreads">>)
      .filter((thread) => !thread.crowdReplyPostTaskId)
      .map((thread) => ({
        id: thread._id,
        redditId: thread.redditId,
        title: thread.title || "Loading thread details...",
        content: thread.selftext,
        subreddit: thread.subredditPrefixed || "r/loading",
        author: thread.author ? `u/${thread.author}` : "u/loading",
        timeAgo: thread.redditCreatedUtc
          ? `${Math.floor((Date.now() - thread.redditCreatedUtc) / (1000 * 60 * 60 * 24))}d ago`
          : "Unknown",
        upvotes: thread.score || 0,
        comments: thread.numComments || 0,
        url: thread.url,
        aiReply: thread.aiReply,
        isReplied: thread.isReplied,
        isArchivedByUser: thread.isArchivedByUser,
        redditCreatedUtc: thread.redditCreatedUtc,
        sampleComments: thread.sampleComments || [],
        commentStatus: thread.commentStatus,
        orderId: thread.orderId,
        commentService: thread.commentService,
        crowdReplyTaskData: thread.crowdReplyTaskData,
        submittedCommentText: thread.submittedCommentText,
        redditCommentId: thread.redditCommentId,
        currentRank: thread.currentRank,
        currentScore: thread.currentScore,
        topCommentScore: thread.topCommentScore,
        removalHistory: thread.removalHistory,
      }));
  }, [diyThreads]);

  const publishedPostThreads: Thread[] = useMemo(() => {
    if (!diyThreads) return [];

    const postTaskById = new Map<string, any>();
    if (crowdReplyPostTasks) {
      for (const task of crowdReplyPostTasks) {
        postTaskById.set(task._id, task);
      }
    }

    return (diyThreads as Array<Doc<"diyRedditThreads">>)
      .filter((thread) => thread.crowdReplyPostTaskId && thread.url)
      .map((thread) => {
        const relatedTask = thread.crowdReplyPostTaskId
          ? postTaskById.get(thread.crowdReplyPostTaskId)
          : undefined;

        const publishedAt = relatedTask?.publishedAt ?? thread.redditCreatedUtc;
        const timeAgo = publishedAt
          ? formatDistanceToNowStrict(new Date(publishedAt), { addSuffix: true })
          : "Unknown";
        const subredditPrefixed = thread.subredditPrefixed
          ? thread.subredditPrefixed
          : relatedTask?.subredditName
          ? `r/${relatedTask.subredditName}`
          : "r/unknown";

        return {
          id: thread._id,
          redditId: thread.redditId || relatedTask?.redditId,
          title: thread.title || relatedTask?.postTitle || "Untitled Reddit Post",
          content: thread.selftext || relatedTask?.content,
          subreddit: subredditPrefixed,
          author: thread.author
            ? `u/${thread.author}`
            : relatedTask?.redditAuthor
            ? `u/${relatedTask.redditAuthor}`
            : "u/crowdreply",
          timeAgo,
          upvotes: thread.score ?? relatedTask?.currentScore ?? 0,
          comments: thread.numComments ?? relatedTask?.currentCommentCount ?? 0,
          url: thread.url,
          aiReply: thread.aiReply,
          isReplied: thread.isReplied,
          isArchivedByUser: thread.isArchivedByUser,
          redditCreatedUtc: thread.redditCreatedUtc ?? relatedTask?.publishedAt,
          sampleComments: thread.sampleComments || [],
          commentStatus: thread.commentStatus,
          orderId: relatedTask?.orderId,
          commentService: thread.commentService,
          crowdReplyTaskData: thread.crowdReplyTaskData,
          submittedCommentText: thread.submittedCommentText,
          redditCommentId: thread.redditCommentId,
          currentRank: thread.currentRank,
          currentScore: thread.currentScore ?? relatedTask?.currentScore ?? 0,
          topCommentScore: thread.topCommentScore,
          removalHistory: thread.removalHistory,
          crowdReplyPostTaskId: thread.crowdReplyPostTaskId ?? undefined,
        } as Thread;
      })
      .sort((a, b) => (b.redditCreatedUtc || 0) - (a.redditCreatedUtc || 0));
  }, [diyThreads, crowdReplyPostTasks]);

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
    [project],
  );

  const handleAddThread = async () => {
    if (!convexUser || !newThreadUrl.trim()) return;

    const redditUrlPattern = /^https?:\/\/(www\.)?reddit\.com\/r\/[^\/]+\/comments\/[a-z0-9]+\/.+/i;

    if (!redditUrlPattern.test(newThreadUrl.trim())) {
      toast.error(
        "Invalid Reddit URL format. Expected: https://www.reddit.com/r/subreddit/comments/abc123/thread-title/",
      );
      return;
    }

    setIsSubmittingThread(true);
    try {
      await addDiyThread({
        userId: convexUser._id,
        projectId,
        url: newThreadUrl.trim(),
      });

      toast.success("Reddit thread added successfully!");
      setNewThreadUrl("");
      setIsAddingThread(false);
    } catch (error) {
      console.error("Failed to add DIY thread:", error);

      // Extract clean error message from Convex error wrapper
      let errorMessage = "Failed to add thread";
      if (error instanceof Error) {
        const msg = error.message;

        // Try to extract from "[CONVEX M(...)] [Request ID: ...] Server Error <message>" format
        const convexMatch = msg.match(/\[CONVEX[^\]]*\]\s*\[Request ID:[^\]]*\]\s*(?:Server Error\s*)?(?:Called by client\s*)?(.*?)(?:\s+at\s+|$)/s);
        if (convexMatch && convexMatch[1].trim()) {
          errorMessage = convexMatch[1].trim();
        }
        // Try to extract from "Uncaught Error: <message>" format
        else {
          const uncaughtMatch = msg.match(/Uncaught Error:\s*(.+?)(?:\s+at\s+handler|$)/s);
          errorMessage = uncaughtMatch ? uncaughtMatch[1].trim() : msg;
        }
      }

      toast.error(errorMessage);
    } finally {
      setIsSubmittingThread(false);
    }
  };

  const handleSubmitPost = async () => {
    if (!convexUser) return;

    const trimmedTitle = postTitle.trim();
    const trimmedContent = postContent.trim();
    const trimmedFlair = postFlair.trim();

    if (!normalizedSubreddit) {
      toast.error("Please enter a subreddit name (example: localseo)");
      return;
    }

    if (!trimmedTitle || !trimmedContent) {
      toast.error("Post title and content are required before submitting.");
      return;
    }

    let scheduleIso: string | undefined;
    if (scheduleEnabled) {
      const dateForSchedule = scheduleDate ?? new Date();
      const combined = combineDateAndTime(dateForSchedule, scheduleTime);
      scheduleIso = format(combined, "yyyy-MM-dd'T'HH:mm:ss");
    }

    setIsSubmittingPost(true);
    try {
      await submitCrowdReplyPost({
        userId: convexUser._id,
        projectId,
        subredditUrl: postSubreddit,
        postTitle: trimmedTitle,
        content: trimmedContent,
        flair: trimmedFlair ? trimmedFlair : undefined,
        scheduleAt: scheduleIso,
      });

      toast.success("Reddit post submitted successfully");
      setShowPostForm(false);
      setPostSubreddit("");
      setPostTitle("");
      setPostContent("");
      setPostFlair("");
      setScheduleEnabled(false);
      setScheduleDate(undefined);
      const resetTime = getInitialTimeKey();
      setScheduleTime(resetTime);
    } catch (error) {
      console.error("Failed to submit premium post:", error);

      // Extract clean error message from Convex error wrapper
      let errorMessage = "Failed to submit post";
      if (error instanceof Error) {
        const msg = error.message;

        // Try to extract from "[CONVEX M(...)] [Request ID: ...] Server Error <message>" format
        const convexMatch = msg.match(/\[CONVEX[^\]]*\]\s*\[Request ID:[^\]]*\]\s*(?:Server Error\s*)?(?:Called by client\s*)?(.*?)(?:\s+at\s+|$)/s);
        if (convexMatch && convexMatch[1].trim()) {
          errorMessage = convexMatch[1].trim();
        }
        // Try to extract from "Uncaught Error: <message>" format
        else {
          const uncaughtMatch = msg.match(/Uncaught Error:\s*(.+?)(?:\s+at\s+handler|$)/s);
          errorMessage = uncaughtMatch ? uncaughtMatch[1].trim() : msg;
        }
      }

      toast.error(errorMessage);
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const handleManualPostStatusCheck = async (task: CrowdReplyPostTask) => {
    if (!convexUser) return;

    setCheckingTaskId(task._id);
    try {
      const result = await manualCrowdReplyPostStatus({
        taskId: task._id as Id<"crowdReplyPostTasks">,
        userId: convexUser._id,
      });

      toast.success(
        `Status updated to ${formatNormalizedStatusLabel(result.status as CrowdReplyPostTask["status"])}`,
      );
    } catch (error) {
      console.error("Failed to refresh post status:", error);

      // Extract clean error message from Convex error wrapper
      let errorMessage = "Failed to refresh status";
      if (error instanceof Error) {
        const msg = error.message;

        // Try to extract from "[CONVEX M(...)] [Request ID: ...] Server Error <message>" format
        const convexMatch = msg.match(/\[CONVEX[^\]]*\]\s*\[Request ID:[^\]]*\]\s*(?:Server Error\s*)?(?:Called by client\s*)?(.*?)(?:\s+at\s+|$)/s);
        if (convexMatch && convexMatch[1].trim()) {
          errorMessage = convexMatch[1].trim();
        }
        // Try to extract from "Uncaught Error: <message>" format
        else {
          const uncaughtMatch = msg.match(/Uncaught Error:\s*(.+?)(?:\s+at\s+handler|$)/s);
          errorMessage = uncaughtMatch ? uncaughtMatch[1].trim() : msg;
        }
      }

      toast.error(errorMessage);
    } finally {
      setCheckingTaskId(null);
    }
  };

  const pendingPostTasks = useMemo(() => {
    if (!crowdReplyPostTasks) {
      return [] as CrowdReplyPostTask[];
    }
    return crowdReplyPostTasks.filter((task: CrowdReplyPostTask) => !task.publishedUrl);
  }, [crowdReplyPostTasks]);

  const renderPostTasks = () => {
    if (crowdReplyPostTasks === undefined) {
      return (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (pendingPostTasks.length === 0) {
      return null;
    }

    return (
      <div className="space-y-4">
        {pendingPostTasks.map((task: CrowdReplyPostTask) => {
          const displayStatus = formatTaskStatusLabel(task);
          const friendlyRawStatus = formatRawStatusLabel(task.statusRaw);
          const createdAt = new Date(task.createdAt);
          const scheduledAt = task.scheduleAt ? new Date(task.scheduleAt) : undefined;
          const publishedAt = task.publishedAt ? new Date(task.publishedAt) : undefined;
          const lastCheckedAt = task.lastStatusCheck ? new Date(task.lastStatusCheck) : undefined;
          const resolvedSubreddit = task.subredditName ?? normalizeSubredditInput(task.subredditUrl);
          const isChecking = checkingTaskId === task._id;

          // Get upvote orders for this task from the lookup map
          const taskUpvoteOrders = upvoteOrdersByTaskId.get(task._id) || [];

          return (
            <div
              key={task._id}
              className="rounded-lg border border-border bg-card p-3"
            >
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1.5 md:max-w-[60%]">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-card-foreground">{task.postTitle}</p>
                    {resolvedSubreddit ? (
                      <Badge variant="outline" className="text-[0.65rem]">
                        r/{resolvedSubreddit}
                      </Badge>
                    ) : null}
                    {task.flair && (
                      <Badge variant="secondary" className="text-[0.65rem]">
                        Flair: {task.flair}
                      </Badge>
                    )}
                    {scheduledAt && (
                      <Badge variant="outline" className="flex items-center gap-1 text-[0.65rem]">
                        <CalendarClock className="h-3 w-3" />
                        {format(scheduledAt, "MMM d · HH:mm")}
                      </Badge>
                    )}
                  </div>
                  <a
                    href={task.subredditUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                  >
                    {task.subredditUrl}
                  </a>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>Submitted {createdAt.toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex flex-col items-stretch gap-1.5 md:items-end md:text-right">
                  <Badge variant="secondary" className="capitalize">
                    {displayStatus}
                  </Badge>
                  {task.statusRaw && (
                    <span className="text-[0.65rem] text-muted-foreground">
                      Raw status: {friendlyRawStatus ? `${friendlyRawStatus} (${task.statusRaw})` : task.statusRaw}
                    </span>
                  )}
                  <div className="flex flex-col gap-1 text-xs text-muted-foreground md:items-end">
                    {lastCheckedAt && (
                      <span className="flex items-center gap-1 md:justify-end">
                        <Clock3 className="h-3 w-3" />
                        Last checked {formatDistanceToNowStrict(lastCheckedAt, { addSuffix: true })}
                      </span>
                    )}
                    {task.creditsCharged && (
                      <span>Credits: {task.creditsCharged.toLocaleString()}</span>
                    )}
                    {taskUpvoteOrders.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {taskUpvoteOrders.map((order) => (
                          <Badge key={order._id} variant="outline" className="flex items-center gap-1 text-[0.65rem]">
                            <Sparkles className="h-3 w-3" />
                            {order.quantity} upvotes · {order.status}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  {task.orderId && (
                    <span className="text-xs text-muted-foreground">Task ID: {task.orderId}</span>
                  )}
                  {publishedAt && (
                    <span className="text-xs text-muted-foreground">
                      Published {publishedAt.toLocaleString()}
                    </span>
                  )}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleManualPostStatusCheck(task)}
                      disabled={isChecking}
                      className="min-w-[100px]"
                    >
                      {isChecking ? (
                        <>
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                          Checking…
                        </>
                      ) : (
                        <>
                          <AlertCircle className="mr-2 h-3 w-3" />
                          Refresh
                        </>
                      )}
                    </Button>
                    {task.publishedUrl && (
                      <Button variant="outline" size="sm" asChild className="min-w-[90px]">
                        <a href={task.publishedUrl} target="_blank" rel="noreferrer">
                          <Link className="mr-2 h-3 w-3" />
                          View
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <TabsContent value="diy" className="mt-5">
      <Tabs defaultValue="comments" className="space-y-6">
        <div className="flex flex-col gap-4 border border-border bg-card p-6 py-2 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-card-foreground">DIY Engagement Workbench</span>
          </div>
          <TabsList className="grid h-9 w-full grid-cols-2 bg-muted md:w-auto">
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="posts">Posts</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="comments" className="space-y-6">
          <div className="border border-border bg-card">
            <div className="flex flex-col gap-4 border-b border-border bg-black/10 px-6 py-4 dark:bg-white/10 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-card-foreground">Manual Reddit Threads</span>
              </div>
              <Button
                onClick={() => setIsAddingThread(true)}
                size="sm"
                className="h-8"
                disabled={isAddingThread}
              >
                <Plus className="mr-2 h-3 w-3" />
                Add Reddit Thread
              </Button>
            </div>

            {isAddingThread && (
              <div className="space-y-4 border-b border-border bg-muted/20 px-6 py-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">
                    Reddit Thread URL
                  </label>
                  <Input
                    value={newThreadUrl}
                    onChange={(e) => setNewThreadUrl(e.target.value)}
                    placeholder="https://www.reddit.com/r/subreddit/comments/abc123/thread-title/"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Paste the full URL of a Reddit thread you want to track
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleAddThread}
                    disabled={isSubmittingThread || !newThreadUrl.trim()}
                    size="sm"
                  >
                    {isSubmittingThread ? (
                      <>
                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-3 w-3" />
                        Add Thread
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => {
                      setIsAddingThread(false);
                      setNewThreadUrl("");
                    }}
                    variant="outline"
                    size="sm"
                    disabled={isSubmittingThread}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <div className="bg-muted/40 px-6 py-3 text-center text-xs text-muted-foreground">
              Manually add specific Reddit threads to track and generate AI replies. Each thread will be hydrated with current
              Reddit data.
            </div>
          </div>

          {isThreadsLoading ? (
            <div className="flex h-[500px] items-center justify-center rounded-none border border-border bg-card">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Loading DIY threads...</p>
              </div>
            </div>
          ) : manualThreads.length === 0 ? (
            <div className="relative flex h-[500px] flex-col items-center justify-center rounded-none border border-border bg-card overflow-hidden">
              {/* Blurred demo threads in background */}
              <div className="absolute inset-0 blur-[1px] pointer-events-none">
                <RedditThreadsGrid
                  threads={[
                    {
                      id: "demo-1",
                      title: "Best tools for automating Reddit engagement in 2025?",
                      content: "Looking for recommendations on tools that can help manage multiple Reddit accounts and track conversations...",
                      subreddit: "r/marketing",
                      author: "u/marketingpro",
                      timeAgo: "2h ago",
                      upvotes: 47,
                      comments: 23,
                      url: "#",
                      redditCreatedUtc: Date.now() - 2 * 60 * 60 * 1000,
                      sampleComments: [],
                    },
                    {
                      id: "demo-2",
                      title: "How do you find high-converting discussions on Reddit?",
                      content: "Our team has been manually searching but it's time-consuming. What's your strategy?",
                      subreddit: "r/Entrepreneur",
                      author: "u/startupfounder",
                      timeAgo: "5h ago",
                      upvotes: 92,
                      comments: 41,
                      url: "#",
                      redditCreatedUtc: Date.now() - 5 * 60 * 60 * 1000,
                      sampleComments: [],
                    },
                    {
                      id: "demo-3",
                      title: "Reddit marketing tips that actually work?",
                      content: "Tried posting in various subs but getting shadowbanned. Any advice?",
                      subreddit: "r/growthmarketing",
                      author: "u/digitalmarketer",
                      timeAgo: "1d ago",
                      upvotes: 156,
                      comments: 67,
                      url: "#",
                      redditCreatedUtc: Date.now() - 24 * 60 * 60 * 1000,
                      sampleComments: [],
                    },
                  ]}
                  businessContext={businessContext}
                  testMode={true}
                  showTrafficSort={false}
                  dataType="diy"
                  project={project}
                />
              </div>

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background pointer-events-none z-10"></div>

              {/* Create prompt */}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 p-8">
                <div className="text-center space-y-4">
                  <Link className="h-16 w-16 mx-auto text-muted-foreground/50" />
                  <h3 className="text-2xl font-semibold">Track High-Value Discussions</h3>
                  <p className="text-muted-foreground max-w-md">
                    Add specific Reddit threads you've found manually and want to engage with
                  </p>
                  <Button
                    onClick={() => setIsAddingThread(true)}
                    size="lg"
                    disabled={isAddingThread}
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Add Your First Thread
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[600px] max-h-[600px] overflow-hidden">
              <RedditThreadsGrid
                threads={manualThreads}
                businessContext={businessContext}
                testMode={project.testMode}
                showTrafficSort={false}
                dataType="diy"
                project={project}
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="posts" className="space-y-6">
          <div className="border border-border bg-card">
            <div className="flex flex-col gap-4 border-b border-border bg-black/10 px-6 py-4 dark:bg-white/10 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-card-foreground">Premium Reddit Post Submission</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Submit full Reddit posts through our premium network. High-karma accounts will publish your content once approved (2000 credits).
                </p>
              </div>
              <Button
                onClick={() => setShowPostForm(true)}
                size="sm"
                className="h-8"
                disabled={showPostForm}
              >
                <Plus className="mr-2 h-3 w-3" />
                New Post Submission
              </Button>
            </div>

            {showPostForm && (
              <div className="space-y-4 px-6 py-4">
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-sm font-medium text-card-foreground">Subreddit</Label>
                    <Input
                      value={postSubreddit}
                      onChange={(event) => setPostSubreddit(event.target.value)}
                      placeholder="localseo"
                      autoComplete="off"
                    />
                    <p className="text-xs text-muted-foreground">
                      We will publish to {" "}
                      {normalizedSubreddit ? (
                        <span className="font-medium text-card-foreground">{previewSubredditUrl}</span>
                      ) : (
                        "https://www.reddit.com/r/your-subreddit/"
                      )}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-card-foreground">Post Title</Label>
                    <Input
                      value={postTitle}
                      onChange={(event) => setPostTitle(event.target.value)}
                      placeholder="What's working for local SEO in 2025?"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-card-foreground">Optional Flair</Label>
                    <Input
                      value={postFlair}
                      onChange={(event) => setPostFlair(event.target.value)}
                      placeholder="Case Study"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-sm font-medium text-card-foreground">Post Content</Label>
                    <Textarea
                      value={postContent}
                      onChange={(event) => setPostContent(event.target.value)}
                      placeholder="Write your post content here. Our premium network will publish it using established, high-karma accounts."
                      rows={6}
                    />
                  </div>
                </div>

                <Separator />

                <div className={`space-y-2 rounded-lg border p-3 transition-colors ${
                  scheduleEnabled
                    ? "border-primary/20 dark:border-primary/30 bg-primary/5 dark:bg-primary/10"
                    : "border-border bg-muted/20"
                }`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium text-card-foreground">Schedule Post</Label>
                      <p className="text-xs text-muted-foreground">
                        Choose when to publish this post. Leave off to publish immediately.
                      </p>
                    </div>
                    <Switch
                      checked={scheduleEnabled}
                      onCheckedChange={(checked) => {
                        setScheduleEnabled(checked);
                        if (checked) {
                          if (!scheduleDate) {
                            setScheduleDate(new Date());
                          }
                          setScheduleTime(getInitialTimeKey());
                        } else {
                          setScheduleDate(undefined);
                        }
                      }}
                    />
                  </div>
                  {scheduleEnabled && (
                    <div className="flex flex-col gap-2 md:flex-row md:items-center">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start md:w-auto">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {scheduleDate ? format(scheduleDate, "MMM d, yyyy") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={scheduleDate}
                            onSelect={(date) => date && setScheduleDate(date)}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <Select value={scheduleTime} onValueChange={setScheduleTime}>
                        <SelectTrigger className="w-full md:w-[180px]">
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_OPTIONS.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option === currentTimeKey ? `${option} (now)` : option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const now = new Date();
                          setScheduleDate(now);
                          setScheduleTime(getInitialTimeKey());
                        }}
                      >
                        Use current time
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <span>
                    Premium posts are reviewed by our team before publishing. Provide thoughtful, non-promotional content to maximize approval odds.
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {totalCreditsPreview.toLocaleString()} credits charged on submission
                  <span className="ml-1 text-[0.65rem] text-muted-foreground">
                    (Premium Reddit post cost)
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => {
                    setShowPostForm(false);
                    setPostSubreddit("");
                    setPostTitle("");
                    setPostContent("");
                    setPostFlair("");
                    setScheduleEnabled(false);
                    setScheduleDate(undefined);
                    setScheduleTime(getInitialTimeKey());
                  }}
                  variant="outline"
                  disabled={isSubmittingPost}
                  className="min-w-[120px]"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmitPost}
                  disabled={isSubmittingPost}
                  className="min-w-[200px]"
                >
                  {isSubmittingPost ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Submit Post (2,000 Credits)
                    </>
                  )}
                </Button>
              </div>
            </div>
            )}
          </div>

          {pendingPostTasks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-card-foreground">Pending/Processing Post Submissions</h3>
              {renderPostTasks()}
            </div>
          )}

          {/* Published Posts Grid */}
          {publishedPostThreads.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium text-card-foreground mb-3">Published Posts</h3>
              <div className="h-[600px] max-h-[600px] overflow-hidden">
                <RedditThreadsGrid
                  threads={publishedPostThreads}
                  businessContext={businessContext}
                  testMode={project.testMode}
                  showTrafficSort={false}
                  dataType="diy"
                  project={project}
                />
              </div>
            </div>
          ) : pendingPostTasks.length === 0 && (
            <div className="relative flex h-[500px] flex-col items-center justify-center rounded-none border border-border bg-card overflow-hidden">
              {/* Blurred demo posts in background */}
              <div className="absolute inset-0 blur-[1px] pointer-events-none">
                <RedditThreadsGrid
                  threads={[
                    {
                      id: "demo-post-1",
                      title: "How we grew our SaaS to $50k MRR using Reddit marketing",
                      content: "After 18 months of testing different strategies on Reddit, here's what actually worked for us. Starting with finding the right subreddits...",
                      subreddit: "r/SaaS",
                      author: "u/premiumaccount",
                      timeAgo: "3h ago",
                      upvotes: 234,
                      comments: 87,
                      url: "#",
                      redditCreatedUtc: Date.now() - 3 * 60 * 60 * 1000,
                      sampleComments: [],
                    },
                    {
                      id: "demo-post-2",
                      title: "Free tool for tracking Reddit discussions (built this for my agency)",
                      content: "Hey everyone! After spending years manually tracking Reddit threads for clients, I built a simple tool...",
                      subreddit: "r/digitalnomad",
                      author: "u/highkarma",
                      timeAgo: "1d ago",
                      upvotes: 412,
                      comments: 156,
                      url: "#",
                      redditCreatedUtc: Date.now() - 24 * 60 * 60 * 1000,
                      sampleComments: [],
                    },
                    {
                      id: "demo-post-3",
                      title: "Reddit engagement strategy that tripled our signups",
                      content: "Most companies get Reddit wrong. Here's how we approached it differently and saw 3x growth...",
                      subreddit: "r/growthmarketing",
                      author: "u/establisheduser",
                      timeAgo: "2d ago",
                      upvotes: 589,
                      comments: 203,
                      url: "#",
                      redditCreatedUtc: Date.now() - 2 * 24 * 60 * 60 * 1000,
                      sampleComments: [],
                    },
                  ]}
                  businessContext={businessContext}
                  testMode={true}
                  showTrafficSort={false}
                  dataType="diy"
                  project={project}
                />
              </div>

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background pointer-events-none z-10"></div>

              {/* Create prompt */}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 p-8">
                <div className="text-center space-y-4">
                  <Megaphone className="h-16 w-16 mx-auto text-muted-foreground/50" />
                  <h3 className="text-2xl font-semibold">Publish Premium Reddit Posts</h3>
                  <p className="text-muted-foreground max-w-md">
                    Submit full posts through our high-karma network for maximum visibility and engagement
                  </p>
                  <Button
                    onClick={() => setShowPostForm(true)}
                    size="lg"
                    disabled={showPostForm}
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Create Your First Post
                  </Button>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </TabsContent>
  );
}
