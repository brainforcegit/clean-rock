"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useUpdateBusinessDescription,
  useChargeAIReplyCredits,
  useRedditComments,
} from "../../logic/useRedditAutomations";
import { useAIReplyGeneration } from "../../hooks/useAIReplyGeneration";
import BusinessDescriptionModal from "../../components/BusinessDescriptionModal";
import { Id } from "../../../../../convex/_generated/dataModel";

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

interface ReplyToggleUIProps {
  thread: Thread;
  businessContext: any;
  testMode?: boolean;
  projectId?: Id<"redditAutomationProjects">;
  dataType?: "serp" | "realtime" | "diy" | "historical";
  saveAIReplyHook: any;
}

export function ReplyToggleUI({
  thread,
  businessContext,
  testMode,
  projectId,
  dataType,
  saveAIReplyHook,
}: ReplyToggleUIProps) {
  const [isAddingReply, setIsAddingReply] = useState(false);
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const { generateAIReply, copyReplyToClipboard, isGenerating } =
    useAIReplyGeneration();
  const convexUser = useCurrentConvexUser();
  const updateBusinessDescription = useUpdateBusinessDescription();
  const chargeAIReplyCredits = useChargeAIReplyCredits();

  // Fetch SERP thread comments for AI generation context
  const serpComments = useRedditComments(
    dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
    convexUser?._id,
  );

  const handleGenerateAIReply = async () => {
    if (!convexUser) {
      alert("Please ensure you are logged in.");
      return;
    }

    if (!businessContext) {
      alert(
        "Business context not available. Please ensure project data is loaded.",
      );
      return;
    }

    // Check if business description is missing or empty
    if (
      !businessContext.businessDescription ||
      businessContext.businessDescription.trim() === ""
    ) {
      setShowBusinessModal(true);
      return;
    }

    const handleChargeCredits = async (
      creditsToCharge: number,
      testMode?: boolean,
    ) => {
      await chargeAIReplyCredits({
        userId: convexUser._id,
        creditsToCharge,
        testMode,
      });
    };

    try {
      const reply = await generateAIReply({
        thread,
        comments:
          dataType === "realtime" || dataType === "diy" || dataType === "historical"
            ? (thread.sampleComments || []).map((c, i) => ({
                id: `${thread.id}-sample-${i}`,
                author: c.author,
                content: c.body,
                upvotes: c.score,
                timeAgo: "",
              }))
            : (serpComments || []).map((c, i) => ({
                id: c._id,
                author: c.author,
                content: c.body,
                upvotes: c.score,
                timeAgo: "",
              })),
        businessContext,
        testMode: testMode || false,
        userId: convexUser._id,
        chargeCredits: handleChargeCredits,
      });

      if (reply) {
        try {
          if (dataType === "realtime") {
            await saveAIReplyHook({
              userId: convexUser._id,
              dataType: "realtime",
              realtimePostId: thread.id as Id<"realtimeRedditPosts">,
              aiReply: reply,
            });
          } else if (dataType === "diy") {
            await saveAIReplyHook({
              userId: convexUser._id,
              dataType: "diy",
              diyThreadId: thread.id as Id<"diyRedditThreads">,
              aiReply: reply,
            });
          } else if (dataType === "historical") {
            await saveAIReplyHook({
              userId: convexUser._id,
              postId: thread.id as Id<"historicalRedditPosts">,
              aiReply: reply,
            });
          } else {
            await saveAIReplyHook({
              userId: convexUser._id,
              dataType: "serp",
              threadId: thread.id as Id<"redditThreads">,
              aiReply: reply,
            });
          }
          // Update local thread state immediately
          thread.aiReply = reply;
        } catch (error) {
          console.error("Failed to save AI reply:", error);
          alert("Failed to save AI reply. Please try again.");
        }
      }
    } catch (error) {
      console.error("Failed to generate AI reply:", error);
      alert("Failed to generate AI reply. Please try again.");
    }
  };

  const handleSaveBusinessDescription = async (data: { description: string; customWritingInstructions: string | undefined }) => {
    if (!convexUser || !projectId) {
      throw new Error("Missing required data");
    }

    await updateBusinessDescription({
      projectId,
      userId: convexUser._id,
      description: data.description,
      customWritingInstructions: data.customWritingInstructions,
    });

    // Update local business context
    if (businessContext) {
      businessContext.businessDescription = data.description;
      businessContext.customWritingInstructions = data.customWritingInstructions;
    }

    // After saving description, automatically trigger AI generation
    setShowBusinessModal(false);
    setTimeout(() => {
      handleGenerateAIReply();
    }, 100); // Small delay to ensure UI state is updated
  };

  return (
    <>
      <div className="mt-5">
        <div className="flex gap-2">
          <Button
            variant="default"
            size="sm"
            className="h-8"
            disabled={
              isAddingReply || isGenerating || thread.aiReply !== undefined
            }
            onClick={handleGenerateAIReply}
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                Generating...
              </>
            ) : testMode ? (
              <>
                <Sparkles className="h-3 w-3 mr-2" />
                Generate Reply with AI
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3 mr-2" />
                Generate Reply with AI (5 Credits)
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Business Description Modal */}
      <BusinessDescriptionModal
        isOpen={showBusinessModal}
        onClose={() => setShowBusinessModal(false)}
        onSave={handleSaveBusinessDescription}
        projectName={businessContext?.projectName || "Project"}
        initialDescription={businessContext?.businessDescription || ""}
        initialCustomWritingInstructions={businessContext?.customWritingInstructions || ""}
      />
    </>
  );
}
