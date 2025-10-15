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
  CheckCircle,
  AlertCircle,
  Plus,
  Clock,
  Search,
  XCircle,
  History,
  TrendingUp,
  Package,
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

  // Get status badge color and icon
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "running":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Running
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900">
            <XCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-950/20 dark:text-gray-400 dark:border-gray-900">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <TabsContent value="historical" className="mt-5 space-y-6">
      {/* Scan Creation Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Create Historical Scan
          </CardTitle>
          <CardDescription>
            Search Reddit's historical data for past conversations. 300 credits per keyword.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="keywords">Keywords (comma-separated)</Label>
            <Input
              id="keywords"
              placeholder="e.g., chatgpt, ai tools, automation"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              disabled={isCreatingScan}
            />
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 dark:bg-blue-950/20 dark:border-blue-900">
              <div className="text-sm text-blue-900 dark:text-blue-400 space-y-1.5">
                <p className="font-medium">💳 Credits Cost</p>
                <p className="text-xs text-blue-700 dark:text-blue-500">Each keyword costs 300 credits and fetches up to 50 posts. Enter multiple keywords separated by commas to scan for all of them in one batch.</p>
              </div>
            </div>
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

      {/* Scan History */}
      {scans && scans.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <Package className="h-4 w-4" />
            Recent Scans
          </h3>
          <div className="grid gap-3">
            {scans.slice(0, 6).map((scan: any) => (
              <div
                key={scan._id}
                className="p-4 border rounded-lg space-y-2 dark:border-white/15"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getStatusBadge(scan.status)}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatTimeAgo(scan.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {scan.keywords.slice(0, 3).map((keyword: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                  {scan.keywords.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{scan.keywords.length - 3} more
                    </Badge>
                  )}
                </div>

                {scan.status === "running" && scan.progress !== undefined && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{scan.progressMessage || "Processing..."}</span>
                      <span>{scan.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${scan.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {scan.status === "completed" && (
                  <div className="mt-2 pt-2 border-t border-border dark:border-white/15 flex items-center gap-4 text-xs text-muted-foreground">
                    <span>
                      <span className="font-medium">Posts Found:</span> {scan.totalPostsFound || 0}
                    </span>
                    <span>
                      <span className="font-medium">Credits Used:</span> {scan.totalCreditsCharged || 0}
                    </span>
                    {scan.estimatedMonthlyTraffic && (
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        <span className="font-medium">Est. Traffic:</span> {scan.estimatedMonthlyTraffic.toLocaleString()}/mo
                      </span>
                    )}
                  </div>
                )}

                {scan.errorMessage && (
                  <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/20 px-2 py-1 rounded">
                    Error: {scan.errorMessage}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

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
