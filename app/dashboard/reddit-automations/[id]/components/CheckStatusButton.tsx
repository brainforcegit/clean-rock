"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, AlertCircle } from "lucide-react";
import { useManualCheckCommentStatus } from "../logic/useCommentStatus";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

interface CheckStatusButtonProps {
  table: "redditThreads" | "realtimeRedditPosts" | "diyRedditThreads";
  id: Id<"redditThreads"> | Id<"realtimeRedditPosts"> | Id<"diyRedditThreads">;
  commentStatus?: string;
  orderId?: string;
  commentService?: "buyupvotes" | "crowdreply";
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  showLabel?: boolean;
}

export default function CheckStatusButton({
  table,
  id,
  commentStatus,
  orderId,
  commentService,
  variant = "outline",
  size = "sm",
  showLabel = true,
}: CheckStatusButtonProps) {
  const convexUser = useCurrentConvexUser();
  const { checkStatus, isChecking } = useManualCheckCommentStatus();

  const isBuyUpvotes = commentService === "buyupvotes";
  const showButton = commentStatus === "pending" && orderId && convexUser;

  // Show badge for ALL BuyUpvotes comments with orderId (regardless of status)
  const showBadge = isBuyUpvotes && orderId;

  // If nothing to show, return null
  if (!showButton && !showBadge) {
    return null;
  }

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering parent click handlers
    if (!convexUser) return;
    await checkStatus(table, id, convexUser._id);
  };

  return (
    <TooltipProvider>
      <div className="flex items-center gap-2">
        {showButton && (
          <Button
            variant={variant}
            size={size}
            onClick={handleClick}
            disabled={isChecking}
            className="gap-1"
          >
            <RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`} />
            {showLabel && <span>{isChecking ? "Checking..." : "Check Status"}</span>}
          </Button>
        )}

        {showBadge && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="outline" className="gap-1 cursor-help">
                <AlertCircle className="h-3 w-3" />
                <span className="text-xs">Limited Tracking</span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="text-sm">
                <strong>Note:</strong> Our Standard Network only reports basic completion status.
                Comments can be removed by moderators, automod, or community rules without notification.
                <br /><br />
                <strong>For advanced removal detection,</strong> use our Premium Network which provides real-time status updates including removals.
              </p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}