"use client";

import React, { useState, useEffect } from "react";
// Removed shadCN cards for custom divs
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAction, useQuery, useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { isCommentMatchingReply } from "../utils/smartReplyDetection";
import { UpvoteBoostDialog, type UpvoteBoostConfig } from "./UpvoteBoostDialog";
import { useUpvoteBoost } from "../hooks/useUpvoteBoost";
import { isPlanTier } from "@/utils/subscriptionUtils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  ExternalLink,
  Copy,
  Loader2,
  CheckCircle,
  Circle,
  RefreshCw,
  Sparkles,
  Clock,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  MessageSquare,
  Archive,
  ArchiveRestore,
  ChevronDown,
  Send,
  Crown,
  Edit,
  Save,
  Hash,
  Trophy,
  Eye,
  ArrowUp,
  ArrowDown,
  ArrowBigUp,
  ArrowBigDown,
  Zap,
  RotateCcw,
  FileEdit,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { extractConvexError } from "@/lib/convex-error-utils";
import { useAIReplyGeneration } from "../../hooks/useAIReplyGeneration";
import { useBuyUpvotesIntegration } from "../../hooks/useBuyUpvotesIntegration";
import { useCrowdReplyIntegration } from "../../hooks/useCrowdReplyIntegration";
import {
  useSubmitCommentReplyToCrowdReply,
  useSubmitCommentReplyToBuyUpvotes,
  useManualCheckCommentReplyStatus,
} from "../../hooks/useCommentReplyIntegration";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useSaveAIReply,
  useMarkAsReplied,
  useRescanProject,
  useUpdateBusinessDescription,
  useChargeAIReplyCredits,
  useToggleThreadArchive,
  useRedditComments,
} from "../../logic/useRedditAutomations";
import {
  useSaveRealtimeAIReply,
  useMarkRealtimeAsReplied,
  useToggleRealtimePostArchive,
} from "../../logic/useRealtimeRedditMonitors";
import {
  useSaveDiyAIReply,
  useMarkDiyAsReplied,
  useToggleDiyThreadArchive,
} from "../../logic/useDiyThreads";
import {
  useSaveHistoricalPostAIReply,
  useToggleHistoricalPostArchive,
} from "../../logic/useHistoricalRedditScans";
import BusinessDescriptionModal from "../../components/BusinessDescriptionModal";
import { Id } from "../../../../../convex/_generated/dataModel";
import RescanConfirmationModal from "./RescanConfirmationModal";
import BulkGenerateModal from "./BulkGenerateModal";
import CheckStatusButton from "./CheckStatusButton";
import { ReplyToggleUI } from "./ReplyToggleUI";
import { DraftEditor } from "./DraftEditor";
import { ThreadUpgradeModal } from "./ThreadUpgradeModal";
import { ThreadStatusDisplays } from "./ThreadStatusDisplays";
import { ThreadCardMainUI } from "./ThreadCardMainUI";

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
  redditCreatedUtc?: number; // Original Reddit timestamp for accurate sorting
  sampleComments?: { author: string; body: string; score: number }[];
  commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
  orderId?: string;
  commentService?: "buyupvotes" | "crowdreply";
  crowdReplyTaskData?: any; // Full CrowdReply API response with rank/score data
  crowdReplyPostTaskId?: string;
  // Reddit monitoring fields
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

type BoostTarget =
  | {
      kind: "comment";
      redditId: string;
      url: string;
      currentUpvotes: number;
      upvotesNeeded: number;
      isEasyTakeOver: boolean;
    }
  | {
      kind: "post";
      diyThreadId: string;
      crowdReplyPostTaskId: string;
      url: string;
      currentUpvotes: number;
      defaultQuantity?: number;
      redditId?: string;
    };

interface RedditThreadsGridProps {
  threads: Thread[];
  totalCount?: number; // optional total results available (e.g., realtime sum)
  businessContext?: {
    projectName: string;
    businessDescription: string;
    customWritingInstructions?: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
    }>;
  };
  testMode?: boolean;
  showTrafficSort?: boolean; // Whether to show traffic sorting option
  dataType?: "serp" | "realtime" | "diy" | "historical"; // Type of data for proper mutation handling
  project?: {
    _id: string;
    name: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      source?: "original" | "openrouter";
    }>;
    testMode?: boolean;
  };
}

// Removed getThreadInitials function since we no longer use circular avatars

// Function to format date (same as GBP)
function formatDate(date: string) {
  if (!date) return "";
  return new Date(date).toLocaleDateString();
}

// Function to get SERP position display (similar to star rating)
const SerpPosition = ({ ranking }: { ranking?: number }) => (
  <div className="flex items-center">
    <Badge
      variant="outline"
      className="text-xs h-5 px-2 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-700"
    >
      SERP #{ranking}
    </Badge>
  </div>
);

// Function to get reply status (similar to GBP review status)
const getReplyStatus = (thread: Thread) => {
  if (thread.isReplied)
    return { text: "Replied", color: "green", icon: "check" };
  if (thread.aiReply)
    return { text: "Draft Ready", color: "purple", icon: "edit" };
  return null;
};

interface ThreadCardProps {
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
  dataType?: "serp" | "realtime" | "diy" | "historical";
  project?: {
    _id: string;
    name: string;
    description?: string;
    keywords?: Array<{
      keyword: string;
      searchVolume: number;
    }>;
    testMode?: boolean;
  };
}

function ThreadCard({
  thread,
  businessContext,
  testMode,
  dataType = "serp",
  project,
  saveAIReplyHook,
  markAsRepliedHook,
  toggleArchiveHook,
}: ThreadCardProps & {
  saveAIReplyHook: any;
  markAsRepliedHook: any;
  toggleArchiveHook: any;
}) {
  const [isArchiving, setIsArchiving] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isFetchingComments, setIsFetchingComments] = useState(false);
  const [showMyCommentsOnly, setShowMyCommentsOnly] = useState(false);
  const [commentReplies, setCommentReplies] = useState<Record<string, {
    aiReply: string;
    isEditing: boolean;
    isGenerating: boolean;
    isSubmitting: boolean;
    isCheckingStatus?: boolean;
    replyAsOP?: boolean; // Toggle for "Reply as OP" (for DIY posts)
    replyAsCommenter?: boolean; // Toggle for "Reply as Comment Poster" (for our CrowdReply comments)
    commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
    orderId?: string;
    commentService?: "crowdreply" | "buyupvotes";
    // Reddit monitoring fields
    submittedCommentText?: string;
    redditCommentId?: string;
    currentScore?: number;
    removalHistory?: Array<{
      removedAt: number;
      commentText: string;
      orderId?: string;
      commentService?: string;
    }>;
  }>>({});

  // Upvote Boost Dialog State
  const [showUpvoteBoostDialog, setShowUpvoteBoostDialog] = useState(false);
  const [boostTarget, setBoostTarget] = useState<BoostTarget | null>(null);

  // Submit Another Comment Loading State
  const [isRegeneratingComment, setIsRegeneratingComment] = useState(false);

  const convexUser = useCurrentConvexUser();
  const { generateAIReply } = useAIReplyGeneration();
  const { submitCommentToCrowdReply } = useCrowdReplyIntegration();
  const { submitReply: submitCommentReplyToCrowdReply } = useSubmitCommentReplyToCrowdReply();
  const { submitReply: submitCommentReplyToBuyUpvotes } = useSubmitCommentReplyToBuyUpvotes();
  const { manualCheck: manualCheckCommentReplyStatus } = useManualCheckCommentReplyStatus();
  const chargeAIReplyCredits = useChargeAIReplyCredits();

  // Upvote Boost Hook
  const { isSubmitting: isSubmittingBoost, handleSubmitBoost, handleCheckStatus: handleCheckUpvoteStatus } = useUpvoteBoost({
    userId: convexUser?._id,
    projectId: (thread as any)?.projectId || project?._id,
    testMode,
  });

  // Check if user has access to view all comments (Scale or Enterprise tier only)
  const hasCommentsAccess = isPlanTier(convexUser?.subscriptionTier, "Scale") || isPlanTier(convexUser?.subscriptionTier, "Enterprise");

  // UNIFIED: Fetch comments from database when modal is opened (works for all 4 tabs)
  const threadComments = useQuery(
    api.redditAutomations.getCommentsUnified,
    showDetailsModal && hasCommentsAccess && convexUser
      ? {
          userId: convexUser._id,
          dataType: dataType as "serp" | "realtime" | "diy" | "historical",
          threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
          realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
          diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
          historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
        }
      : "skip"
  );

  // Fetch existing comment replies
  const savedCommentReplies = useQuery(
    api.redditAutomations.getCommentReplies,
    showDetailsModal && convexUser
      ? {
          userId: convexUser._id,
          dataType: dataType as "serp" | "realtime" | "diy" | "historical",
          threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
          realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
          diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
          historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
        }
      : "skip"
  );

  // Fetch upvote orders for thread-level comment
  const threadRedditId = (thread as any)?.redditId;
  const threadUpvoteOrders = useQuery(
    api.upvoteOrders.getUpvoteOrdersForComment,
    convexUser && threadRedditId
      ? {
          userId: convexUser._id,
          redditCommentId: threadRedditId,
        }
      : "skip"
  );
  const hasThreadBoostOrders = !!(threadUpvoteOrders && threadUpvoteOrders.length > 0);
  const hasPendingThreadBoost = !!(threadUpvoteOrders && threadUpvoteOrders.some((order) => order.status === "pending"));

  // Fetch ALL upvote orders for comments in this thread (for View All Comments modal)
  // Extract all comment Reddit IDs from threadComments
  const commentRedditIds = React.useMemo(() => {
    if (!threadComments) return [];
    return threadComments.map((c: any) => c.redditId).filter(Boolean);
  }, [threadComments]);

  const allThreadUpvoteOrders = useQuery(
    api.upvoteOrders.getUpvoteOrdersForComments,
    showDetailsModal && convexUser && commentRedditIds.length > 0
      ? {
          userId: convexUser._id,
          redditCommentIds: commentRedditIds,
        }
      : "skip"
  );

  // Create a map of comment Reddit IDs to their upvote orders for easy lookup
  const commentUpvoteOrdersMap = React.useMemo(() => {
    if (!allThreadUpvoteOrders) return {};

    const map: Record<string, typeof allThreadUpvoteOrders> = {};
    allThreadUpvoteOrders.forEach((order) => {
      if (!map[order.redditCommentId]) {
        map[order.redditCommentId] = [];
      }
      map[order.redditCommentId].push(order);
    });
    return map;
  }, [allThreadUpvoteOrders]);

  const fetchAllCommentsUnified = useAction(api.redditAutomations.fetchAllCommentsUnified);
  const saveCommentReply = useMutation(api.redditAutomations.saveCommentReply);
  const updateCommentReplySubmission = useMutation(api.redditAutomations.updateCommentReplySubmission);
  const resetCommentState = useMutation(api.redditAutomations.resetCommentState);

  // Load saved replies into local state when they're fetched
  useEffect(() => {
    if (savedCommentReplies && threadComments) {
      console.log("Loading saved comment replies:", savedCommentReplies);
      console.log("Thread comments:", threadComments);

      const repliesMap: Record<string, {
        aiReply: string;
        isEditing: boolean;
        isGenerating: boolean;
        isSubmitting: boolean;
        isCheckingStatus?: boolean;
        commentStatus?: "pending" | "published" | "removed" | "failed" | "cancelled";
        orderId?: string;
        commentService?: "crowdreply" | "buyupvotes";
      }> = {};

      savedCommentReplies.forEach((reply) => {
        // Find the comment by matching Reddit ID (not Convex _id, since comments get recreated on fetch)
        const comment = threadComments.find((c: any) => c.redditId === reply.parentCommentRedditId);
        console.log("Matching reply to comment:", {
          replyRedditId: reply.parentCommentRedditId,
          foundComment: !!comment,
          commentId: comment?._id
        });
        if (comment) {
          repliesMap[comment._id] = {
            aiReply: reply.replyContent,
            isEditing: false,
            isGenerating: false,
            isSubmitting: reply.commentStatus === "pending",
            commentStatus: reply.commentStatus,
            orderId: reply.orderId,
            commentService: reply.commentService,
          };
        }
      });

      console.log("Final replies map:", repliesMap);
      setCommentReplies(repliesMap);
    }
  }, [savedCommentReplies, threadComments]);

  const handleSeeAllComments = async () => {
    if (!hasCommentsAccess) {
      setShowUpgradeModal(true);
      return;
    }

    setShowDetailsModal(true);

    // UNIFIED: Fetch all comments from Reddit API for ALL 3 tabs
    if (convexUser) {
      setIsFetchingComments(true);
      try {
        const result = await fetchAllCommentsUnified({
          userId: convexUser._id,
          dataType: dataType as "serp" | "realtime" | "diy" | "historical",
          threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
          realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
          diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
          historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
        });

        toast.success(`Loaded ${result.commentCount} comments from Reddit`);
      } catch (error) {
        console.error("Failed to fetch all comments:", error);
        toast.error("Failed to load comments from Reddit");
      } finally {
        setIsFetchingComments(false);
      }
    }
  };

  const handleChargeCredits = async (amount: number) => {
    if (!convexUser || testMode) return;

    try {
      await chargeAIReplyCredits({
        userId: convexUser._id,
        creditsToCharge: amount,
      });
    } catch (error) {
      console.error("Failed to charge credits:", error);
      throw error;
    }
  };

  // Helper function to build Reddit comment URL
  const buildCommentUrl = (threadUrl: string | undefined, commentId: string): string => {
    if (!threadUrl) return '';

    // Extract subreddit and thread ID from thread URL
    // Format: https://www.reddit.com/r/SUBREDDIT/comments/THREAD_ID/title_slug/
    const match = threadUrl.match(/\/r\/([^\/]+)\/comments\/([^\/]+)/);
    if (!match) return threadUrl; // Fallback to original URL

    const [, subreddit, threadId] = match;
    // Build comment URL: https://www.reddit.com/r/SUBREDDIT/comments/THREAD_ID/comment/COMMENT_ID/
    return `https://www.reddit.com/r/${subreddit}/comments/${threadId}/comment/${commentId}/`;
  };

  const handleOpenBoostDialog = (comment: any, upvoteGap: number, isEasyTakeOver: boolean) => {
    setBoostTarget({
      kind: "comment",
      redditId: comment.redditId,
      url: buildCommentUrl(thread.url, comment.redditId),
      currentUpvotes: comment.score || 0,
      upvotesNeeded: upvoteGap,
      isEasyTakeOver,
    });
    setShowUpvoteBoostDialog(true);
  };

  const handleSubmitUpvoteBoost = async (config: UpvoteBoostConfig) => {
    if (!boostTarget) return;

    if (boostTarget.kind === "comment") {
      const result = await handleSubmitBoost({
        targetType: "thread_comment",
        dataType: dataType || "serp",
        threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
        realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
        diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
        redditCommentUrl: boostTarget.url,
        redditCommentId: boostTarget.redditId,
        config,
      });

      if (result) {
        setShowUpvoteBoostDialog(false);
        setBoostTarget(null);
      }
      return;
    }

    if (dataType !== "diy") {
      toast.error("Post boosting is only available on DIY posts");
      return;
    }

    if (!boostTarget.crowdReplyPostTaskId) {
      toast.error("Post task not ready for boosting yet");
      return;
    }

    const result = await handleSubmitBoost({
      targetType: "diy_post",
      dataType: "diy_posts",
      diyThreadId: thread.id as Id<"diyRedditThreads">,
      crowdReplyPostTaskId: boostTarget.crowdReplyPostTaskId as Id<"crowdReplyPostTasks">,
      redditCommentUrl: boostTarget.url,
      redditCommentId: boostTarget.redditId ?? thread.redditId ?? boostTarget.url,
      config,
    });

    if (result) {
      setShowUpvoteBoostDialog(false);
      setBoostTarget(null);
    }
  };

  const handleGenerateCommentReply = async (comment: any) => {
    if (!convexUser || !businessContext) return;

    setCommentReplies(prev => ({
      ...prev,
      [comment._id]: { ...prev[comment._id], isGenerating: true, aiReply: prev[comment._id]?.aiReply || '' }
    }));

    try {
      // Build parent chain for nested comments
      const parentChain: any[] = [];
      if (comment.depth > 0 && threadComments) {
        let currentComment = comment;
        while (currentComment.depth > 0 && currentComment.parentId) {
          const cleanParentId = currentComment.parentId.replace(/^t1_/, '');
          const parentComment = threadComments.find((c: any) => c.redditId === cleanParentId);
          if (parentComment) {
            parentChain.unshift({
              id: parentComment._id,
              author: parentComment.author,
              content: parentComment.body,
              upvotes: parentComment.score,
              timeAgo: "",
              redditId: parentComment.redditId,
            });
            currentComment = parentComment;
          } else {
            break;
          }
        }
      }

      // Get sibling comments (other replies to the same parent)
      const siblingComments = threadComments
        ? threadComments
            .filter((c: any) => {
              if (c._id === comment._id) return false; // Exclude target comment
              const cleanParentId = c.parentId?.replace(/^t1_/, '');
              const targetParentId = comment.parentId?.replace(/^t1_/, '');
              return cleanParentId === targetParentId;
            })
            .slice(0, 3) // Limit to 3 siblings for context
            .map((c: any) => ({
              id: c._id,
              author: c.author,
              content: c.body,
              upvotes: c.score,
              timeAgo: "",
              redditId: c.redditId,
            }))
        : [];

      // Generate AI reply with full context
      const reply = await generateAIReply({
        thread: {
          id: thread.id,
          title: thread.title,
          content: thread.content || "",
          subreddit: thread.subreddit,
          author: thread.author,
          url: thread.url || "",
          timeAgo: thread.timeAgo,
          upvotes: thread.upvotes,
          comments: thread.comments,
        },
        comments: siblingComments,
        businessContext,
        testMode: testMode || false,
        userId: convexUser._id,
        chargeCredits: handleChargeCredits,
        isCommentReply: true,
        targetComment: {
          id: comment._id,
          author: comment.author,
          content: comment.body,
          upvotes: comment.score,
          timeAgo: "",
          redditId: comment.redditId,
        },
        parentChain: parentChain,
      });

      if (reply) {
        setCommentReplies(prev => ({
          ...prev,
          [comment._id]: { aiReply: reply, isEditing: false, isGenerating: false, isSubmitting: false }
        }));

        // Save reply to database
        try {
          if (!project?._id) {
            console.error("Project ID is undefined, cannot save comment reply");
            toast.error("Failed to save reply - missing project information");
            return;
          }

          console.log("Saving comment reply to database:", {
            commentId: comment._id,
            projectId: project._id,
            dataType,
          });

          await saveCommentReply({
            userId: convexUser._id,
            projectId: project._id as Id<"redditAutomationProjects">,
            dataType: dataType as "serp" | "realtime" | "diy" | "historical",
            threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
            realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
            diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
            historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
            parentCommentId: comment._id,
            parentCommentRedditId: comment.redditId,
            parentCommentUrl: buildCommentUrl(thread.url, comment.redditId),
            replyContent: reply,
            wasAiGenerated: true,
          });

          console.log("Comment reply saved successfully");
        } catch (error) {
          console.error("Failed to save comment reply:", error);
          toast.error("Failed to save reply to database");
        }

        toast.success("AI reply generated successfully!");
      }
    } catch (error) {
      console.error("Failed to generate AI reply:", error);
      toast.error("Failed to generate AI reply. Please try again.");
      setCommentReplies(prev => ({
        ...prev,
        [comment._id]: { ...prev[comment._id], isGenerating: false }
      }));
    }
  };

  const handleSubmitCommentReply = async (comment: any, network: "standard" | "premium") => {
    if (!convexUser || !commentReplies[comment._id]?.aiReply) {
      toast.error("Missing Required Data", {
        description: "Please ensure you have an AI reply generated before posting",
      });
      return;
    }

    // Find the saved comment reply record by Reddit ID (not Convex ID, since comments get recreated on fetch)
    const savedReply = savedCommentReplies?.find(
      (r: any) => r.parentCommentRedditId === comment.redditId
    );

    if (!savedReply) {
      toast.error("Reply record not found");
      return;
    }

    // Update local state immediately to show pending status
    setCommentReplies(prev => ({
      ...prev,
      [comment._id]: { 
        ...prev[comment._id], 
        isSubmitting: true,
        commentStatus: "pending", // Set status immediately
        commentService: network === "premium" ? "crowdreply" : "buyupvotes"
      }
    }));

    try {
      // Build comment URL using helper function
      const commentUrl = buildCommentUrl(thread.url, comment.redditId);

      if (network === "premium") {
        // CrowdReply - 1500 credits
        // Build request with appropriate parameter based on toggle state
        const requestData: any = {
          userId: convexUser._id,
          commentReplyId: savedReply._id,
          parentCommentUrl: commentUrl,
          replyContent: commentReplies[comment._id].aiReply,
        };

        // Add appropriate parameter (only one can be set)
        // Priority: shouldAssignOP > shouldAssignOriginalCommenter
        if (commentReplies[comment._id].replyAsOP) {
          requestData.shouldAssignOP = true;
        } else if (commentReplies[comment._id].replyAsCommenter) {
          requestData.shouldAssignOriginalCommenter = true;
        }

        const result = await submitCommentReplyToCrowdReply(requestData);

        if (result.success) {
          setCommentReplies(prev => ({
            ...prev,
            [comment._id]: {
              ...prev[comment._id],
              isSubmitting: false,
              commentStatus: "pending",
              orderId: result.taskId,
              commentService: "crowdreply",
            }
          }));

          // Contextual toast message based on which toggle was used
          let description = "High-karma accounts will post within 24-48 hours. (1500 credits)";
          if (commentReplies[comment._id].replyAsOP) {
            description = "Reply will be posted from the same account as the original post. Maintains OP continuity. (1500 credits)";
          } else if (commentReplies[comment._id].replyAsCommenter) {
            description = "Reply will be posted from the same account as your earlier comment. Builds conversation continuity. (1500 credits)";
          }

          toast.success("Premium Reply Submitted!", {
            description,
            duration: 8000,
          });
        }
      } else {
        // BuyUpvotes - 20 credits
        const result = await submitCommentReplyToBuyUpvotes({
          userId: convexUser._id,
          commentReplyId: savedReply._id,
          parentCommentUrl: commentUrl,
          replyContent: commentReplies[comment._id].aiReply,
        });

        if (result.success) {
          setCommentReplies(prev => ({
            ...prev,
            [comment._id]: {
              ...prev[comment._id],
              isSubmitting: false,
              commentStatus: "pending",
              orderId: result.orderNumber,
              commentService: "buyupvotes",
            }
          }));

          toast.success("Standard Reply Submitted!", {
            description: "Reply posted within hours. Limited tracking. (20 credits)",
            duration: 8000,
          });
        }
      }
    } catch (error: any) {
      toast.error("Submission Failed", { description: extractConvexError(error) });
      setCommentReplies(prev => ({
        ...prev,
        [comment._id]: {
          ...prev[comment._id],
          isSubmitting: false,
          commentStatus: undefined // Clear status on error
        }
      }));
    }
  };

  const handleCheckCommentReplyStatus = async (comment: any) => {
    if (!convexUser) return;

    // Find by Reddit ID (not Convex ID, since comments get recreated on fetch)
    const savedReply = savedCommentReplies?.find(
      (r: any) => r.parentCommentRedditId === comment.redditId
    );

    if (!savedReply) {
      toast.error("Reply not found");
      return;
    }

    // Set checking status to show spinner
    setCommentReplies(prev => ({
      ...prev,
      [comment._id]: { ...prev[comment._id], isCheckingStatus: true }
    }));

    try {
      await manualCheckCommentReplyStatus({
        commentReplyId: savedReply._id,
        userId: convexUser._id,
      });

      toast.success("Status check initiated", {
        description: "Refreshing status...",
      });
    } catch (error: any) {
      toast.error("Status check failed", {
        description: extractConvexError(error),
      });
    } finally {
      // Clear checking status
      setCommentReplies(prev => ({
        ...prev,
        [comment._id]: { ...prev[comment._id], isCheckingStatus: false }
      }));
    }
  };

  const handleSaveEditedCommentReply = async (comment: any) => {
    if (!convexUser || !project?._id) {
      toast.error("Missing required data");
      return;
    }

    const editedContent = commentReplies[comment._id]?.aiReply;
    if (!editedContent) {
      toast.error("No content to save");
      return;
    }

    try {
      await saveCommentReply({
        userId: convexUser._id,
        projectId: project._id as Id<"redditAutomationProjects">,
        dataType: dataType as "serp" | "realtime" | "diy" | "historical",
        threadId: dataType === "serp" ? (thread.id as Id<"redditThreads">) : undefined,
        realtimePostId: dataType === "realtime" ? (thread.id as Id<"realtimeRedditPosts">) : undefined,
        diyThreadId: dataType === "diy" ? (thread.id as Id<"diyRedditThreads">) : undefined,
        historicalPostId: dataType === "historical" ? (thread.id as Id<"historicalRedditPosts">) : undefined,
        parentCommentId: comment._id,
        parentCommentRedditId: comment.redditId,
        parentCommentUrl: buildCommentUrl(thread.url, comment.redditId),
        replyContent: editedContent,
        wasAiGenerated: true,
      });

      setCommentReplies(prev => ({
        ...prev,
        [comment._id]: { ...prev[comment._id], isEditing: false }
      }));

      toast.success("Reply saved successfully!");
    } catch (error: any) {
      console.error("Failed to save edited reply:", error);
      toast.error("Failed to save reply", {
        description: extractConvexError(error),
      });
    }
  };

  const handleToggleArchive = async () => {
    if (!convexUser || isArchiving) return;

    setIsArchiving(true);
    try {
      if (dataType === "realtime") {
        await toggleArchiveHook({
          postId: thread.id as Id<"realtimeRedditPosts">,
          userId: convexUser._id,
        });
      } else if (dataType === "diy") {
        await toggleArchiveHook({
          threadId: thread.id as Id<"diyRedditThreads">,
          userId: convexUser._id,
          isArchived: !thread.isArchivedByUser,
        });
      } else {
        await toggleArchiveHook({
          threadId: thread.id as Id<"redditThreads">,
          userId: convexUser._id,
          isArchived: !thread.isArchivedByUser,
        });
      }
    } catch (error) {
      console.error("Failed to toggle thread archive:", error);
      alert("Failed to archive thread. Please try again.");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleBoostOwnPost = () => {
    if (dataType !== "diy") {
      return;
    }

    if (!thread.crowdReplyPostTaskId) {
      toast.error("Post task not found for boosting yet");
      return;
    }

    if (!thread.url) {
      toast.error("Published Reddit URL missing");
      return;
    }

    setBoostTarget({
      kind: "post",
      diyThreadId: thread.id,
      crowdReplyPostTaskId: thread.crowdReplyPostTaskId,
      url: thread.url,
      currentUpvotes: typeof thread.upvotes === "number" ? thread.upvotes : thread.currentScore ?? 0,
      defaultQuantity: Math.max((thread.currentScore ?? thread.upvotes ?? 0) + 10, 25),
      redditId: thread.redditId,
    });
    setShowUpvoteBoostDialog(true);
  };
  return (
    <>
      <ThreadCardMainUI
        thread={thread}
        dataType={dataType}
        businessContext={businessContext}
        testMode={testMode}
        project={project}
        threadUpvoteOrders={threadUpvoteOrders}
        hasCommentsAccess={hasCommentsAccess}
        hasPendingThreadBoost={hasPendingThreadBoost}
        hasThreadBoostOrders={hasThreadBoostOrders}
        isArchiving={isArchiving}
        convexUser={convexUser}
        saveAIReplyHook={saveAIReplyHook}
        markAsRepliedHook={markAsRepliedHook}
        generateAIReply={generateAIReply}
        onToggleArchive={handleToggleArchive}
        onSeeAllComments={handleSeeAllComments}
        onBoostOwnPost={handleBoostOwnPost}
        onShowUpgradeModal={() => setShowUpgradeModal(true)}
        onCheckUpvoteStatus={handleCheckUpvoteStatus}
      />


      {/* Upgrade Modal */}
      <ThreadUpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
      />

      {/* Thread Details Modal - Reddit Style */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-hidden flex flex-col p-0 [&>button]:hidden">
          <DialogTitle className="sr-only">View All Comments</DialogTitle>
          <div className="flex-1 overflow-y-auto">
            {showDetailsModal && (
              <div className="bg-background">
                {/* Thread Post - Reddit Style */}
                <div className="bg-card border-b-2 border-border">
                  <div className="flex gap-2 p-4">
                    {/* Vote Column */}
                    <div className="flex flex-col items-center gap-0 w-10 flex-shrink-0">
                      <button className="text-muted-foreground hover:text-orange-500 hover:bg-muted/50 rounded p-1 transition-colors">
                        <ArrowBigUp className="h-6 w-6" fill="currentColor" strokeWidth={0} />
                      </button>
                      <div className="text-xs font-bold text-foreground py-0.5">
                        {thread.upvotes >= 1000 ? `${(thread.upvotes / 1000).toFixed(1)}k` : thread.upvotes}
                      </div>
                      <button className="text-muted-foreground hover:text-blue-500 hover:bg-muted/50 rounded p-1 transition-colors">
                        <ArrowBigDown className="h-6 w-6" fill="currentColor" strokeWidth={0} />
                      </button>
                    </div>

                    {/* Content - Full Width */}
                    <div className="flex-1 space-y-2">
                      {/* Header with button on same line */}
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
                          <span className="font-bold text-foreground hover:underline cursor-pointer">r/{thread.subreddit}</span>
                          <span>•</span>
                          <span className="hover:underline cursor-pointer">u/{thread.author}</span>
                          <span>•</span>
                          <span>{thread.timeAgo}</span>
                          {thread.ranking && (
                            <>
                              <span>•</span>
                              <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-semibold border-orange-500/50 text-orange-600 dark:text-orange-400">
                                SERP #{thread.ranking}
                              </Badge>
                            </>
                          )}
                        </div>
                        {thread.url && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(thread.url, "_blank")}
                            className="flex-shrink-0 h-7 text-xs"
                          >
                            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                            Open on Reddit
                          </Button>
                        )}
                      </div>

                      {/* Title and Content - Full Width */}
                      <h1 className="text-xl font-bold leading-tight">{thread.title}</h1>
                      {thread.content && (
                        <div className="text-sm text-foreground/90 leading-relaxed max-h-[400px] overflow-y-auto">
                          <p className="whitespace-pre-wrap">{thread.content}</p>
                        </div>
                      )}

                      {/* Post Actions Bar */}
                      <div className="flex items-center gap-3 pt-1 pb-2">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium px-2 py-1.5 rounded hover:bg-muted/50 cursor-pointer">
                          <MessageSquare className="h-4 w-4" />
                          <span>{thread.comments} Comments</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comments Section - Reddit Style - UNIFIED FOR ALL TABS */}
                <div className="bg-card">
                  {/* Toggle for My Comments Only */}
                  {!isFetchingComments && threadComments && threadComments.length > 0 && (thread.orderId || Object.keys(commentReplies).length > 0) && (
                    <div className="border-b border-gray-200 dark:border-gray-700 px-6 py-3">
                      <Button
                        variant={showMyCommentsOnly ? "default" : "outline"}
                        size="sm"
                        onClick={() => setShowMyCommentsOnly(!showMyCommentsOnly)}
                        className="h-8 text-xs"
                      >
                        {showMyCommentsOnly ? (
                          <>
                            <Eye className="h-3.5 w-3.5 mr-1.5" />
                            Showing Your Comments
                          </>
                        ) : (
                          <>
                            <Trophy className="h-3.5 w-3.5 mr-1.5" />
                            Show My Comments & Drafts Only
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {isFetchingComments ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      <span className="ml-2 text-sm text-muted-foreground">Fetching comments from Reddit...</span>
                    </div>
                  ) : threadComments === undefined ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      <span className="ml-2 text-sm text-muted-foreground">Loading comments...</span>
                    </div>
                  ) : threadComments.length === 0 ? (
                    <div className="text-center py-12 text-sm text-muted-foreground">
                      No comments yet. Be the first to comment!
                    </div>
                  ) : (
                    <div className="pb-8">
                      {(() => {
                        // Calculate rank for user's comment (position among top-level comments only)
                        const topLevelComments = threadComments.filter((c: any) => c.depth === 0);
                        const userCommentIndex = topLevelComments.findIndex((c: any) =>
                          thread.aiReply && c.body.trim().toLowerCase() === thread.aiReply.trim().toLowerCase()
                        );
                        const calculatedRank = userCommentIndex !== -1 ? userCommentIndex + 1 : null;

                        // Filter comments if toggle is on - include both published comments and draft replies
                        let filteredComments = showMyCommentsOnly
                          ? threadComments.filter((comment: any) => {
                              // Check if this is user's published comment (main thread reply)
                              const isPublishedComment = thread.aiReply && comment.body.trim().toLowerCase() === thread.aiReply.trim().toLowerCase();

                              // Check if this comment has a draft reply from user
                              const hasDraftReply = commentReplies[comment._id] && !commentReplies[comment._id].commentStatus;

                              // Check if this comment has a pending/published reply from user
                              const hasSubmittedReply = commentReplies[comment._id] && commentReplies[comment._id].commentStatus;

                              return isPublishedComment || hasDraftReply || hasSubmittedReply;
                            })
                          : threadComments;

                        // Include entire conversation thread for comments with drafts/replies
                        if (showMyCommentsOnly) {
                          const commentsToAdd = new Set<any>();
                          const topLevelThreadsToInclude = new Set<string>();

                          // Find all top-level threads that contain user drafts/replies
                          Object.keys(commentReplies).forEach(commentId => {
                            const comment = threadComments.find((c: any) => c._id === commentId);
                            if (comment) {
                              // Find the top-level parent of this comment
                              let topLevelParent = comment;
                              let currentComment = comment;

                              while (currentComment.depth > 0 && currentComment.parentId) {
                                const cleanParentId = currentComment.parentId.replace(/^t1_/, '');
                                const parentComment = threadComments.find((c: any) => c.redditId === cleanParentId);
                                if (parentComment) {
                                  topLevelParent = parentComment;
                                  currentComment = parentComment;
                                } else {
                                  break;
                                }
                              }

                              // Mark this entire thread for inclusion
                              topLevelThreadsToInclude.add(topLevelParent.redditId);
                            }
                          });

                          // Also include threads with published comments
                          filteredComments.forEach((c: any) => {
                            if (c.depth === 0) {
                              topLevelThreadsToInclude.add(c.redditId);
                            } else {
                              // Find top-level parent
                              let topLevelParent = c;
                              let currentComment = c;

                              while (currentComment.depth > 0 && currentComment.parentId) {
                                const cleanParentId = currentComment.parentId.replace(/^t1_/, '');
                                const parentComment = threadComments.find((pc: any) => pc.redditId === cleanParentId);
                                if (parentComment) {
                                  topLevelParent = parentComment;
                                  currentComment = parentComment;
                                } else {
                                  break;
                                }
                              }
                              topLevelThreadsToInclude.add(topLevelParent.redditId);
                            }
                          });

                          // Add all comments from marked threads
                          threadComments.forEach((comment: any) => {
                            // Check if this comment belongs to a marked thread
                            let belongsToMarkedThread = false;

                            if (comment.depth === 0) {
                              belongsToMarkedThread = topLevelThreadsToInclude.has(comment.redditId);
                            } else {
                              // Find top-level parent
                              let currentComment = comment;
                              while (currentComment.depth > 0 && currentComment.parentId) {
                                const cleanParentId = currentComment.parentId.replace(/^t1_/, '');
                                const parentComment = threadComments.find((c: any) => c.redditId === cleanParentId);
                                if (parentComment) {
                                  currentComment = parentComment;
                                } else {
                                  break;
                                }
                              }
                              belongsToMarkedThread = topLevelThreadsToInclude.has(currentComment.redditId);
                            }

                            if (belongsToMarkedThread && !filteredComments.some((fc: any) => fc._id === comment._id)) {
                              commentsToAdd.add(comment);
                            }
                          });

                          // Add all collected comments
                          commentsToAdd.forEach(comment => {
                            filteredComments.push(comment);
                          });

                          // Sort to maintain proper Reddit thread order (parent before children)
                          // Build a map of comment relationships
                          const commentMap = new Map();
                          filteredComments.forEach((c: any) => commentMap.set(c.redditId, c));

                          // Recursive function to build proper order
                          const orderedComments: any[] = [];
                          const addedIds = new Set();

                          const addCommentAndChildren = (comment: any) => {
                            if (addedIds.has(comment._id)) return;
                            addedIds.add(comment._id);
                            orderedComments.push(comment);

                            // Find and add all direct children
                            filteredComments
                              .filter((c: any) => {
                                const cleanParentId = c.parentId?.replace(/^t1_/, '');
                                return cleanParentId === comment.redditId;
                              })
                              .sort((a: any, b: any) => a.createdUtc - b.createdUtc)
                              .forEach(child => addCommentAndChildren(child));
                          };

                          // Start with top-level comments
                          filteredComments
                            .filter((c: any) => c.depth === 0)
                            .sort((a: any, b: any) => a.createdUtc - b.createdUtc)
                            .forEach(topLevel => addCommentAndChildren(topLevel));

                          filteredComments = orderedComments;
                        }

                        // Show empty state when no comments match the filter
                        if (showMyCommentsOnly && filteredComments.length === 0) {
                          return (
                            <div className="flex flex-col items-center justify-center py-12 px-6">
                              <div className="bg-card border border-border rounded-lg shadow-sm p-6 max-w-md">
                                <div className="flex flex-col items-center text-center space-y-4">
                                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-muted">
                                    <HelpCircle className="h-6 w-6 text-muted-foreground" />
                                  </div>
                                  <div className="space-y-2">
                                    <h3 className="text-sm font-semibold text-foreground">
                                      No Comments Found
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                      Your comments may not have been published yet or might have been deleted
                                    </p>
                                  </div>
                                  <div className="bg-muted/50 rounded-md p-3 w-full">
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                      💡 <span className="font-medium">Tip:</span> Comments get flagged and removed for various reasons. For better status tracking, use premium publishing.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }

                        return filteredComments.map((comment: any, index: number) => {
                        // Check if next comment is top-level to add stronger separator
                        const nextComment = filteredComments[index + 1];
                        const isBeforeTopLevel = nextComment && nextComment.depth === 0;

                        // Check if this is user's published comment by matching AI reply text
                        const isUserComment = thread.aiReply &&
                          comment.body.trim().toLowerCase() === thread.aiReply.trim().toLowerCase();
                        const userCommentRank = calculatedRank;

                        // Check if this comment has a draft/pending/published reply
                        const hasUserReply = commentReplies[comment._id];
                        const replyStatus = hasUserReply?.commentStatus;

                        // Smart Detection: Check if this comment matches any pending reply
                        let isDetectedUserReply = false;
                        let detectedForParentId: string | null = null;

                        // Loop through all comment replies to find if this comment matches a pending/published reply
                        for (const [parentCommentId, replyData] of Object.entries(commentReplies)) {
                          // Check for pending/draft/published replies
                          if (replyData.commentStatus && !["pending", "published"].includes(replyData.commentStatus)) continue;

                          // Get the parent comment to check if this is a direct child
                          const parentComment = threadComments?.find((c: any) => c._id === parentCommentId);
                          if (!parentComment) continue;

                          // Check if this comment matches the expected reply
                          if (isCommentMatchingReply(comment, replyData.aiReply, parentComment.redditId)) {
                            isDetectedUserReply = true;
                            detectedForParentId = parentCommentId;
                            break;
                          }
                        }

                        // Check if this parent comment has a reply that was detected elsewhere in the tree
                        let hasDetectedReply = false;
                        if (commentReplies[comment._id]) {
                          const replyData = commentReplies[comment._id];
                          
                          // Only consider it "detected" if the reply is actually published
                          // For pending replies, we should still show the AI reply section
                          if (replyData.commentStatus === "published") {
                            hasDetectedReply = filteredComments.some((c: any) =>
                              isCommentMatchingReply(c, replyData.aiReply, comment.redditId)
                            );
                          }
                          // For pending replies, don't hide the AI reply section
                          // This ensures the status badge is always visible for pending submissions
                        }

                        return (
                        <div
                          key={comment._id}
                          className={`relative px-6 py-3 ${comment.depth === 0 ? 'border-t border-gray-300 dark:border-gray-700' : ''} ${isUserComment || isDetectedUserReply ? 'bg-blue-50 dark:bg-blue-950/20 border-l-4 border-l-blue-500' : ''}`}
                          style={{ marginLeft: `${comment.depth * 40}px` }}
                        >
                          {/* Vertical thread line for nested comments */}
                          {comment.depth > 0 && (
                            <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gray-300 dark:bg-gray-600"></div>
                          )}

                          {/* Comment Content */}
                          <div>
                            {/* Comment Header */}
                            <div className="flex items-center gap-1.5 text-xs mb-2 flex-wrap">
                              <span className="font-semibold text-foreground hover:underline cursor-pointer">u/{comment.author}</span>
                              <span className="text-muted-foreground/60">•</span>
                              <span className="text-muted-foreground/80">
                                {comment.createdUtc ? (() => {
                                  const now = Date.now();
                                  const diff = now - comment.createdUtc;
                                  const hours = Math.floor(diff / (1000 * 60 * 60));
                                  const days = Math.floor(hours / 24);
                                  if (days > 0) return `${days}d ago`;
                                  if (hours > 0) return `${hours}h ago`;
                                  return 'just now';
                                })() : "Unknown date"}
                              </span>
                              {comment.isSubmitter && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                                  OP
                                </span>
                              )}
                              {commentUpvoteOrdersMap[comment.redditId] && commentUpvoteOrdersMap[comment.redditId].length > 0 && (() => {
                                const orders = commentUpvoteOrdersMap[comment.redditId];
                                const hasPending = orders.some(o => o.status === "pending");
                                const hasCompleted = orders.some(o => o.status === "completed");
                                const totalDelivered = orders.reduce((sum, o) => sum + (o.votesDelivered || 0), 0);
                                const totalOrdered = orders.reduce((sum, o) => sum + o.quantity, 0);

                                return (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/30 flex items-center gap-1 cursor-default">
                                          <Zap className="h-2.5 w-2.5" />
                                          {hasPending ? "BOOSTING" : "BOOSTED"}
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
                              {(isUserComment || isDetectedUserReply) && (
                                <>
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/30">
                                    {isDetectedUserReply ? 'YOUR REPLY' : 'YOUR COMMENT'}
                                  </span>
                                  {isDetectedUserReply && detectedForParentId && commentReplies[detectedForParentId] && (
                                    <>
                                      {commentReplies[detectedForParentId].commentService === "crowdreply" && (
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                          <Crown className="h-2.5 w-2.5" />
                                          PREMIUM
                                        </span>
                                      )}
                                    </>
                                  )}
                                  {isUserComment && userCommentRank && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30">
                                      RANK #{userCommentRank}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Comment Body */}
                            <div className="text-sm text-foreground/95 leading-relaxed whitespace-pre-wrap break-words mb-2">
                              {comment.body}
                            </div>

                            {/* Upvote Boost Orders Status */}
                            {commentUpvoteOrdersMap[comment.redditId] && commentUpvoteOrdersMap[comment.redditId].length > 0 && (
                              <div className="mb-3 space-y-2">
                                {commentUpvoteOrdersMap[comment.redditId].map((order) => (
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
                                                onClick={() => handleCheckUpvoteStatus(order._id)}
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

                            {/* Boost Upvotes Button for User's Comment (SERP/Realtime only) */}
                            {isUserComment && dataType !== "diy" && comment.depth === 0 && !commentUpvoteOrdersMap[comment.redditId] && (() => {
                              const topComment = topLevelComments[0];
                              const upvoteGap = topComment ? topComment.score - comment.score : 0;
                              const isEasyTakeOver = upvoteGap < 20 && upvoteGap > 0;

                              return (
                                <div className="mb-3 p-4 bg-primary/5 dark:bg-primary/10 rounded-lg border border-primary/20 dark:border-primary/30">
                                  <div className="flex items-center justify-between gap-3 flex-wrap">
                                    <div className="flex items-center gap-3">
                                      <TrendingUp className="h-5 w-5 text-primary" />
                                      <div>
                                        <div className="text-sm font-semibold text-foreground">
                                          Boost to #1 Position
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          {upvoteGap > 0 ? `Need ${upvoteGap} upvotes to reach top` : 'Already at top!'}
                                        </div>
                                      </div>
                                      {isEasyTakeOver && (
                                        <span className="text-xs font-bold px-2.5 py-1.5 rounded bg-success/10 text-success border border-success/30 animate-pulse">
                                          🎯 Easy Take-Over
                                        </span>
                                      )}
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleOpenBoostDialog(comment, upvoteGap, isEasyTakeOver)}
                                      className="h-9 text-sm font-semibold border-gray-300 dark:border-gray-600"
                                    >
                                      <Zap className="h-4 w-4 mr-1.5" />
                                      Boost Upvotes to Top
                                    </Button>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Action Bar */}
                            <div className="flex items-center justify-between gap-3 text-xs font-bold mb-2">
                              <div className="flex items-center gap-3">
                                <button className="flex items-center gap-1 hover:bg-muted rounded px-1.5 py-1 transition-colors text-muted-foreground hover:text-orange-600">
                                  <ArrowBigUp className="h-4 w-4" strokeWidth={0} fill="currentColor" />
                                  <span className="text-foreground/80">{comment.score >= 1000 ? `${(comment.score / 1000).toFixed(1)}k` : comment.score || 0}</span>
                                </button>
                                {!commentReplies[comment._id] && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs font-semibold hover:bg-muted text-muted-foreground hover:text-foreground"
                                    onClick={() => handleGenerateCommentReply(comment)}
                                    disabled={!businessContext}
                                  >
                                    <Sparkles className="h-3 w-3 mr-1.5" />
                                    {testMode ? "Generate Reply" : "Generate Reply (5 Credits)"}
                                  </Button>
                                )}
                                {/* DIY Boost Upvotes Button */}
                                {dataType === "diy" && !commentUpvoteOrdersMap[comment.redditId] && (() => {
                                  // For nested comments, compare with top-level comment; for top-level, use existing logic
                                  const topComment = topLevelComments[0];
                                  const upvoteGap = comment.depth === 0 && topComment 
                                    ? topComment.score - comment.score 
                                    : 0; // For nested comments, don't calculate gap against top comment
                                  const isEasyTakeOver = upvoteGap < 20 && upvoteGap > 0;
                                  
                                  return (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 px-2 text-xs font-semibold hover:bg-muted text-muted-foreground hover:text-orange-600"
                                      onClick={() => handleOpenBoostDialog(comment, upvoteGap, isEasyTakeOver)}
                                    >
                                      <Zap className="h-3 w-3 mr-1.5" />
                                      Boost Upvotes
                                    </Button>
                                  );
                                })()}
                              </div>

                              {/* External link to comment on Reddit */}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open(buildCommentUrl(thread.url, comment.redditId), "_blank")}
                                className="h-6 w-6 p-0"
                                title="View comment on Reddit"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </Button>
                            </div>

                            {/* AI Reply Section for this comment - Hide if detected in thread */}
                            {commentReplies[comment._id] && !hasDetectedReply && (
                              <div className={`mt-3 p-3 bg-muted/30 rounded-lg ${
                                commentReplies[comment._id].commentService === "crowdreply"
                                  ? "border-2 border-dashed border-yellow-500/60 dark:border-yellow-400/60"
                                  : "border border-border"
                              }`}>
                                {commentReplies[comment._id].isGenerating ? (
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Generating AI reply...
                                  </div>
                                ) : commentReplies[comment._id].isEditing ? (
                                  <div className="space-y-2">
                                    <Textarea
                                      value={commentReplies[comment._id].aiReply}
                                      onChange={(e) => setCommentReplies(prev => ({
                                        ...prev,
                                        [comment._id]: { ...prev[comment._id], aiReply: e.target.value }
                                      }))}
                                      className="min-h-[80px] text-xs"
                                      placeholder="Edit your reply..."
                                    />
                                    <div className="flex gap-2">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCommentReplies(prev => ({
                                          ...prev,
                                          [comment._id]: { ...prev[comment._id], isEditing: false }
                                        }))}
                                        className="h-7 text-xs"
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={() => handleSaveEditedCommentReply(comment)}
                                        className="h-7 text-xs"
                                      >
                                        <Save className="h-3 w-3 mr-1" />
                                        Save
                                      </Button>
                                    </div>
                                  </div>
                                ) : commentReplies[comment._id].commentStatus === "pending" ? (
                                  // Pending state - reply submitted but not yet published
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                      <Badge
                                        variant="outline"
                                        className="border-blue-400 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 text-[10px]"
                                      >
                                        <Loader2 className="h-2.5 w-2.5 mr-1 animate-spin" />
                                        Reply Submitted - Pending
                                      </Badge>

                                      {commentReplies[comment._id].commentService === "crowdreply" && (
                                        <Badge
                                          variant="outline"
                                          className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-[10px]"
                                        >
                                          <Crown className="h-2.5 w-2.5" />
                                        </Badge>
                                      )}

                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleCheckCommentReplyStatus(comment)}
                                        disabled={commentReplies[comment._id].isCheckingStatus}
                                        className="h-5 px-2 text-[10px]"
                                      >
                                        <RefreshCw className={`h-2.5 w-2.5 mr-1 ${commentReplies[comment._id].isCheckingStatus ? "animate-spin" : ""}`} />
                                        {commentReplies[comment._id].isCheckingStatus ? "Checking..." : "Check Status"}
                                      </Button>

                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => window.open(buildCommentUrl(thread.url, comment.redditId), "_blank")}
                                        className="h-5 w-5 p-0"
                                        title="View comment on Reddit"
                                      >
                                        <ExternalLink className="h-2.5 w-2.5" />
                                      </Button>
                                    </div>

                                    <div className="text-xs text-foreground/90 whitespace-pre-wrap">
                                      {commentReplies[comment._id].aiReply}
                                    </div>

                                    <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 mt-2">
                                      <Clock className="h-3 w-3 flex-shrink-0" />
                                      <span>
                                        {commentReplies[comment._id].commentService === "crowdreply"
                                          ? "Reply submitted and awaiting posting. Can take 24-48 hours depending on account availability and spam filters."
                                          : "Reply submitted and awaiting posting. Can take 5 minutes to a few hours depending on account availability and spam filters."}
                                      </span>
                                    </div>
                                  </div>
                                ) : commentReplies[comment._id].commentStatus === "removed" ? (
                                  // Removed state - reply was detected as removed by Reddit
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                      <Badge
                                        variant="outline"
                                        className="border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-[10px]"
                                      >
                                        <AlertCircle className="h-2.5 w-2.5 mr-1" />
                                        Reply Removed
                                      </Badge>
                                      {commentReplies[comment._id].currentScore !== undefined && (
                                        <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                          {commentReplies[comment._id].currentScore} upvotes
                                        </Badge>
                                      )}
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-5 text-[10px] px-2 border-blue-300 dark:border-blue-600 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                                        onClick={() => handleGenerateCommentReply(comment)}
                                        disabled={commentReplies[comment._id].isSubmitting}
                                      >
                                        <RotateCcw className="h-2.5 w-2.5 mr-1" />
                                        Submit Another Reply
                                      </Button>
                                    </div>
                                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/20 p-2 rounded">
                                      <p className="font-medium">Reply was removed by moderators or deleted by the network.</p>
                                      {commentReplies[comment._id].removalHistory && commentReplies[comment._id].removalHistory!.length > 0 && (
                                        <p className="mt-1 text-red-500 dark:text-red-400">
                                          Removed {new Date(commentReplies[comment._id].removalHistory![commentReplies[comment._id].removalHistory!.length - 1].removedAt).toLocaleString()}
                                        </p>
                                      )}
                                    </div>
                                    <div className="text-xs text-gray-800 dark:text-gray-200 mt-1 p-2 bg-gray-100 dark:bg-gray-800 rounded">
                                      <p className="font-medium text-gray-600 dark:text-gray-400 mb-1">Removed reply:</p>
                                      {commentReplies[comment._id].aiReply || commentReplies[comment._id].submittedCommentText}
                                    </div>
                                  </div>
                                ) : commentReplies[comment._id].commentStatus === "published" ? (
                                  // Published state - reply is live on Reddit
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                      <Badge
                                        variant="outline"
                                        className="text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600 text-[10px]"
                                      >
                                        Published Reply
                                      </Badge>
                                      {commentReplies[comment._id].currentScore !== undefined && (
                                        <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                          {commentReplies[comment._id].currentScore} upvotes
                                        </Badge>
                                      )}
                                      {commentReplies[comment._id].commentService === "crowdreply" && (
                                        <Badge
                                          variant="outline"
                                          className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-[10px]"
                                        >
                                          <Crown className="h-2.5 w-2.5" />
                                        </Badge>
                                      )}

                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => window.open(buildCommentUrl(thread.url, comment.redditId), "_blank")}
                                        className="h-5 w-5 p-0"
                                        title="View comment on Reddit"
                                      >
                                        <ExternalLink className="h-2.5 w-2.5" />
                                      </Button>
                                    </div>
                                    <div className="text-xs text-foreground/90 whitespace-pre-wrap">
                                      {commentReplies[comment._id].aiReply}
                                    </div>
                                  </div>
                                ) : (
                                  // Draft state - not yet submitted
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                      <Badge
                                        variant="outline"
                                        className="border-purple-400 dark:border-purple-500 bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 text-[10px]"
                                      >
                                        Draft Reply
                                      </Badge>

                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => window.open(buildCommentUrl(thread.url, comment.redditId), "_blank")}
                                        className="h-5 w-5 p-0"
                                        title="View comment on Reddit"
                                      >
                                        <ExternalLink className="h-2.5 w-2.5" />
                                      </Button>
                                    </div>
                                    <div className="text-xs text-foreground/90 whitespace-pre-wrap">
                                      {commentReplies[comment._id].aiReply}
                                    </div>

                                    {/* Smart Toggle Logic - shows appropriate toggle based on context */}
                                    {(() => {
                                      // SCENARIO A: DIY post created via CrowdReply → Show "Reply as OP"
                                      // Only show if post is published (has URL)
                                      const isDIYCrowdReplyPost = dataType === "diy" &&
                                                                  thread.crowdReplyPostTaskId &&
                                                                  thread.url; // Must be published

                                      // SCENARIO B: Replying to OUR comment posted via CrowdReply → Show "Reply as Comment Poster"
                                      // Check if this comment is ours and was posted via CrowdReply
                                      const isOurThreadComment =
                                        comment.redditId === thread.redditCommentId &&
                                        thread.commentService === "crowdreply" &&
                                        thread.commentStatus === "published";

                                      const isOurReply = savedCommentReplies?.find((r: any) =>
                                        r.redditCommentId === comment.redditId &&
                                        r.commentService === "crowdreply" &&
                                        r.commentStatus === "published"
                                      );

                                      // Debug logging
                                      if (isDIYCrowdReplyPost || isOurThreadComment || isOurReply) {
                                        console.log("[Toggle Debug]", {
                                          commentId: comment._id,
                                          commentRedditId: comment.redditId,
                                          isDIYCrowdReplyPost,
                                          isOurThreadComment,
                                          isOurReply: !!isOurReply,
                                          threadData: {
                                            dataType,
                                            crowdReplyPostTaskId: thread.crowdReplyPostTaskId,
                                            url: thread.url,
                                            commentService: thread.commentService,
                                            redditCommentId: thread.redditCommentId,
                                          }
                                        });
                                      }

                                      // Priority: DIY OP identity > Comment poster identity
                                      if (isDIYCrowdReplyPost) {
                                        return (
                                          <div className="flex items-center gap-2 py-2 px-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg my-2">
                                            <div className="flex items-center gap-2 flex-1">
                                              <Crown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                              <span className="text-xs font-medium text-blue-800 dark:text-blue-300">
                                                Reply as Original Poster
                                              </span>
                                              <span className="text-[10px] text-blue-600 dark:text-blue-400">
                                                (maintains OP account continuity)
                                              </span>
                                            </div>
                                            <button
                                              onClick={() => setCommentReplies(prev => ({
                                                ...prev,
                                                [comment._id]: { ...prev[comment._id], replyAsOP: !prev[comment._id].replyAsOP }
                                              }))}
                                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                                                commentReplies[comment._id].replyAsOP
                                                  ? "bg-blue-600"
                                                  : "bg-gray-200 dark:bg-gray-700"
                                              }`}
                                            >
                                              <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                                  commentReplies[comment._id].replyAsOP ? "translate-x-5" : "translate-x-0.5"
                                                }`}
                                              />
                                            </button>
                                          </div>
                                        );
                                      } else if (isOurThreadComment || isOurReply) {
                                        // Only show if we're replying to OUR OWN comment
                                        return (
                                          <div className="flex items-center gap-2 py-2 px-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg my-2">
                                            <div className="flex items-center gap-2 flex-1">
                                              <Crown className="h-3.5 w-3.5 text-yellow-600 dark:text-yellow-400" />
                                              <span className="text-xs font-medium text-yellow-800 dark:text-yellow-300">
                                                Reply as Comment Poster
                                              </span>
                                              <span className="text-[10px] text-yellow-600 dark:text-yellow-400">
                                                (uses same account as this comment)
                                              </span>
                                            </div>
                                            <button
                                              onClick={() => setCommentReplies(prev => ({
                                                ...prev,
                                                [comment._id]: { ...prev[comment._id], replyAsCommenter: !prev[comment._id].replyAsCommenter }
                                              }))}
                                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                                                commentReplies[comment._id].replyAsCommenter
                                                  ? "bg-yellow-600"
                                                  : "bg-gray-200 dark:bg-gray-700"
                                              }`}
                                            >
                                              <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                                  commentReplies[comment._id].replyAsCommenter ? "translate-x-5" : "translate-x-0.5"
                                                }`}
                                              />
                                            </button>
                                          </div>
                                        );
                                      }
                                      return null;
                                    })()}

                                    <div className="flex gap-2 flex-wrap">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleGenerateCommentReply(comment)}
                                        disabled={commentReplies[comment._id].isSubmitting}
                                        className="h-7 text-xs"
                                      >
                                        <RefreshCw className="h-3 w-3 mr-1" />
                                        {testMode ? "Regenerate" : "Regenerate (5 Credits)"}
                                      </Button>

                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCommentReplies(prev => ({
                                          ...prev,
                                          [comment._id]: { ...prev[comment._id], isEditing: true }
                                        }))}
                                        disabled={commentReplies[comment._id].isSubmitting}
                                        className="h-7 text-xs"
                                      >
                                        <Edit className="h-3 w-3 mr-1" />
                                        Edit
                                      </Button>

                                      <TooltipProvider>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() => handleSubmitCommentReply(comment, "standard")}
                                              disabled={commentReplies[comment._id].isSubmitting}
                                              className="h-7 text-xs"
                                            >
                                              <Send className="h-3 w-3 mr-1" />
                                              {testMode ? "Post via Standard Network" : "Post via Standard Network (20 Credits)"}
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
                                              size="sm"
                                              onClick={() => handleSubmitCommentReply(comment, "premium")}
                                              disabled={commentReplies[comment._id].isSubmitting}
                                              className="h-7 text-xs dark:text-black bg-gradient-to-b dark:from-indigo-50 from-indigo-50/50 to-indigo-100 border border-dashed border-indigo-300 hover:from-yellow-50 shadow-md hover:shadow-xl shadow-yellow-300/20"
                                            >
                                              <Crown className="h-3 w-3 mr-1" />
                                              {testMode ? "Publish" : "Publish (1500 Credits)"}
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
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        );
                      });
                      })()}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Upvote Boost Dialog */}
      {boostTarget && (
        <UpvoteBoostDialog
          open={showUpvoteBoostDialog}
          onClose={() => {
            setShowUpvoteBoostDialog(false);
            setBoostTarget(null);
          }}
          onSubmit={handleSubmitUpvoteBoost}
          isSubmitting={isSubmittingBoost}
          commentUrl={boostTarget.url}
          currentUpvotes={boostTarget.currentUpvotes}
          upvotesNeeded={boostTarget.kind === "comment" ? boostTarget.upvotesNeeded : 0}
          isEasyTakeOver={boostTarget.kind === "comment" ? boostTarget.isEasyTakeOver : false}
          testMode={testMode || false}
          showGap={boostTarget.kind === "comment"}
          defaultQuantity={boostTarget.kind === "post" ? boostTarget.defaultQuantity : undefined}
          title={boostTarget.kind === "post" ? "Boost Upvotes for Post" : undefined}
          description={
            boostTarget.kind === "post"
              ? "Give your DIY Reddit post a quick boost to increase visibility."
              : undefined
          }
          recommendedLabel={
            boostTarget.kind === "post"
              ? "Recommended: start with at least 25 upvotes to gain traction"
              : undefined
          }
        />
      )}
    </>
  );
}

export default function RedditThreadsGrid({
  threads,
  totalCount,
  businessContext,
  testMode,
  showTrafficSort = true,
  dataType = "serp",
  project,
}: RedditThreadsGridProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<
    "traffic" | "upvotes" | "comments" | "recent" | "ai-score"
  >(showTrafficSort ? "traffic" : "recent");
  const [statusFilters, setStatusFilters] = useState<{
    actionRequired: boolean;
    draftReady: boolean;
    replied: boolean;
  }>({
    actionRequired: false,
    draftReady: false,
    replied: false,
  });
  const [showArchived, setShowArchived] = useState<boolean>(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Bulk generation state
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isBulkGenerating, setIsBulkGenerating] = useState(false);
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({
    current: 0,
    total: 0,
    currentThread: ""
  });

  const convexUser = useCurrentConvexUser();
  const rescanProject = useRescanProject();
  const { generateAIReply } = useAIReplyGeneration();
  const chargeAIReplyCredits = useChargeAIReplyCredits();
  const updateBusinessDescription = useUpdateBusinessDescription();

  // Use appropriate hooks based on data type
  const saveAIReplyHook =
    dataType === "realtime"
      ? useSaveRealtimeAIReply()
      : dataType === "diy"
      ? useSaveDiyAIReply()
      : dataType === "historical"
      ? useSaveHistoricalPostAIReply()
      : useSaveAIReply();
  const markAsRepliedHook =
    dataType === "realtime"
      ? useMarkRealtimeAsReplied()
      : dataType === "diy"
      ? useMarkDiyAsReplied()
      : dataType === "historical"
      ? null // Historical posts don't have markAsReplied yet
      : useMarkAsReplied();
  const toggleArchiveHook =
    dataType === "realtime"
      ? useToggleRealtimePostArchive()
      : dataType === "diy"
      ? useToggleDiyThreadArchive()
      : dataType === "historical"
      ? useToggleHistoricalPostArchive()
      : useToggleThreadArchive();

  const handleRescan = async () => {
    if (!project || !convexUser) return;

    await rescanProject({
      projectId: project._id as Id<"redditAutomationProjects">,
      userId: convexUser._id,
    });
  };

  // Get threads that need AI replies
  const threadsNeedingReplies = React.useMemo(() => {
    return threads.filter(thread => !thread.aiReply && !thread.isReplied);
  }, [threads]);

  // Bulk generation functions
  const handleBulkGenerateClick = () => {
    // Check if business description is missing
    if (!businessContext?.businessDescription || businessContext.businessDescription.trim() === '') {
      setShowBusinessModal(true);
      return;
    }
    // Open bulk modal if business description exists
    setIsBulkModalOpen(true);
  };

  const handleBulkGenerate = async () => {
    if (!convexUser || !businessContext || threadsNeedingReplies.length === 0) return;

    setIsBulkGenerating(true);
    setBulkProgress({
      current: 0,
      total: threadsNeedingReplies.length,
      currentThread: ""
    });

    let successCount = 0;
    let errorCount = 0;

    try {
      // Create staggered promises for parallel execution
      const generatePromises = threadsNeedingReplies.map((thread, index) => {
        return new Promise<{success: boolean, error?: string}>((resolve) => {
          // Stagger the start of each request by 500ms
          setTimeout(async () => {
            try {
              setBulkProgress(prev => ({
                ...prev,
                current: index + 1,
                currentThread: thread.title
              }));

              // Credit charging function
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

              const reply = await generateAIReply({
                thread,
                comments: dataType === "realtime" || dataType === "diy" || dataType === "historical"
                  ? (thread.sampleComments || []).map((c, cIndex) => ({
                      id: `${thread.id}-sample-${cIndex}`,
                      author: c.author,
                      content: c.body,
                      upvotes: c.score,
                      timeAgo: "",
                    }))
                  : [], // For SERP threads, we'd need to fetch comments separately
                businessContext,
                testMode: testMode || false,
                userId: convexUser._id,
                chargeCredits: handleChargeCredits,
                suppressToasts: true, // Suppress individual toasts during bulk generation
              });

              if (reply) {
                // Save the AI reply based on data type
                if (dataType === "realtime") {
                  await (saveAIReplyHook as any)({
                    userId: convexUser._id,
                    dataType: "realtime",
                    realtimePostId: thread.id as Id<"realtimeRedditPosts">,
                    aiReply: reply,
                  });
                } else if (dataType === "diy") {
                  await (saveAIReplyHook as any)({
                    userId: convexUser._id,
                    dataType: "diy",
                    diyThreadId: thread.id as Id<"diyRedditThreads">,
                    aiReply: reply,
                  });
                } else if (dataType === "historical") {
                  await (saveAIReplyHook as any)({
                    userId: convexUser._id,
                    postId: thread.id as Id<"historicalRedditPosts">,
                    aiReply: reply,
                  });
                } else {
                  await (saveAIReplyHook as any)({
                    userId: convexUser._id,
                    dataType: "serp",
                    threadId: thread.id as Id<"redditThreads">,
                    aiReply: reply,
                  });
                }

                // Update local thread state
                thread.aiReply = reply;
                resolve({ success: true });
              } else {
                resolve({ success: false, error: "No reply generated" });
              }
            } catch (error) {
              console.error(`Failed to generate AI reply for thread ${thread.id}:`, error);
              resolve({
                success: false,
                error: error instanceof Error ? error.message : "Unknown error"
              });
            }
          }, index * 500); // Stagger by 500ms
        });
      });

      // Wait for all promises to complete and count results
      const results = await Promise.all(generatePromises);

      results.forEach(result => {
        if (result.success) {
          successCount++;
        } else {
          errorCount++;
        }
      });

      setBulkProgress(prev => ({
        ...prev,
        current: threadsNeedingReplies.length
      }));

      // Show appropriate success/error message
      if (errorCount === 0) {
        toast.success(`Successfully generated ${successCount} AI replies!`);
      } else if (successCount === 0) {
        toast.error(`Failed to generate any AI replies. ${errorCount} errors occurred.`);
      } else {
        toast.success(`Generated ${successCount} AI replies successfully. ${errorCount} failed.`);
      }

      // Close the modal after completion
      setIsBulkModalOpen(false);

    } catch (error) {
      console.error("Bulk generation failed:", error);
      toast.error("Bulk generation failed. Please try again.");
    } finally {
      setIsBulkGenerating(false);
    }
  };

  // Fixed credit cost (500 credits per scan, 0 for test mode)
  const keywordCount = project?.keywords?.length || 0;
  const creditCost = project?.testMode ? 0 : 500;
  const CREDITS_PER_AI_REPLY = 5;

  // Convert timeAgo to timestamp for proper date sorting (with live time updates)
  const parseTimeAgo = (timeAgo: string): number => {
    const match = timeAgo.match(/(\d+)([dhm])/);
    if (!match) return 0;

    const value = parseInt(match[1]);
    const unit = match[2];
    const now = Date.now();

    switch (unit) {
      case "d":
        return now - value * 24 * 60 * 60 * 1000;
      case "h":
        return now - value * 60 * 60 * 1000;
      case "m":
        return now - value * 60 * 1000;
      default:
        return now;
    }
  };

  // Live filter and sort system - recalculates automatically when data changes
  const [liveUpdateTrigger, setLiveUpdateTrigger] = React.useState(0);

  // Auto-trigger filter updates for realtime data
  React.useEffect(() => {
    if (dataType === "realtime") {
      const interval = setInterval(() => {
        setLiveUpdateTrigger((prev) => prev + 1);
      }, 5000); // Update every 5 seconds for realtime responsiveness

      return () => clearInterval(interval);
    }
  }, [dataType]);

  // Live filter and sort system - automatically updates when data, filters, or time changes
  const filteredAndSortedThreads = React.useMemo(() => {
    return [...threads]
      .filter((thread) => {
        // Archive filter
        if (!showArchived && thread.isArchivedByUser) return false;
        if (showArchived && !thread.isArchivedByUser) return false;

        // Status filters (if none are selected, show all)
        const hasStatusFilter =
          statusFilters.actionRequired ||
          statusFilters.draftReady ||
          statusFilters.replied;
        if (hasStatusFilter) {
          const matchesActionRequired =
            statusFilters.actionRequired &&
            !thread.isReplied &&
            !thread.aiReply;
          const matchesDraftReady =
            statusFilters.draftReady && thread.aiReply && !thread.isReplied;
          const matchesReplied = statusFilters.replied && thread.isReplied;

          if (!matchesActionRequired && !matchesDraftReady && !matchesReplied) {
            return false;
          }
        }

        // Search query filter
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const matchesTitle = thread.title?.toLowerCase().includes(query);
          const matchesSubreddit = thread.subreddit?.toLowerCase().includes(query);
          const matchesContent = thread.content?.toLowerCase().includes(query);
          if (!matchesTitle && !matchesSubreddit && !matchesContent) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "traffic":
            return (b.estimatedTraffic || 0) - (a.estimatedTraffic || 0); // Higher traffic first
          case "upvotes":
            return b.upvotes - a.upvotes; // Higher upvotes first
          case "comments":
            return b.comments - a.comments; // More comments first
          case "recent":
            // Use actual Reddit creation timestamp if available, fallback to parsing timeAgo
            const aTime = a.redditCreatedUtc || parseTimeAgo(a.timeAgo);
            const bTime = b.redditCreatedUtc || parseTimeAgo(b.timeAgo);
            return bTime - aTime; // More recent first (higher timestamp)
          case "ai-score":
            // Calculates best reply opportunities by combining freshness, engagement, and SEO potential
            // Weights: freshness (50%), upvotes (30%), comments (20%), SERP position (bonus)
            const calculateBestOpportunityScore = (thread: typeof a) => {
              const age = thread.redditCreatedUtc ? Date.now() - thread.redditCreatedUtc : 0;
              const freshnessScore = Math.max(0, 100 - (age / (90 * 24 * 60 * 60 * 1000)) * 50);
              const upvoteScore = Math.min(50, Math.log10(thread.upvotes + 1) * 10);
              const commentScore = Math.min(30, Math.log10(thread.comments + 1) * 5);
              const serpScore = thread.ranking && thread.ranking > 0 ? (10 - thread.ranking) * 2 : 0;
              return freshnessScore + upvoteScore + commentScore + serpScore;
            };
            return calculateBestOpportunityScore(b) - calculateBestOpportunityScore(a);
          default:
            return 0;
        }
      });
  }, [threads, sortBy, statusFilters, showArchived, liveUpdateTrigger, searchQuery]); // Dependencies for live updates

  if (threads.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <MessageSquare className="h-16 w-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            No Reddit Threads Found
          </h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            No Reddit discussions were found for your keywords in the search
            results.
          </p>
        </div>
      </div>
    );
  }

  const toggleStatusFilter = (filter: keyof typeof statusFilters) => {
    setStatusFilters((prev) => ({
      ...prev,
      [filter]: !prev[filter],
    }));
  };

  // Live counts for each filter type
  const filterCounts = React.useMemo(() => {
    const actionRequired = threads.filter(
      (t) =>
        !t.isReplied &&
        !t.aiReply &&
        (!showArchived ? !t.isArchivedByUser : true),
    ).length;
    const draftReady = threads.filter(
      (t) =>
        t.aiReply &&
        !t.isReplied &&
        (!showArchived ? !t.isArchivedByUser : true),
    ).length;
    const replied = threads.filter(
      (t) => t.isReplied && (!showArchived ? !t.isArchivedByUser : true),
    ).length;
    const archived = threads.filter((t) => t.isArchivedByUser).length;

    return {
      actionRequired,
      draftReady,
      replied,
      archived,
      total: threads.length,
    };
  }, [threads, showArchived, liveUpdateTrigger]); // Include live update trigger


  return (
    <div className="h-full flex flex-col">
      {/* Filter Bar */}
      <div className="flex-shrink-0 my-2 space-y-2">
        {/* Search Row */}
        <div className="flex items-center">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search threads..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-8 text-sm"
            />
          </div>
        </div>

        {/* Controls Row */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Sort Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 text-xs px-2">
                Sort:{" "}
                {sortBy === "traffic" && showTrafficSort
                  ? "Highest Traffic"
                  : sortBy === "upvotes"
                    ? "Most Upvotes"
                    : sortBy === "comments"
                      ? "Most Comments"
                      : sortBy === "ai-score"
                        ? "Top Opportunities"
                        : "Most Recent"}
                <ChevronDown className="ml-2 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48">
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={sortBy}
                onValueChange={(value) => setSortBy(value as any)}
              >
                {showTrafficSort && (
                  <DropdownMenuRadioItem value="traffic">
                    Highest Traffic
                  </DropdownMenuRadioItem>
                )}
                <DropdownMenuRadioItem value="upvotes">
                  Most Upvotes
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="comments">
                  Most Comments
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="recent">
                  Most Recent
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="ai-score">
                  Top Opportunities
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Filter Dropdown */}
          <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs px-2">
                  Filter:{" "}
                  {Object.values(statusFilters).some((v) => v)
                    ? Object.entries(statusFilters)
                        .filter(([k, v]) => v)
                        .map(([k]) =>
                          k === "actionRequired"
                            ? "Action Required"
                            : k === "draftReady"
                              ? "Draft Ready"
                              : "Replied",
                        )
                        .join(", ")
                    : "All"}
                  <ChevronDown className="ml-2 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48">
                <DropdownMenuLabel>Filter by status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={statusFilters.actionRequired}
                  onCheckedChange={() => toggleStatusFilter("actionRequired")}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>Action Required</span>
                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded">
                      {filterCounts.actionRequired}
                    </span>
                  </div>
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={statusFilters.draftReady}
                  onCheckedChange={() => toggleStatusFilter("draftReady")}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>Draft Ready</span>
                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded">
                      {filterCounts.draftReady}
                    </span>
                  </div>
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={statusFilters.replied}
                  onCheckedChange={() => toggleStatusFilter("replied")}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>Replied</span>
                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">
                      {filterCounts.replied}
                    </span>
                  </div>
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Archive Toggle with live count */}
            <Button
              variant={showArchived ? "default" : "outline"}
              size="sm"
              onClick={() => setShowArchived(!showArchived)}
              className="h-7 px-2 text-xs flex items-center gap-1"
            >
              <Archive className="h-3 w-3" />
              {showArchived ? "Archived" : "Show Archived"}
              {filterCounts.archived > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded">
                  {filterCounts.archived}
                </span>
              )}
            </Button>

            {/* Bulk Generate AI Replies Button - Show for all tabs */}
            {(dataType === "serp" || dataType === "realtime" || dataType === "diy") && threadsNeedingReplies.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkGenerateClick}
                disabled={isBulkGenerating}
                className="h-7 px-2 text-xs flex items-center gap-1"
              >
                {isBulkGenerating ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                Bulk Generate AI Replies
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded">
                  {threadsNeedingReplies.length}
                </span>
              </Button>
            )}

          {/* Rescan Button - Only for SERP discovery threads */}
          {dataType === "serp" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs font-medium text-primary hover:text-primary/80"
              onClick={() => setIsModalOpen(true)}
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Rescan
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Thread List */}
      <div className="flex-1 overflow-y-auto mt-4">
        <div className="space-y-3">
          {filteredAndSortedThreads.map((thread) => (
          <ThreadCard
            key={thread.id}
            thread={thread}
            businessContext={businessContext}
            testMode={testMode}
            dataType={dataType}
            project={project}
            saveAIReplyHook={saveAIReplyHook}
            markAsRepliedHook={markAsRepliedHook}
            toggleArchiveHook={toggleArchiveHook}
          />
        ))}
        </div>
      </div>

      {/* Rescan Confirmation Modal - Only for SERP discovery */}
      {project && dataType === "serp" && (
        <RescanConfirmationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onConfirm={handleRescan}
          projectName={project.name}
          keywordCount={keywordCount}
          userCredits={convexUser?.currentCycleCreditsAvailable || 0}
          creditCost={creditCost}
          isTestMode={project.testMode || false}
        />
      )}

      {/* Bulk Generate Modal */}
      <BulkGenerateModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onConfirm={handleBulkGenerate}
        threadsToGenerate={threadsNeedingReplies}
        userCredits={convexUser?.currentCycleCreditsAvailable || 0}
        creditCostPerThread={CREDITS_PER_AI_REPLY}
        isTestMode={testMode || false}
        isGenerating={isBulkGenerating}
        progress={bulkProgress}
      />

      <BusinessDescriptionModal
        isOpen={showBusinessModal}
        onClose={() => setShowBusinessModal(false)}
        onSave={async (data: { description: string; customWritingInstructions: string | undefined }) => {
          if (!project?._id || !convexUser) return;
          try {
            await updateBusinessDescription({
              projectId: project._id as Id<"redditAutomationProjects">,
              userId: convexUser._id,
              description: data.description,
              customWritingInstructions: data.customWritingInstructions,
            });
            setShowBusinessModal(false);
            // After updating, open the bulk modal
            setIsBulkModalOpen(true);
          } catch (error) {
            console.error("Failed to update business description:", error);
          }
        }}
        projectName={project?.name || ""}
        initialDescription={businessContext?.businessDescription || ""}
        initialCustomWritingInstructions={businessContext?.customWritingInstructions || ""}
      />
    </div>
  );
}
