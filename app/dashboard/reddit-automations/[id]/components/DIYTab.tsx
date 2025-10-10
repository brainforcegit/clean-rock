"use client";

import React, { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useDiyThreads,
  useAddDiyThread,
} from "../../logic/useDiyThreads";
import {
  useCrowdReplyPostTasks,
  useSubmitCrowdReplyPost,
} from "../../logic/useCrowdReplyPosts";
import { Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadsGrid from "./RedditThreadsGrid";
import {
  Wrench,
  Plus,
  Loader2,
  Link,
  MessageSquare,
  AlertCircle,
  Megaphone,
} from "lucide-react";
import { toast } from "sonner";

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
  crowdReplyTaskData?: any;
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

  const [postSubredditUrl, setPostSubredditUrl] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postFlair, setPostFlair] = useState("");
  const [postSchedule, setPostSchedule] = useState("");
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const diyThreads = useDiyThreads(projectId, convexUser?._id);
  const addDiyThread = useAddDiyThread();
  const crowdReplyPostTasks = useCrowdReplyPostTasks(projectId, convexUser?._id);
  const submitCrowdReplyPost = useSubmitCrowdReplyPost();

  const isThreadsLoading = diyThreads === undefined;

  const threads: Thread[] = useMemo(() => {
    if (!diyThreads) return [];

    return diyThreads.map((thread: any) => ({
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

    const trimmedSubreddit = postSubredditUrl.trim();
    const trimmedTitle = postTitle.trim();
    const trimmedContent = postContent.trim();
    const trimmedFlair = postFlair.trim();
    const trimmedSchedule = postSchedule.trim();

    if (!trimmedSubreddit || !trimmedTitle || !trimmedContent) {
      toast.error("Please complete subreddit URL, title, and post content before submitting.");
      return;
    }

    setIsSubmittingPost(true);
    try {
      await submitCrowdReplyPost({
        userId: convexUser._id,
        projectId,
        subredditUrl: trimmedSubreddit,
        postTitle: trimmedTitle,
        content: trimmedContent,
        flair: trimmedFlair ? trimmedFlair : undefined,
        scheduleAt: trimmedSchedule ? trimmedSchedule : undefined,
      });

      toast.success("Reddit post submitted to premium network");
      setPostSubredditUrl("");
      setPostTitle("");
      setPostContent("");
      setPostFlair("");
      setPostSchedule("");
    } catch (error) {
      console.error("Failed to submit CrowdReply post:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit post");
    } finally {
      setIsSubmittingPost(false);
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

          return (
            <div
              key={task._id}
              className="rounded-lg border border-border bg-card p-4"
            >
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-card-foreground">{task.postTitle}</p>
                  <a
                    href={task.subredditUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                  >
                    {task.subredditUrl}
                  </a>
                  {task.flair && (
                    <p className="text-xs text-muted-foreground">Flair: {task.flair}</p>
                  )}
                  {task.scheduleAt && (
                    <p className="text-xs text-muted-foreground">Scheduled: {task.scheduleAt}</p>
                  )}
                </div>
                <div className="flex flex-col items-start gap-2 md:items-end">
                  <Badge variant="secondary" className="capitalize">
                    {formatStatusLabel(status)}
                  </Badge>
                  <p className="text-xs text-muted-foreground">
                    Submitted {createdAt.toLocaleString()}
                  </p>
                  {task.creditsCharged && (
                    <p className="text-xs text-muted-foreground">
                      Credits charged: {task.creditsCharged.toLocaleString()}
                    </p>
                  )}
                  {task.orderId && (
                    <p className="text-xs text-muted-foreground">Task ID: {task.orderId}</p>
                  )}
                  {task.publishedUrl && (
                    <a
                      href={task.publishedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-primary underline-offset-4 hover:underline"
                    >
                      View published post
                    </a>
                  )}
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
        <div className="flex flex-col gap-4 border border-border bg-card p-6 md:flex-row md:items-center md:justify-between">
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
                  Add specific Reddit threads you want to track and reply to. Perfect for high-value discussions you've found manually.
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
                Ship full Reddit threads through our premium CrowdReply network. High-karma accounts will publish your content once approved (1500 credits).
              </p>
            </div>

            <div className="space-y-6 px-6 py-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-card-foreground">Subreddit URL</label>
                  <Input
                    value={postSubredditUrl}
                    onChange={(event) => setPostSubredditUrl(event.target.value)}
                    placeholder="https://www.reddit.com/r/localseo/"
                  />
                  <p className="text-xs text-muted-foreground">
                    Provide the public subreddit you want to publish in. Include the https:// prefix.
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-card-foreground">Post Title</label>
                  <Input
                    value={postTitle}
                    onChange={(event) => setPostTitle(event.target.value)}
                    placeholder="What's working for local SEO in 2025?"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-card-foreground">Optional Flair</label>
                  <Input
                    value={postFlair}
                    onChange={(event) => setPostFlair(event.target.value)}
                    placeholder="Case Study"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-card-foreground">Schedule (optional)</label>
                  <Input
                    value={postSchedule}
                    onChange={(event) => setPostSchedule(event.target.value)}
                    placeholder="2025-06-10T00:00:00"
                  />
                  <p className="text-xs text-muted-foreground">
                    Use ISO format to schedule later. Leave blank to publish ASAP.
                  </p>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium text-card-foreground">Post Content</label>
                  <Textarea
                    value={postContent}
                    onChange={(event) => setPostContent(event.target.value)}
                    placeholder="Share the content you'd like high-karma accounts to publish on your behalf."
                    rows={6}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <span>
                    Premium posts are reviewed by CrowdReply's team before publishing. Provide thoughtful, non-promotional copy to maximize approval odds.
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  1500 credits charged on submission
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
