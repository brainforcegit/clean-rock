"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ExternalLink,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Archive,
  ArchiveRestore,
  Loader2,
  Zap,
  Crown,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { ThreadStatusDisplays } from "./ThreadStatusDisplays";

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

interface ThreadCardMainUIProps {
  thread: Thread;
  dataType?: "serp" | "realtime" | "diy";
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
  hasCommentsAccess: boolean;
  hasPendingThreadBoost: boolean;
  hasThreadBoostOrders: boolean;
  isArchiving: boolean;
  convexUser: any;
  saveAIReplyHook: any;
  markAsRepliedHook: any;
  generateAIReply: any;
  onToggleArchive: () => void;
  onSeeAllComments: () => void;
  onBoostOwnPost: () => void;
  onShowUpgradeModal: () => void;
  onCheckUpvoteStatus: (orderId: any) => void;
}

export function ThreadCardMainUI({
  thread,
  dataType = "serp",
  businessContext,
  testMode,
  project,
  threadUpvoteOrders,
  hasCommentsAccess,
  hasPendingThreadBoost,
  hasThreadBoostOrders,
  isArchiving,
  convexUser,
  saveAIReplyHook,
  markAsRepliedHook,
  generateAIReply,
  onToggleArchive,
  onSeeAllComments,
  onBoostOwnPost,
  onShowUpgradeModal,
  onCheckUpvoteStatus,
}: ThreadCardMainUIProps) {
  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm overflow-hidden relative w-full bg-white dark:bg-gray-900">
      {/* Conditional Left Indicator Div */}
      {!thread.isReplied && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-400"></div>
      )}

      {/* Header - more compact */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-col gap-2">
          {/* SERP ranking and main info in one row */}
          <div className="flex items-center gap-2 flex-wrap justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
                {thread.subreddit}
              </span>
              {!thread.isReplied && !thread.aiReply && (
                <Badge
                  variant="outline"
                  className="border-yellow-400 dark:border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400 text-[10px] flex items-center gap-1 px-1 h-4"
                >
                  <AlertCircle className="h-2.5 w-2.5" />
                  Action Required
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {typeof thread.estimatedTraffic === "number" && (
                <Badge variant="secondary" className="h-5 px-2 text-[10px]">
                  {new Intl.NumberFormat().format(thread.estimatedTraffic)}{" "}
                  searches /mo
                </Badge>
              )}
              {thread.url && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 flex-shrink-0 hover:bg-gray-100"
                  onClick={() => window.open(thread.url, "_blank")}
                >
                  <ExternalLink className="h-3 w-3" />
                </Button>
              )}
              {dataType === "diy" && thread.crowdReplyPostTaskId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onBoostOwnPost}
                  disabled={hasPendingThreadBoost}
                  className="h-8 px-3 text-xs font-semibold border-gray-300 dark:border-gray-600"
                >
                  <Zap className="mr-2 h-3 w-3" />
                  {hasPendingThreadBoost
                    ? "Boosting"
                    : hasThreadBoostOrders
                      ? "Boost Again"
                      : "Boost Upvotes"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 flex-shrink-0 hover:bg-gray-100"
                onClick={onToggleArchive}
                disabled={isArchiving}
                title={
                  isArchiving
                    ? "Updating..."
                    : thread.isArchivedByUser
                      ? "Unarchive thread"
                      : "Archive thread"
                }
              >
                {isArchiving ? (
                  <Loader2 className="h-3 w-3 animate-spin text-gray-500" />
                ) : thread.isArchivedByUser ? (
                  <ArchiveRestore className="h-3 w-3 text-orange-600" />
                ) : (
                  <Archive className="h-3 w-3 text-gray-500" />
                )}
              </Button>
            </div>
          </div>

          {/* Stats and time in second row */}
          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              <span>{thread.upvotes}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              <span>{thread.comments}</span>
            </div>
            <span>{thread.timeAgo}</span>
            <span>•</span>
            {threadUpvoteOrders && threadUpvoteOrders.length > 0 && (() => {
              const hasPending = threadUpvoteOrders.some(order => order.status === "pending");
              const totalDelivered = threadUpvoteOrders.reduce((sum, order) => sum + (order.votesDelivered || 0), 0);
              const totalOrdered = threadUpvoteOrders.reduce((sum, order) => sum + order.quantity, 0);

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
            {/* See All Comments Button */}
            <Button
              variant="outline"
              size="sm"
              className={`h-6 px-3 text-xs text-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-600 hover:bg-primary hover:text-primary-foreground hover:border-primary opacity-100 ${
                !hasCommentsAccess ? "border-dashed border-primary/60 dark:border-primary/80 bg-primary/5 dark:bg-primary/10" : ""
              }`}
              onClick={onSeeAllComments}
            >
              {hasCommentsAccess ? (
                <MessageSquare className="h-3 w-3 mr-1.5" />
              ) : (
                <Crown className="h-3 w-3 mr-1.5 text-yellow-500 dark:text-yellow-400" />
              )}
              See All Comments
            </Button>
          </div>
        </div>
      </div>

      {/* Content - show more lines */}
      <div className="px-4 py-3 space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm mb-2 line-clamp-3">
            {thread.title}
          </h3>
          {thread.content && (
            <p className="text-gray-700 dark:text-gray-300 text-sm line-clamp-4 leading-relaxed">
              {thread.content}
            </p>
          )}
        </div>

        {/* Response Area Container - more compact */}
        <div>
          {/* Thread-level Upvote Orders Status (DIY posts) */}
          {dataType === "diy" && threadUpvoteOrders && threadUpvoteOrders.length > 0 && (
            <div className="mb-4 space-y-2">
              {threadUpvoteOrders.map(order => (
                <div
                  key={order._id}
                  className={`p-3 rounded-md border text-xs ${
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

          <ThreadStatusDisplays
            thread={thread}
            dataType={dataType}
            businessContext={businessContext}
            testMode={testMode}
            project={project}
            threadUpvoteOrders={threadUpvoteOrders}
            convexUser={convexUser}
            saveAIReplyHook={saveAIReplyHook}
            markAsRepliedHook={markAsRepliedHook}
            generateAIReply={generateAIReply}
            onShowUpgradeModal={onShowUpgradeModal}
            onCheckUpvoteStatus={onCheckUpvoteStatus}
          />
        </div>
      </div>
    </div>
  );
}
