"use client";

import React, { useState, useMemo } from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useProjectHistoricalScans,
  useProjectHistoricalPosts,
  useCreateHistoricalScan,
} from "../../logic/useHistoricalRedditScans";
import { Id } from "../../../../../convex/_generated/dataModel";
import RedditThreadsGrid from "./RedditThreadsGrid";
import {
  Loader2,
  Search,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

interface HistoricalRedditMonitorTabProps {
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

export default function HistoricalRedditMonitorTab({
  project,
}: HistoricalRedditMonitorTabProps) {
  const [keywordInput, setKeywordInput] = useState("");
  const [searchSort, setSearchSort] = useState<"top" | "relevance" | "comments">("top");
  const [searchWindow, setSearchWindow] = useState<"all" | "year" | "month" | "week">("all");
  const [isCreatingScan, setIsCreatingScan] = useState(false);

  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;

  const scans = useProjectHistoricalScans(projectId, convexUser?._id);
  const historicalPosts = useProjectHistoricalPosts(projectId, convexUser?._id);
  const createScan = useCreateHistoricalScan();

  const handleCreateScan = async () => {
    if (!convexUser) {
      toast.error("Please log in to create a scan");
      return;
    }

    if (!keywordInput.trim()) {
      toast.error("Please enter at least one keyword");
      return;
    }

    // Parse comma-separated keywords
    const keywords = keywordInput
      .split(",")
      .map(k => k.trim())
      .filter(k => k.length > 0);

    if (keywords.length === 0) {
      toast.error("Please enter at least one keyword");
      return;
    }

    // Generate scan name from keywords and timestamp
    const scanName = `${keywords.slice(0, 2).join(", ")}${keywords.length > 2 ? ` +${keywords.length - 2}` : ''} - ${new Date().toLocaleDateString()}`;

    setIsCreatingScan(true);
    try {
      await createScan({
        userId: convexUser._id,
        projectId,
        name: scanName,
        keywords,
        searchSort,
        searchWindow,
      });
      toast.success("Historical scan started! This may take a few minutes...");
      // Reset form
      setKeywordInput("");
    } catch (error) {
      console.error("Failed to create scan:", error);
      toast.error("Failed to start scan");
    } finally {
      setIsCreatingScan(false);
    }
  };

  // Transform historical Reddit posts to match the Thread interface for RedditThreadsGrid
  const threads: Thread[] = useMemo(() => {
    if (!historicalPosts) return [];

    return historicalPosts.map((post: any) => ({
      id: post._id,
      title: post.title,
      content: post.selftext,
      subreddit: post.subredditPrefixed,
      author: `u/${post.author}`,
      timeAgo: formatTimeAgo(post.redditCreatedUtc),
      upvotes: post.score,
      comments: post.numComments,
      ranking: undefined,
      keyword: post.matchedKeywords.join(", "),
      url: post.url,
      aiReply: post.aiReply,
      isReplied: post.isReplied,
      isArchivedByUser: post.isArchivedByUser,
      estimatedTraffic: post.estimatedTraffic,
      redditCreatedUtc: post.redditCreatedUtc,
      sampleComments: post.sampleComments,
      commentStatus: post.commentStatus,
      orderId: post.orderId,
      commentService: post.commentService,
      crowdReplyTaskData: post.crowdReplyTaskData,
      submittedCommentText: post.submittedCommentText,
      redditCommentId: post.redditCommentId,
      currentRank: post.currentRank,
      currentScore: post.currentScore,
      topCommentScore: post.topCommentScore,
      removalHistory: post.removalHistory,
    }));
  }, [historicalPosts]);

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
  if (scans === undefined || historicalPosts === undefined) {
    return (
      <TabsContent value="historical" className="mt-3 space-y-6">
        <div className="border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading historical scans...
            </p>
          </div>
        </div>
      </TabsContent>
    );
  }

  // Mock thread preview data for suggestions
  const mockThreads = [
    {
      id: "demo-1",
      title: "Looking for the best AI coding assistant tools in 2024",
      subreddit: "r/programming",
      author: "u/AI_Enthusiast",
      timeAgo: "2 days ago",
      upvotes: 423,
      comments: 187,
      keyword: "ai tools",
      content: "Hey everyone! I've been trying out different AI coding assistants and wanted to share my experience...",
    },
    {
      id: "demo-2",
      title: "What automation tools do you use for your workflow?",
      subreddit: "r/productivity",
      author: "u/Auto_Master",
      timeAgo: "3 days ago",
      upvotes: 312,
      comments: 94,
      keyword: "automation",
      content: "I'm trying to streamline my daily tasks and looking for recommendations...",
    },
  ];

  return (
    <TabsContent value="historical" className="mt-1 space-y-2">
      {/* Suggested Monitors */}
      {scans.length === 0 && threads.length === 0 && (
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
                  {mockThreads.slice(0, 1).map((thread) => (
                    <div
                      key={thread.id}
                      className="p-2 border rounded-md bg-muted/30 opacity-60 backdrop-blur-sm"
                    >
                      <p className="text-xs font-medium truncate">{thread.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {thread.subreddit} • {thread.upvotes} upvotes
                      </p>
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => setKeywordInput(project.name)}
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
                  {mockThreads.slice(0, 1).map((thread) => (
                    <div
                      key={thread.id}
                      className="p-2 border rounded-md bg-muted/30 opacity-60 backdrop-blur-sm"
                    >
                      <p className="text-xs font-medium truncate">{thread.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {thread.subreddit} • {thread.upvotes} upvotes
                      </p>
                    </div>
                  ))}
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
                  {mockThreads.slice(0, 1).map((thread) => (
                    <div
                      key={thread.id}
                      className="p-2 border rounded-md bg-muted/30 opacity-60 backdrop-blur-sm"
                    >
                      <p className="text-xs font-medium truncate">{thread.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {thread.subreddit} • {thread.upvotes} upvotes
                      </p>
                    </div>
                  ))}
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

      {/* Scan Creation Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Create Historical Scan
          </CardTitle>
          <CardDescription>
            Search Reddit's historical data for past conversations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">300 credits per keyword, fetches up to 50 posts</p>
            <Label htmlFor="keywords">Keywords (comma-separated)</Label>
            <Input
              id="keywords"
              placeholder="e.g., chatgpt, ai tools, automation"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              disabled={isCreatingScan}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sort">Sort By</Label>
              <Select
                value={searchSort}
                onValueChange={(value: "top" | "relevance" | "comments") => setSearchSort(value)}
                disabled={isCreatingScan}
              >
                <SelectTrigger id="sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="top">Top Posts</SelectItem>
                  <SelectItem value="relevance">Most Relevant</SelectItem>
                  <SelectItem value="comments">Most Comments</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time-window">Time Window</Label>
              <Select
                value={searchWindow}
                onValueChange={(value: "all" | "year" | "month" | "week") => setSearchWindow(value)}
                disabled={isCreatingScan}
              >
                <SelectTrigger id="time-window">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="year">Past Year</SelectItem>
                  <SelectItem value="month">Past Month</SelectItem>
                  <SelectItem value="week">Past Week</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={handleCreateScan}
            disabled={isCreatingScan || !keywordInput.trim()}
            className="w-full"
          >
            {isCreatingScan ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Starting Scan...
              </>
            ) : (
              <>
                <Search className="h-4 w-4 mr-2" />
                Start Historical Reddit Scan
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Posts Display Section - Reuse existing RedditThreadsGrid */}
      {threads.length === 0 ? (
        <div className="border overflow-hidden h-[700px] max-h-[700px]">
          <div className="flex flex-col items-center justify-center h-full space-y-4 p-8">
            <History className="h-16 w-16 text-muted-foreground/50" />
            <div className="text-center space-y-2">
              <p className="text-lg font-medium">No Historical Posts Yet</p>
              <p className="text-sm text-muted-foreground max-w-md">
                {scans.length === 0
                  ? "Create your first historical scan to discover past Reddit conversations relevant to your business."
                  : "Your scan is running. Historical posts will appear here once the scan completes."}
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
            showTrafficSort={true}
            dataType="historical"
            project={project}
            totalCount={(scans || []).reduce((acc: number, s: any) => acc + (s.totalPostsFound || 0), 0)}
          />
        </div>
      )}
    </TabsContent>
  );
}
