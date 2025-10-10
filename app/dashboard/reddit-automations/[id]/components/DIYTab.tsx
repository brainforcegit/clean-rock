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
  Timer,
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

const BASE_POST_CREDITS = 1500;
const UPVOTE_CREDIT_COST = 10;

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
  initialUpvotesOrder?: {
    quantity: number;
    upvotesPerInterval: number;
    intervalUnit: "minute" | "day" | "6_minutes" | "2_minutes";
    triggerAt?: string;
  };
}

interface DIYTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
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

const formatStatusLabel = (status: CrowdReplyPostTask["status"]): string => {
  if (!status) return "Pending";
  if (status === "views_pending") return "Views Screenshot Pending";
  return status
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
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
  const [upvotesEnabled, setUpvotesEnabled] = useState(false);
  const [upvoteQuantity, setUpvoteQuantity] = useState(10);
  const [upvotesPerInterval, setUpvotesPerInterval] = useState(3);
  const [upvoteIntervalUnit, setUpvoteIntervalUnit] = useState<"minute" | "day" | "6_minutes" | "2_minutes">("2_minutes");
  const [upvoteScheduleEnabled, setUpvoteScheduleEnabled] = useState(false);
  const [upvoteTriggerDate, setUpvoteTriggerDate] = useState<Date | undefined>(undefined);
  const [upvoteTriggerTime, setUpvoteTriggerTime] = useState(currentTimeKey);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [checkingTaskId, setCheckingTaskId] = useState<string | null>(null);

  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const diyThreads = useDiyThreads(projectId, convexUser?._id);
  const addDiyThread = useAddDiyThread();
  const crowdReplyPostTasks = useCrowdReplyPostTasks(projectId, convexUser?._id);
  const submitCrowdReplyPost = useSubmitCrowdReplyPost();
  const manualCrowdReplyPostStatus = useManualCrowdReplyPostStatus();

  const isThreadsLoading = diyThreads === undefined;

  const normalizedSubreddit = useMemo(() => normalizeSubredditInput(postSubreddit), [postSubreddit]);
  const previewSubredditUrl = useMemo(() => buildSubredditUrl(normalizedSubreddit), [normalizedSubreddit]);
  const totalCreditsPreview = useMemo(() => {
    const upvoteCredits = upvotesEnabled ? upvoteQuantity * UPVOTE_CREDIT_COST : 0;
    return BASE_POST_CREDITS + upvoteCredits;
  }, [upvotesEnabled, upvoteQuantity]);

  const threads: Thread[] = useMemo(() => {
    if (!diyThreads) return [];

    return (diyThreads as Array<Doc<"diyRedditThreads">>).map((thread) => ({
      id: thread._id,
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

  const businessContext = useMemo(
    () => ({
      projectName: project.name,
      businessDescription: project.description || "",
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
      toast.error(error instanceof Error ? error.message : "Failed to add thread");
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

    let upvoteTriggerIso: string | undefined;
    if (upvotesEnabled && upvoteScheduleEnabled) {
      const triggerDate = upvoteTriggerDate ?? new Date();
      const combined = combineDateAndTime(triggerDate, upvoteTriggerTime);
      upvoteTriggerIso = format(combined, "yyyy-MM-dd'T'HH:mm:ss");
    }

    if (upvotesEnabled) {
      if (upvoteQuantity <= 0) {
        toast.error("Upvote quantity must be greater than zero.");
        return;
      }

      if (upvotesPerInterval <= 0) {
        toast.error("Upvotes per interval must be greater than zero.");
        return;
      }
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
        initialUpvotesOrder: upvotesEnabled
          ? {
              quantity: upvoteQuantity,
              upvotesPerInterval,
              intervalUnit: upvoteIntervalUnit,
              triggerAt: upvoteScheduleEnabled ? upvoteTriggerIso : undefined,
            }
          : undefined,
      });

      toast.success("Reddit post submitted successfully");
      setPostSubreddit("");
      setPostTitle("");
      setPostContent("");
      setPostFlair("");
      setScheduleEnabled(false);
      setScheduleDate(undefined);
      const resetTime = getInitialTimeKey();
      setScheduleTime(resetTime);
      setUpvotesEnabled(false);
      setUpvoteQuantity(10);
      setUpvotesPerInterval(3);
      setUpvoteIntervalUnit("2_minutes");
      setUpvoteScheduleEnabled(false);
      setUpvoteTriggerDate(undefined);
      setUpvoteTriggerTime(resetTime);
    } catch (error) {
      console.error("Failed to submit premium post:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit post");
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
        `Status updated to ${formatStatusLabel(result.status as CrowdReplyPostTask["status"])}`,
      );
    } catch (error) {
      console.error("Failed to refresh post status:", error);
      toast.error(error instanceof Error ? error.message : "Failed to refresh status");
    } finally {
      setCheckingTaskId(null);
    }
  };

  const renderPostTasks = () => {
    if (crowdReplyPostTasks === undefined) {
      return (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (crowdReplyPostTasks.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center space-y-4 py-10 text-center text-sm text-muted-foreground">
          <MessageSquare className="h-8 w-8 text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="font-medium text-card-foreground">No premium post tasks yet</p>
            <p>Submit a Reddit post above to see it tracked here.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {crowdReplyPostTasks.map((task: CrowdReplyPostTask) => {
          const status = task.status ?? "pending";
          const createdAt = new Date(task.createdAt);
          const scheduledAt = task.scheduleAt ? new Date(task.scheduleAt) : undefined;
          const publishedAt = task.publishedAt ? new Date(task.publishedAt) : undefined;
          const lastCheckedAt = task.lastStatusCheck ? new Date(task.lastStatusCheck) : undefined;
          const resolvedSubreddit = task.subredditName ?? normalizeSubredditInput(task.subredditUrl);
          const isChecking = checkingTaskId === task._id;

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
                    {task.initialUpvotesOrder && (
                      <Badge variant="outline" className="flex items-center gap-1 text-[0.65rem]">
                        <Sparkles className="h-3 w-3" />
                        {`${task.initialUpvotesOrder.quantity} upvotes · ${task.initialUpvotesOrder.upvotesPerInterval}/${task.initialUpvotesOrder.intervalUnit.replace(/_/g, " ")}`}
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
                  {task.initialUpvotesOrder?.triggerAt && (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Timer className="h-3 w-3 text-muted-foreground" />
                      Upvotes start {format(new Date(task.initialUpvotesOrder.triggerAt), "MMM d · HH:mm")}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-stretch gap-1.5 md:items-end md:text-right">
                  <Badge variant="secondary" className="capitalize">
                    {formatStatusLabel(status)}
                  </Badge>
                  {task.statusRaw && (
                    <span className="text-[0.65rem] text-muted-foreground">
                      Raw status: {task.statusRaw}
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
          ) : threads.length === 0 ? (
            <div className="flex h-[500px] flex-col items-center justify-center space-y-6 rounded-none border border-border bg-card p-8">
              <Link className="h-16 w-16 text-muted-foreground/50" />
              <div className="max-w-md space-y-3 text-center">
                <h3 className="text-lg font-semibold text-card-foreground">No Manual Threads Added</h3>
                <p className="text-sm text-muted-foreground">
                  Add specific Reddit threads you want to track and reply to. Perfect for high-value discussions you&rsquo;ve found manually.
                </p>
              </div>
              <Button
                onClick={() => setIsAddingThread(true)}
                className="mt-4"
                disabled={isAddingThread}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Reddit Thread
              </Button>
            </div>
          ) : (
            <div className="h-[600px] max-h-[600px] overflow-hidden">
              <RedditThreadsGrid
                threads={threads}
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
            <div className="flex flex-col gap-2 border-b border-border bg-black/10 px-6 py-4 dark:bg-white/10">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-card-foreground">Premium Reddit Post Submission</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Submit full Reddit posts through our premium network. High-karma accounts will publish your content once approved (1500 credits).
              </p>
            </div>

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

                <Separator />

                <div className={`space-y-2 rounded-lg border p-3 transition-colors ${
                  upvotesEnabled
                    ? "border-primary/20 dark:border-primary/30 bg-primary/5 dark:bg-primary/10"
                    : "border-border bg-muted/20"
                }`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium text-card-foreground">Add Launch Upvotes</Label>
                      <p className="text-xs text-muted-foreground">
                        Seed engagement by adding upvotes once the post is live.
                      </p>
                    </div>
                    <Switch
                      checked={upvotesEnabled}
                      onCheckedChange={(checked) => {
                        setUpvotesEnabled(checked);
                        if (!checked) {
                          setUpvoteScheduleEnabled(false);
                        }
                      }}
                    />
                  </div>

                  {upvotesEnabled && (
                    <div className="space-y-3">
                      <div className="grid gap-3 md:grid-cols-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">Total Upvotes</Label>
                          <Input
                            type="number"
                            min={1}
                            value={upvoteQuantity}
                            onChange={(event) => setUpvoteQuantity(Number(event.target.value))}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">Upvotes per Interval</Label>
                          <Input
                            type="number"
                            min={1}
                            value={upvotesPerInterval}
                            onChange={(event) => setUpvotesPerInterval(Number(event.target.value))}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">Interval</Label>
                          <Select
                            value={upvoteIntervalUnit}
                            onValueChange={(value) =>
                              setUpvoteIntervalUnit(value as typeof upvoteIntervalUnit)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select interval" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="2_minutes">Every 2 minutes</SelectItem>
                              <SelectItem value="6_minutes">Every 6 minutes</SelectItem>
                              <SelectItem value="minute">Every minute</SelectItem>
                              <SelectItem value="day">Daily</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-muted-foreground">Delay upvote delivery</span>
                          <Switch
                            checked={upvoteScheduleEnabled}
                            onCheckedChange={(checked) => {
                              setUpvoteScheduleEnabled(checked);
                              if (checked) {
                                if (!upvoteTriggerDate) {
                                  setUpvoteTriggerDate(new Date());
                                }
                                setUpvoteTriggerTime(getInitialTimeKey());
                              } else {
                                setUpvoteTriggerDate(undefined);
                              }
                            }}
                          />
                        </div>
                        {upvoteScheduleEnabled && (
                          <div className="flex flex-col gap-2 md:flex-row md:items-center">
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start md:w-auto">
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {upvoteTriggerDate
                                    ? format(upvoteTriggerDate, "MMM d, yyyy")
                                    : "Pick a date"}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={upvoteTriggerDate}
                                  onSelect={(date) => date && setUpvoteTriggerDate(date)}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <Select value={upvoteTriggerTime} onValueChange={setUpvoteTriggerTime}>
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
                                setUpvoteTriggerDate(now);
                                setUpvoteTriggerTime(getInitialTimeKey());
                              }}
                            >
                              Use current time
                            </Button>
                          </div>
                        )}
                      </div>

                      <p className="text-[0.65rem] text-muted-foreground">
                        Launch upvotes add {(upvoteQuantity * UPVOTE_CREDIT_COST).toLocaleString()} credits
                        ({UPVOTE_CREDIT_COST} per upvote).
                      </p>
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
                    (includes {BASE_POST_CREDITS.toLocaleString()} base +
                    {" "}
                    {upvotesEnabled ? `${(upvoteQuantity * UPVOTE_CREDIT_COST).toLocaleString()} from launch upvotes` : "0 launch upvotes"})
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleSubmitPost}
                  disabled={isSubmittingPost}
                >
                  {isSubmittingPost ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Submit Post
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-medium text-card-foreground">Recent premium post submissions</h3>
            {renderPostTasks()}
          </div>
        </TabsContent>
      </Tabs>
    </TabsContent>
  );
}
