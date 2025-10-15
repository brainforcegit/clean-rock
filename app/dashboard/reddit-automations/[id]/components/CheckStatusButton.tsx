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
  table: "redditThreads" | "realtimeRedditPosts" | "diyRedditThreads" | "historicalRedditPosts";
  id: Id<"redditThreads"> | Id<"realtimeRedditPosts"> | Id<"diyRedditThreads"> | Id<"historicalRedditPosts">;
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

  // If nothing to show, return null
  if (!showButton) {
    return null;
  }

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering parent click handlers
    if (!convexUser) return;
    await checkStatus(table, id, convexUser._id);
  };

  return (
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
  );
}