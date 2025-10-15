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

      {/* Header - improved hierarchy */}
      <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between gap-3">
          {/* Left: Subreddit and metadata */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              {thread.url ? (
                <a
                  href={thread.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-gray-800 dark:text-gray-200 text-sm hover:text-primary dark:hover:text-primary transition-colors"
                >
                  {thread.subreddit}
                </a>
              ) : (
                <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
                  {thread.subreddit}
                </span>
              )}
              {!thread.isReplied && !thread.aiReply && (
                <Badge
                  variant="outline"
                  className="border-yellow-400 dark:border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400 text-[10px] flex items-center gap-1 px-1.5 h-4"
                >
                  <AlertCircle className="h-2.5 w-2.5" />
                  Action Required
                </Badge>
              )}
              {typeof thread.estimatedTraffic === "number" && (
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                  {new Intl.NumberFormat().format(thread.estimatedTraffic)} searches/mo
                </Badge>
              )}
            </div>

            {/* Stats row - more compact, less button-like */}
            <div className="flex items-center gap-2.5 text-xs text-gray-500 dark:text-gray-400 flex-wrap">
              <span className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {thread.upvotes}
              </span>
              <span className="flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                {thread.comments}
              </span>
              <span>{thread.timeAgo}</span>
              {threadUpvoteOrders && threadUpvoteOrders.length > 0 && (() => {
                const hasPending = threadUpvoteOrders.some(order => order.status === "pending");
                const totalDelivered = threadUpvoteOrders.reduce((sum, order) => sum + (order.votesDelivered || 0), 0);
                const totalOrdered = threadUpvoteOrders.reduce((sum, order) => sum + order.quantity, 0);

                return (
                  <TooltipProvider key="upvote-badge">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          className={`flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            hasPending
                              ? "bg-muted text-muted-foreground"
                              : "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400"
                          }`}
                        >
                          <Zap className="h-2.5 w-2.5" />
                          {hasPending ? "Boosting" : "Boosted"}
                        </span>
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
            </div>
          </div>

          {/* Right: Action buttons - now clearly separated as actions */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {dataType === "diy" && thread.crowdReplyPostTaskId && (
              <Button
                variant="outline"
                size="sm"
                onClick={onBoostOwnPost}
                disabled={hasPendingThreadBoost}
                className="h-7 px-2.5 text-xs font-medium"
              >
                <Zap className="mr-1.5 h-3 w-3" />
                {hasPendingThreadBoost
                  ? "Boosting"
                  : hasThreadBoostOrders
                    ? "Boost Again"
                    : "Boost"}
              </Button>
            )}
            {thread.url && (
              <a
                href={thread.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground/80 transition-colors hover:bg-muted/50 hover:text-foreground"
                title="Open Reddit thread in new tab"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <Button
              variant="outline"
              size="sm"
              className={`h-7 px-2.5 text-xs ${
                !hasCommentsAccess ? "border-dashed border-primary/60 dark:border-primary/80 bg-primary/5 dark:bg-primary/10" : ""
              }`}
              onClick={onSeeAllComments}
            >
              {hasCommentsAccess ? (
                <>
                  <MessageSquare className="h-3 w-3 mr-1.5" />
                  Comments
                </>
              ) : (
                <>
                  <Crown className="h-3 w-3 mr-1.5 text-yellow-500 dark:text-yellow-400" />
                  Comments
                </>
              )}
            </Button>
            <button
              onClick={onToggleArchive}
              disabled={isArchiving}
              className="h-7 w-7 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              title={
                isArchiving
                  ? "Updating..."
                  : thread.isArchivedByUser
                    ? "Unarchive thread"
                    : "Archive thread"
              }
            >
              {isArchiving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-500" />
              ) : thread.isArchivedByUser ? (
                <ArchiveRestore className="h-3.5 w-3.5 text-orange-600" />
              ) : (
                <Archive className="h-3.5 w-3.5 text-gray-500" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content - cleaner, less cluttered */}
      <div className="px-4 py-3 space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-base mb-1.5 line-clamp-2 leading-snug">
            {thread.title}
          </h3>
          {thread.content && (
            <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-3 leading-relaxed">
              {thread.content}
            </p>
          )}
        </div>

        {/* Thread-level Upvote Orders Status (DIY posts) - more compact */}
        {dataType === "diy" && threadUpvoteOrders && threadUpvoteOrders.length > 0 && (
          <div className="space-y-1.5">
            {threadUpvoteOrders.map(order => (
              <div
                key={order._id}
                className={`px-3 py-2 rounded border text-xs flex items-center justify-between ${
                  order.status === "pending"
                    ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800"
                    : order.status === "completed"
                    ? "bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                    : order.status === "cancelled"
                    ? "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700"
                    : "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {order.status === "pending" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  )}
                  {order.status === "completed" && (
                    <CheckCircle className="h-3.5 w-3.5 text-green-600 dark:text-green-400 flex-shrink-0" />
                  )}
                  <span className="text-gray-700 dark:text-gray-300">
                    <span className="font-semibold">{order.votesDelivered || 0}</span>
                    <span className="text-gray-500 dark:text-gray-400"> / {order.quantity}</span>
                    <span className="text-gray-500 dark:text-gray-400 ml-1">upvotes</span>
                    {order.status === "pending" && <span className="text-blue-600 dark:text-blue-400 ml-1.5">• in progress</span>}
                    {order.status === "completed" && <span className="text-green-600 dark:text-green-400 ml-1.5">• completed</span>}
                  </span>
                </div>
                {order.status === "pending" && (
                  <button
                    onClick={() => onCheckUpvoteStatus(order._id)}
                    className="h-6 w-6 flex items-center justify-center rounded hover:bg-gray-200/50 dark:hover:bg-gray-700/50 transition-colors"
                    title="Check Status"
                  >
                    <RefreshCw className="h-3 w-3 text-gray-500" />
                  </button>
                )}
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
  );
}
