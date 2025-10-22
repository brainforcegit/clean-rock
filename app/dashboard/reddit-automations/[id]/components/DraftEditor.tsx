"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Loader2,
  RefreshCw,
  Edit,
  Clock,
  Send,
  Crown,
  Save,
} from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useChargeAIReplyCredits,
  useRedditComments,
} from "../../logic/useRedditAutomations";
import { useAIReplyGeneration } from "../../hooks/useAIReplyGeneration";
import { useBuyUpvotesIntegration } from "../../hooks/useBuyUpvotesIntegration";
import { useCrowdReplyIntegration } from "../../hooks/useCrowdReplyIntegration";
import { toast } from "sonner";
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

interface DraftEditorProps {
  thread: Thread;
  businessContext?: {
    projectName: string;
    businessDescription: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
    }>;
  };
  testMode?: boolean;
  projectId?: string;
  dataType?: "serp" | "realtime" | "diy" | "historical";
  saveAIReplyHook: any;
  markAsRepliedHook: any;
  isModalContext?: boolean;
}

export function DraftEditor({
  thread,
  businessContext,
  testMode,
  projectId,
  dataType,
  saveAIReplyHook,
  markAsRepliedHook,
  isModalContext,
}: DraftEditorProps) {
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [draftText, setDraftText] = useState(thread.aiReply || "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmittingToBuyUpvotes, setIsSubmittingToBuyUpvotes] = useState(false);
  const [isSubmittingToCrowdReply, setIsSubmittingToCrowdReply] = useState(false);
  const [replyAsOP, setReplyAsOP] = useState(false); // Toggle for "Reply as OP"
  const { copyReplyToClipboard, generateAIReply } = useAIReplyGeneration();
  const { submitCommentToBuyUpvotes } = useBuyUpvotesIntegration();
  const { submitCommentToCrowdReply } = useCrowdReplyIntegration();
  const convexUser = useCurrentConvexUser();
  const chargeAIReplyCredits = useChargeAIReplyCredits();

  // Fetch SERP thread comments for AI generation context
  const serpComments = useRedditComments(
    dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
    convexUser?._id,
  );

  const handleMarkAsReplied = async () => {
    if (!convexUser) return;

    try {
      if (dataType === "realtime") {
        await markAsRepliedHook({
          postId: thread.id as Id<"realtimeRedditPosts">,
          userId: convexUser._id,
        });
      } else if (dataType === "diy") {
        await markAsRepliedHook({
          threadId: thread.id as Id<"diyRedditThreads">,
          userId: convexUser._id,
        });
      } else {
        await markAsRepliedHook({
          threadId: thread.id as Id<"redditThreads">,
          userId: convexUser._id,
        });
      }
    } catch (error) {
      console.error("Failed to mark as replied:", error);
      alert("Failed to update reply status. Please try again.");
    }
  };

  const handleGenerateAgain = async () => {
    if (!convexUser || !businessContext) {
      alert("Missing required data for AI generation");
      return;
    }

    setIsGenerating(true);

    try {
      // Charge credits if not in test mode
      const handleChargeCredits = async (creditsToCharge: number) => {
        if (testMode || creditsToCharge === 0) return;

        await chargeAIReplyCredits({
          userId: convexUser._id,
          creditsToCharge,
          testMode: testMode || false,
        });
      };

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
        // Save the AI reply to the database first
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
          // Update local state after successful save
          setDraftText(reply);
          thread.aiReply = reply;
        } catch (error) {
          console.error("Failed to save AI reply:", error);
          alert("Generated reply but failed to save. Please try again.");
        }
      }
    } catch (error) {
      console.error("Failed to generate AI reply:", error);
      alert("Failed to generate AI reply. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublish = async () => {
    console.log("handlePublish called with:", {
      convexUser: !!convexUser,
      threadUrl: thread.url,
      aiReply: thread.aiReply,
      dataType,
      threadId: thread.id,
    });

    if (!convexUser || !thread.url || !thread.aiReply) {
      toast.error("Missing Required Data", {
        description: "Please ensure you have an AI reply generated before posting",
      });
      return;
    }

    setIsSubmittingToBuyUpvotes(true);

    try {
      const requestData = {
        threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
        postId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
        diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
        historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
        userId: convexUser._id,
        redditUrl: thread.url,
        commentContent: thread.aiReply,
        dataType: dataType || "serp",
      };

      console.log("Submitting to BuyUpvotes with:", requestData);

      const result = await submitCommentToBuyUpvotes(requestData);

      if (result.success) {
        toast.success("Comment Submitted Successfully!", {
          description: `Your comment has been queued for publishing. Comments will appear within 24-48 hours.`,
          duration: 8000,
        });

        // Wait for the thread to be marked as replied before stopping the loader
        // The Convex action automatically marks it as replied, but we need to wait for UI refresh
        setTimeout(() => {
          setIsSubmittingToBuyUpvotes(false);
        }, 2000); // Give Convex time to update the database and refresh the UI
      } else {
        toast.error("Submission Failed", {
          description: "Failed to submit comment for publishing",
        });
        setIsSubmittingToBuyUpvotes(false);
      }
    } catch (error: any) {
      console.error("Failed to submit comment:", error);
      toast.error("Error", {
        description: "Try again in a while or contact support",
      });
      setIsSubmittingToBuyUpvotes(false);
    }
  };

  const handlePublishPremium = async () => {
    console.log("handlePublishPremium called with:", {
      convexUser: !!convexUser,
      threadUrl: thread.url,
      aiReply: thread.aiReply,
      dataType,
      threadId: thread.id,
      replyAsOP,
    });

    if (!convexUser || !thread.url || !thread.aiReply) {
      toast.error("Missing Required Data", {
        description: "Please ensure you have an AI reply generated before posting",
      });
      return;
    }

    setIsSubmittingToCrowdReply(true);

    try {
      const requestData: any = {
        threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
        postId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
        diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
        historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
        userId: convexUser._id,
        redditUrl: thread.url,
        commentContent: thread.aiReply,
        dataType: dataType || "serp",
      };

      // Add shouldAssignOP if toggle is enabled and thread was posted via CrowdReply
      if (replyAsOP && thread.crowdReplyPostTaskId) {
        requestData.shouldAssignOP = true;
      }

      console.log("Submitting to CrowdReply with:", requestData);

      const result = await submitCommentToCrowdReply(requestData);

      if (result.success) {
        const description = replyAsOP
          ? "Your comment will be posted from the same account as the original post. (1500 credits)"
          : "Your comment has been submitted for premium publishing. High-quality accounts will publish within 24-48 hours. (1500 credits)";

        toast.success("Premium Comment Task Submitted!", {
          description,
          duration: 8000,
        });

        // Wait for the thread to be marked as replied before stopping the loader
        setTimeout(() => {
          setIsSubmittingToCrowdReply(false);
        }, 2000);
      } else {
        toast.error("Submission Failed", {
          description: "Failed to submit comment for premium publishing",
        });
        setIsSubmittingToCrowdReply(false);
      }
    } catch (error: any) {
      console.error("Failed to submit premium comment:", error);
      toast.error("Submission Failed", {
        description: error.message || "Unknown error occurred while submitting premium comment",
      });
      setIsSubmittingToCrowdReply(false);
    }
  };

  if (!isEditingDraft) {
    return (
      <>
        <div
          className="text-xs text-gray-800 dark:text-gray-200 mt-3 whitespace-pre-wrap"
          dangerouslySetInnerHTML={{
            __html: (thread.aiReply || "")
              .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
              .replace(/\*(.*?)\*/g, "<em>$1</em>")
              .replace(/\n/g, "<br>"),
          }}
        />
        <div className="flex flex-col space-y-3">
          <div className="mt-3 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <Clock className="h-3 w-3 flex-shrink-0" />
            <span>Draft created recently</span>
          </div>

          {/* Reply as OP Toggle - only show for DIY posts created via CrowdReply */}
          {dataType === "diy" && thread.crowdReplyPostTaskId && (
            <div className="flex items-center gap-2 py-2 px-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <div className="flex items-center gap-2 flex-1">
                <Crown className="h-3.5 w-3.5 text-yellow-600 dark:text-yellow-400" />
                <Label htmlFor="reply-as-op" className="text-xs font-medium text-yellow-800 dark:text-yellow-300 cursor-pointer">
                  Reply as Original Poster
                </Label>
              </div>
              <Switch
                id="reply-as-op"
                checked={replyAsOP}
                onCheckedChange={setReplyAsOP}
                className="data-[state=checked]:bg-yellow-600"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded px-3 py-2 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition h-8"
              onClick={handleGenerateAgain}
              disabled={isGenerating || !businessContext}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  Generating...
                </>
              ) : testMode ? (
                <>
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Generate Again
                </>
              ) : (
                <>
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Generate Again (5 Credits)
                </>
              )}
            </Button>
            <Button
              variant="outline"
              className="border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded px-3 py-2 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition h-8"
              onClick={() => setIsEditingDraft(true)}
            >
              <Edit className="h-3 w-3 mr-1" />
              Edit Draft
            </Button>
            {/* Only show Premium button in modal context */}
            {isModalContext ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      className="rounded px-3 py-2 text-xs font-medium transition h-8 dark:text-black bg-gradient-to-b dark:from-indigo-50  from-indigo-50/50 to-indigo-100 border border-dashed border-indigo-300 hover:from-yellow-50 shadow-md hover:shadow-xl shadow-yellow-300/20"
                      onClick={handlePublishPremium}
                      disabled={isSubmittingToCrowdReply || !thread.url || !thread.aiReply}
                    >
                      {isSubmittingToCrowdReply ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          Posting...
                        </>
                      ) : (
                        <>
                          <Crown className="h-3 w-3 mr-1" />
                          Publish (Premium)
                        </>
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="text-left">
                    <p className="font-bold">Premium Publishing</p>
                    <ul className="list-disc list-inside text-xs">
                      <li>High karma accounts</li>
                      <li>70-90% stick rate</li>
                      <li>Cost: 1500 credits</li>
                    </ul>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="default"
                        className="flex items-center gap-1 rounded px-3 py-2 text-xs font-medium transition h-8"
                        onClick={handlePublish}
                        disabled={isSubmittingToBuyUpvotes || !thread.url || !thread.aiReply}
                      >
                        {isSubmittingToBuyUpvotes ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Posting...
                          </>
                        ) : (
                          <>
                            <Send className="h-3 w-3 mr-1" />
                            Publish (Standard)
                          </>
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="text-left">
                      <p className="font-bold">Standard Publishing</p>
                      <ul className="list-disc list-inside text-xs">
                        <li>Standard karma accounts</li>
                        <li>30-50% stick rate</li>
                        <li>Cost: 20 credits</li>
                      </ul>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        className="rounded px-3 py-2 text-xs font-medium transition h-8 dark:text-black bg-gradient-to-b dark:from-indigo-50  from-indigo-50/50 to-indigo-100 border border-dashed border-indigo-300 hover:from-yellow-50 shadow-md hover:shadow-xl shadow-yellow-300/20"
                        onClick={handlePublishPremium}
                        disabled={isSubmittingToCrowdReply || !thread.url || !thread.aiReply}
                      >
                        {isSubmittingToCrowdReply ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Posting...
                          </>
                        ) : (
                          <>
                            <Crown className="h-3 w-3 mr-1" />
                            Publish (Premium)
                          </>
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="text-left">
                      <p className="font-bold">Premium Publishing</p>
                      <ul className="list-disc list-inside text-xs">
                        <li>High karma accounts</li>
                        <li>70-90% stick rate</li>
                        <li>Cost: 1500 credits</li>
                      </ul>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="mt-2">
      <Textarea
        value={draftText}
        onChange={(e) => setDraftText(e.target.value)}
        className="min-h-[60px] w-full border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500 bg-white dark:bg-gray-800"
        placeholder="Edit your draft response..."
      />
      <div className="flex gap-2 mt-2">
        <Button
          variant="outline"
          className="border-gray-300 text-gray-600 rounded px-3 py-2 text-xs font-medium hover:bg-gray-50 transition h-8"
          onClick={() => {
            setDraftText(thread.aiReply || "");
            setIsEditingDraft(false);
          }}
        >
          Cancel
        </Button>
        <Button
          className="bg-green-600 hover:bg-green-700 text-white rounded px-3 py-2 text-xs font-semibold transition h-8"
          onClick={async () => {
            if (!convexUser || isSaving) return;

            setIsSaving(true);
            try {
              // Save the edited draft back to the AI reply field
              if (dataType === "realtime") {
                await saveAIReplyHook({
                  userId: convexUser._id,
                  dataType: "realtime",
                  realtimePostId: thread.id as Id<"realtimeRedditPosts">,
                  aiReply: draftText,
                });
              } else if (dataType === "diy") {
                await saveAIReplyHook({
                  userId: convexUser._id,
                  dataType: "diy",
                  diyThreadId: thread.id as Id<"diyRedditThreads">,
                  aiReply: draftText,
                });
              } else if (dataType === "historical") {
                await saveAIReplyHook({
                  userId: convexUser._id,
                  postId: thread.id as Id<"historicalRedditPosts">,
                  aiReply: draftText,
                });
              } else {
                await saveAIReplyHook({
                  userId: convexUser._id,
                  dataType: "serp",
                  threadId: thread.id as Id<"redditThreads">,
                  aiReply: draftText,
                });
              }
              // Update the thread's aiReply in local state
              thread.aiReply = draftText;
              setIsEditingDraft(false);
            } catch (error) {
              console.error("Failed to save edited draft:", error);
              alert("Failed to save changes. Please try again.");
            } finally {
              setIsSaving(false);
            }
          }}
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-3 w-3 mr-1" />
              Save Draft
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
