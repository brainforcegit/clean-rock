"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Loader2,
  Clock,
  AlertCircle,
  CheckCircle,
  Crown,
  RotateCcw,
  Zap,
  Hash,
  ArrowUp,
  Trophy,
  RefreshCw,
  FileEdit,
} from "lucide-react";
import { isPlanTier } from "@/utils/subscriptionUtils";
import { toast } from "sonner";
import { useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import CheckStatusButton from "./CheckStatusButton";
import { DraftEditor } from "./DraftEditor";
import { ReplyToggleUI } from "./ReplyToggleUI";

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
  crowdReplyTaskData?: any;
  crowdReplyPostTaskId?: string;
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

interface ThreadStatusDisplaysProps {
  thread: Thread;
  dataType?: "serp" | "realtime" | "diy" | "historical";
  businessContext?: {
    projectName: string;
    businessDescription: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
    }>;
  };
  testMode?: boolean;
  project?: {
    _id: string;
    name: string;
    keywords?: Array<{
      keyword: string;
      searchVolume: number;
    }>;
    testMode?: boolean;
  };
  threadUpvoteOrders?: any[];
  convexUser: any;
  saveAIReplyHook: any;
  markAsRepliedHook: any;
  generateAIReply: any;
  onShowUpgradeModal: () => void;
  onCheckUpvoteStatus: (orderId: any) => void;
}

export function ThreadStatusDisplays({
  thread,
  dataType = "serp",
  businessContext,
  testMode,
  project,
  threadUpvoteOrders,
  convexUser,
  saveAIReplyHook,
  markAsRepliedHook,
  generateAIReply,
  onShowUpgradeModal,
  onCheckUpvoteStatus,
}: ThreadStatusDisplaysProps) {
  const [isRegeneratingComment, setIsRegeneratingComment] = useState(false);
  const resetCommentState = useMutation(api.redditAutomations.resetCommentState);

  const handleRegenerateComment = async () => {
    if (!convexUser || !businessContext) {
      toast.error("Missing required data");
      return;
    }

    setIsRegeneratingComment(true);

    try {
      const newReply = await generateAIReply({
        thread,
        comments: (thread.sampleComments || []).map((c: any, i: number) => ({
          id: `${thread.id}-sample-${i}`,
          author: c.author,
          content: c.body,
          upvotes: c.score,
          timeAgo: "",
        })),
        businessContext,
      });

      if (newReply) {
        // Save new AI reply
        if (dataType === "historical") {
          await saveAIReplyHook({
            userId: convexUser._id,
            postId: thread.id as Id<"historicalRedditPosts">,
            aiReply: newReply,
          });
        } else {
          await saveAIReplyHook({
            userId: convexUser._id,
            dataType: dataType as "serp" | "realtime" | "diy",
            threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
            realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
            diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
            aiReply: newReply,
          });
        }

        // Reset comment tracking state to draft
        if (dataType === "historical") {
          await resetCommentState({
            userId: convexUser._id,
            dataType: "historical",
            historicalPostId: thread.id as Id<"historicalRedditPosts">,
          });
        } else {
          await resetCommentState({
            userId: convexUser._id,
            dataType: dataType as "serp" | "realtime" | "diy",
            threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
            realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
            diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
          });
        }

        toast.success("New AI reply generated - ready to submit!");
      }
    } catch (error) {
      console.error("Failed to generate new reply:", error);
      toast.error("Failed to generate new reply");
    } finally {
      setIsRegeneratingComment(false);
    }
  };

  // Pending submission state
  if (thread.commentStatus === "pending" && thread.orderId) {
    return (
      <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-700 rounded-md p-3 space-y-2">
        <div className="flex justify-between items-start w-full">
          <div className="w-full">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="border-blue-400 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 text-xs"
                >
                  <div className="flex items-center">
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Comment Submitted - Pending
                  </div>
                </Badge>
                <CheckStatusButton
                  table={
                    dataType === "serp"
                      ? "redditThreads"
                      : dataType === "realtime"
                      ? "realtimeRedditPosts"
                      : dataType === "historical"
                      ? "historicalRedditPosts"
                      : "diyRedditThreads"
                  }
                  id={thread.id as any}
                  commentStatus={thread.commentStatus}
                  orderId={thread.orderId}
                  commentService={thread.commentService}
                  size="sm"
                  showLabel={true}
                />
              </div>
            </div>
            <div
              className="text-xs text-gray-800 dark:text-gray-200 mt-2 whitespace-pre-wrap"
              dangerouslySetInnerHTML={{
                __html: (thread.aiReply || "")
                  .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                  .replace(/\*(.*?)\*/g, "<em>$1</em>")
                  .replace(/\n/g, "<br>"),
              }}
            />
            <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 mt-2">
              <Clock className="h-3 w-3 flex-shrink-0" />
              <span>Comment submitted and awaiting posting. Can take 5 minutes to a few hours depending on account availability and spam filters.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Removed state
  if (thread.commentStatus === "removed") {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md p-3 space-y-3">
        <div className="flex justify-between items-start w-full">
          <div className="w-full">
            <div className="flex items-center gap-2 flex-wrap">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    variant="outline"
                    className="border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs cursor-help"
                  >
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Comment Removed
                  </Badge>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-xs">
                    Comments can be removed by AutoMod for spam/community rules filters or account age restrictions. For higher stick rate, use premium publishing or try again.
                  </p>
                </TooltipContent>
              </Tooltip>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs border-blue-300 dark:border-blue-600 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                disabled={isRegeneratingComment}
                onClick={handleRegenerateComment}
              >
                {isRegeneratingComment ? (
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3 mr-1" />
                )}
                Submit Another Comment
              </Button>
              {thread.currentRank && (
                <Badge variant="secondary" className="h-5 px-2 text-[10px]">
                  Was Rank #{thread.currentRank}
                </Badge>
              )}
              {thread.currentScore !== undefined && (
                <Badge variant="secondary" className="h-5 px-2 text-[10px]">
                  {thread.currentScore} upvotes
                </Badge>
              )}
            </div>
            <div className="text-xs text-gray-800 dark:text-gray-200 mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded">
              <p className="font-medium text-gray-600 dark:text-gray-400 mb-1">Removed comment:</p>
              {thread.aiReply || thread.submittedCommentText}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Published state
  if (thread.isReplied) {
    return (
      <div className={`bg-gray-50 dark:bg-gray-800 rounded-md p-4 space-y-3 mt-4 ${
        thread.commentService === "crowdreply"
          ? "border-2 border-dashed border-yellow-500/60 dark:border-yellow-400/60"
          : "border border-gray-200 dark:border-gray-700"
      }`}>
        <div className="flex justify-between items-start w-full">
          <div className="w-full">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Badge
                  variant="secondary"
                  className="bg-muted text-muted-foreground border-0 text-[10px] font-medium cursor-default"
                >
                  <CheckCircle className="h-2.5 w-2.5 mr-1 inline" />
                  Published
                </Badge>
                {thread.commentService === "crowdreply" && (
                  <Badge
                    variant="secondary"
                    className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 text-[10px] border-0 font-medium cursor-default"
                  >
                    <Crown className="h-2.5 w-2.5" />
                    Premium
                  </Badge>
                )}
                {threadUpvoteOrders && threadUpvoteOrders.length > 0 && (() => {
                  const hasPending = threadUpvoteOrders.some(o => o.status === "pending");
                  const totalDelivered = threadUpvoteOrders.reduce((sum, o) => sum + (o.votesDelivered || 0), 0);
                  const totalOrdered = threadUpvoteOrders.reduce((sum, o) => sum + o.quantity, 0);

                  return (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge
                            variant="secondary"
                            className={`flex items-center gap-1 text-[10px] font-medium cursor-default border-0 ${
                              hasPending
                                ? "bg-muted text-muted-foreground"
                                : "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400"
                            }`}
                          >
                            <Zap className="h-2.5 w-2.5" />
                            {hasPending ? "Boosting" : "Boosted"}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            {hasPending
                              ? `${totalDelivered} / ${totalOrdered} upvotes delivered`
                              : `${totalDelivered} upvotes delivered`
                            }
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })()}
                <CheckStatusButton
                  table={
                    dataType === "serp"
                      ? "redditThreads"
                      : dataType === "realtime"
                      ? "realtimeRedditPosts"
                      : dataType === "historical"
                      ? "historicalRedditPosts"
                      : "diyRedditThreads"
                  }
                  id={thread.id as any}
                  commentStatus={thread.commentStatus}
                  orderId={thread.orderId}
                  commentService={thread.commentService}
                  size="sm"
                  showLabel={false}
                />
              </div>
            </div>
            <div
              className="text-xs text-gray-800 dark:text-gray-200 mt-2 whitespace-pre-wrap"
              dangerouslySetInnerHTML={{
                __html: (thread.aiReply || "")
                  .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                  .replace(/\*(.*?)\*/g, "<em>$1</em>")
                  .replace(/\n/g, "<br>"),
              }}
            />

            {/* Upvote Boost Orders Status */}
            {threadUpvoteOrders && threadUpvoteOrders.length > 0 && (
              <div className="mt-3 space-y-2">
                {threadUpvoteOrders.map((order) => (
                  <div
                    key={order._id}
                    className={`p-2 rounded-md border text-xs ${
                      order.status === "pending"
                        ? "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-700"
                        : order.status === "completed"
                        ? "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-700"
                        : order.status === "cancelled"
                        ? "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                        : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] font-medium border-0 cursor-default ${
                            order.status === "pending"
                              ? "bg-muted text-muted-foreground"
                              : order.status === "completed"
                              ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400"
                              : order.status === "cancelled"
                              ? "bg-muted text-muted-foreground"
                              : "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400"
                          }`}
                        >
                          {order.status === "pending" && (
                            <>
                              <Loader2 className="h-2.5 w-2.5 mr-1 animate-spin inline" />
                              In Progress
                            </>
                          )}
                          {order.status === "completed" && (
                            <>
                              <CheckCircle className="h-2.5 w-2.5 mr-1 inline" />
                              Completed
                            </>
                          )}
                          {order.status === "cancelled" && "Cancelled"}
                          {order.status === "failed" && "Failed"}
                        </Badge>
                        <span className="text-gray-700 dark:text-gray-300">
                          <span className="font-semibold">{order.votesDelivered || 0}</span> / {order.quantity} upvotes delivered
                        </span>
                      </div>
                      {order.status === "pending" && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={() => onCheckUpvoteStatus(order._id)}
                              >
                                <RefreshCw className="h-3 w-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Check Status</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Bottom row with time and verification metrics */}
            <div className="flex items-center justify-between gap-2 text-xs mt-2">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Clock className="h-3 w-3 flex-shrink-0" />
                <span>Responded recently</span>
              </div>

              {/* Independent verification metrics */}
              {(() => {
                const hasAccess = isPlanTier(convexUser?.subscriptionTier, "Scale") || isPlanTier(convexUser?.subscriptionTier, "Enterprise");
                const hasRankData = thread.currentRank !== undefined || thread.currentScore !== undefined;

                if (hasAccess && hasRankData) {
                  return (
                    <div className="flex items-center gap-2">
                      {thread.currentRank && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge
                                variant="outline"
                                className="flex items-center gap-1.5 rounded-sm bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/50 cursor-default"
                              >
                                <Hash className="h-3 w-3" />
                                <span className="font-medium">{thread.currentRank}</span>
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Comment Rank</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {thread.currentScore !== undefined && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge
                                variant="outline"
                                className="flex items-center gap-1.5 rounded-sm bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-950/50 cursor-default"
                              >
                                <ArrowUp className="h-3 w-3" />
                                <span className="font-medium">{thread.currentScore}</span>
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Your Comment Score</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {thread.topCommentScore !== undefined && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge
                                variant="outline"
                                className="flex items-center gap-1.5 rounded-sm bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 cursor-default"
                              >
                                <Trophy className="h-3 w-3" />
                                <span className="font-medium">{thread.topCommentScore}</span>
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Top Comment Score</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  );
                }

                // Show upgrade button if no access
                if (!hasAccess) {
                  return (
                    <Button
                      onClick={onShowUpgradeModal}
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs border-dashed border-primary/60 dark:border-primary/80 bg-primary/5 dark:bg-primary/10 hover:bg-primary/10 dark:hover:bg-primary/20 hover:border-primary dark:hover:border-primary font-medium"
                    >
                      <Crown className="h-3 w-3 mr-1.5 text-yellow-500 dark:text-yellow-400" />
                      See Comment Rank & Boost Upvotes
                    </Button>
                  );
                }

                return null;
              })()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Draft state
  if (thread.aiReply) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md p-4 space-y-3 mt-4">
        <div className="flex justify-between items-start w-full">
          <div className="w-full">
            <div className="flex items-center justify-between">
              <Badge
                variant="secondary"
                className="bg-muted text-muted-foreground border-0 text-[10px] font-medium cursor-default"
              >
                <div className="flex items-center gap-1">
                  <FileEdit className="h-2.5 w-2.5" />
                  Draft Ready
                </div>
              </Badge>
            </div>
            <DraftEditor
              thread={thread}
              businessContext={businessContext}
              testMode={testMode}
              projectId={project?._id}
              dataType={dataType}
              saveAIReplyHook={saveAIReplyHook}
              markAsRepliedHook={markAsRepliedHook}
            />
          </div>
        </div>
      </div>
    );
  }

  // No reply yet - show generate button
  return (
    <ReplyToggleUI
      thread={thread}
      businessContext={businessContext}
      testMode={testMode}
      projectId={
        project?._id as Id<"redditAutomationProjects"> | undefined
      }
      dataType={dataType}
      saveAIReplyHook={saveAIReplyHook}
    />
  );
}
