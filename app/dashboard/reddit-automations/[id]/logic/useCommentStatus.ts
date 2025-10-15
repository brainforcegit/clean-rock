import { useAction } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { toast } from "sonner";
import { useState } from "react";

export function useManualCheckCommentStatus() {
  const manualCheck = useAction(api.commentStatus.manualCheckCommentStatus);
  const [isChecking, setIsChecking] = useState(false);

  const checkStatus = async (
    table: "redditThreads" | "realtimeRedditPosts" | "diyRedditThreads" | "historicalRedditPosts",
    id: Id<"redditThreads"> | Id<"realtimeRedditPosts"> | Id<"diyRedditThreads"> | Id<"historicalRedditPosts">,
    userId: Id<"users">
  ) => {
    setIsChecking(true);
    try {
      const result = await manualCheck({
        table,
        id: id as string,
        userId,
      });

      if (result.success) {
        toast.success(`Status updated: ${result.status}`);
        return result;
      } else {
        toast.error("Failed to check status");
        return null;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to check status";
      toast.error(message);
      return null;
    } finally {
      setIsChecking(false);
    }
  };

  return {
    checkStatus,
    isChecking,
  };
}