"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ExternalLink, Copy, Loader2, CheckCircle, Circle } from "lucide-react";
import { useAIReplyGeneration } from "../../hooks/useAIReplyGeneration";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useSaveAIReply, useMarkAsReplied, useUpdateBusinessDescription, useChargeAIReplyCredits } from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import BusinessDescriptionModal from "../../components/BusinessDescriptionModal";

interface RedditComment {
  id: string;
  author: string;
  content: string;
  upvotes: number;
  timeAgo: string;
  isCollapsed?: boolean;
  redditId?: string;
}

interface RedditThreadExpandedProps {
  thread: {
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
  };
  comments?: RedditComment[];
  showSerpContext?: boolean;
  businessContext?: {
    projectName: string;
    businessDescription: string;
    customWritingInstructions?: string;
    keywords: Array<{
      keyword: string;
      searchVolume: number;
    }>;
  };
  projectId?: Id<"redditAutomationProjects">;
  testMode?: boolean;
}

export default function RedditThreadExpanded({
  thread,
  comments = [],
  showSerpContext = false,
  businessContext,
  projectId,
  testMode = false,
}: RedditThreadExpandedProps) {
  const [showGeneratedReply, setShowGeneratedReply] = useState(!!thread.aiReply);
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const { generateAIReply, copyReplyToClipboard, isGenerating, generatedReply, setGeneratedReply } = useAIReplyGeneration();
  const convexUser = useCurrentConvexUser();
  const saveAIReply = useSaveAIReply();
  const markAsReplied = useMarkAsReplied();
  const updateBusinessDescription = useUpdateBusinessDescription();
  const chargeAIReplyCredits = useChargeAIReplyCredits();

  const handleGenerateReply = async () => {
    if (!convexUser) {
      alert("Please ensure you are logged in.");
      return;
    }

    if (!businessContext) {
      alert("Business context not available. Please ensure project data is loaded.");
      return;
    }

    // Check if business description is missing or empty
    if (!businessContext.businessDescription || businessContext.businessDescription.trim() === '') {
      setShowBusinessModal(true);
      return;
    }

    const handleChargeCredits = async (creditsToCharge: number, testMode?: boolean) => {
      await chargeAIReplyCredits({
        userId: convexUser._id,
        creditsToCharge,
        testMode,
      });
    };

    const reply = await generateAIReply({
      thread,
      comments,
      businessContext,
      testMode,
      userId: convexUser._id,
      chargeCredits: handleChargeCredits,
    });

    if (reply) {
      // Save the AI reply to Convex
      try {
        await saveAIReply({
          userId: convexUser._id,
          dataType: "serp",
          threadId: thread.id as Id<"redditThreads">,
          aiReply: reply,
        });
        setShowGeneratedReply(true);
      } catch (error) {
        console.error('Failed to save AI reply:', error);
        alert('Failed to save AI reply. Please try again.');
      }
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
      handleGenerateReply();
    }, 100); // Small delay to ensure UI state is updated
  };

  const handleMarkAsReplied = async () => {
    if (!convexUser) return;

    try {
      await markAsReplied({
        threadId: thread.id as Id<"redditThreads">,
        userId: convexUser._id,
      });
    } catch (error) {
      console.error('Failed to mark as replied:', error);
      alert('Failed to update reply status. Please try again.');
    }
  };
  return (
    <div className="space-y-4 p-4">
      {/* SERP Context (if enabled) */}
      {showSerpContext && thread.ranking && thread.keyword && (
        <div className="bg-muted/30 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-sm">SERP Position</span>
            <Badge variant="secondary">#{thread.ranking}</Badge>
          </div>
          <div className="text-sm text-muted-foreground">
            Ranking for:{" "}
            <span className="font-medium text-foreground">
              "{thread.keyword}"
            </span>
          </div>
        </div>
      )}

      {/* Reddit Post Section with Orange Background */}
      <div className="bg-orange-50/50 dark:bg-orange-950/20 border border-orange-100/50 dark:border-orange-900/30 rounded-lg p-3 space-y-2">
        {/* Thread Header */}
        <div className="space-y-2">
          {/* Subreddit and metadata */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-medium">{thread.subreddit}</span>
            <span>•</span>
            <span>Posted by {thread.author}</span>
            <span>•</span>
            <span>{thread.timeAgo}</span>
          </div>

          {/* Title with external link */}
          <div className="flex items-start gap-2">
            <h2 className="text-sm font-semibold leading-tight flex-1 line-clamp-2">
              {thread.title}
            </h2>
            {thread.url && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 flex-shrink-0"
                onClick={() => window.open(thread.url, '_blank')}
              >
                <ExternalLink className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Engagement stats */}
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <span className="font-medium">↑ {thread.upvotes}</span>
              <span className="text-muted-foreground">upvotes</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-medium">💬 {thread.comments}</span>
              <span className="text-muted-foreground">comments</span>
            </div>
            {thread.ranking && (
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground">SERP:</span>
                <Badge variant="outline" className="text-xs h-4 px-1">#{thread.ranking}</Badge>
              </div>
            )}
          </div>
        </div>

        {/* Thread Content with fade effect */}
        {thread.content && (
          <div className="border-l-2 border-orange-200/60 dark:border-orange-800/60 pl-3 py-1 relative">
            <div className="text-xs leading-relaxed whitespace-pre-wrap max-h-20 overflow-hidden">
              {thread.content}
            </div>
            {thread.content.length > 200 && (
              <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-orange-50/50 to-transparent dark:from-orange-950/20 pointer-events-none"></div>
            )}
          </div>
        )}
      </div>

      {/* AI Reply Action Buttons */}
      <div className="border-t pt-3 flex justify-center gap-2">
        <div className="relative">
          <Button
            className="text-xs h-8 px-4"
            variant="default"
            onClick={handleGenerateReply}
            disabled={isGenerating || !businessContext}
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                Generating...
              </>
            ) : testMode ? (
              (generatedReply || thread.aiReply) ? "Generate Again" : "Generate AI Reply"
            ) : (
              (generatedReply || thread.aiReply) ? "Generate Again (5 Credits)" : "Generate AI Reply (5 Credits)"
            )}
          </Button>
          {testMode && (
            <Badge
              variant="outline"
              className="absolute -top-2 -right-2 bg-orange-50 text-orange-700 border-orange-200 text-xs px-1 py-0 h-4"
            >
              Free
            </Badge>
          )}
        </div>

        {(generatedReply || thread.aiReply) && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyReplyToClipboard(generatedReply || thread.aiReply || '')}
              className="flex items-center gap-1 h-8 text-xs px-3"
            >
              <Copy className="h-3 w-3" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const urlToOpen = testMode
                  ? 'https://www.reddit.com/r/seogrowth/comments/1lulpdn/whats_the_best_ai_overviews_tracker_youre_using/'
                  : thread.url;
                if (urlToOpen) {
                  window.open(urlToOpen, '_blank');
                }
              }}
              className="flex items-center gap-1 h-8 text-xs px-3"
            >
              <ExternalLink className="h-3 w-3" />
              Reddit
            </Button>
            <Button
              variant={thread.isReplied ? "default" : "outline"}
              size="sm"
              onClick={handleMarkAsReplied}
              className="flex items-center gap-1 h-8 text-xs px-3"
            >
              {thread.isReplied ? (
                <>
                  <CheckCircle className="h-3 w-3" />
                  Replied
                </>
              ) : (
                <>
                  <Circle className="h-3 w-3" />
                  Mark as Replied
                </>
              )}
            </Button>
          </>
        )}
      </div>

      {/* Generated AI Reply Section */}
      {(showGeneratedReply && (generatedReply || thread.aiReply)) && (
        <div className="border-t pt-3 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-xs">Generated AI Reply</h4>
            {testMode && (
              <span className="text-[10px] text-orange-700 bg-orange-50 px-2 py-1 rounded border border-orange-200">
                (using lower quality responses in test mode)
              </span>
            )}
          </div>
          <Textarea
            value={generatedReply || thread.aiReply || ''}
            onChange={(e) => setGeneratedReply(e.target.value)}
            className="min-h-[80px] text-xs border-primary"
            placeholder="Your AI-generated reply will appear here..."
          />
          <p className="text-[10px] text-muted-foreground">
            You can edit the reply above before copying it to Reddit.
          </p>
        </div>
      )}

      {/* Separator before comments */}
      <div className="border-t"></div>

      {/* Comments Section */}
      {comments.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-xs">
              Top Comments ({comments.length})
            </h3>
          </div>

          <div className="space-y-3">
            {comments.map((comment, index) => (
              <React.Fragment key={comment.id}>
                <div className="bg-muted/20 rounded-lg p-3 space-y-2 relative">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium">{comment.author}</span>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-muted-foreground">{comment.timeAgo}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-0.5 text-muted-foreground">
                        <span>↑</span>
                        <span>{comment.upvotes}</span>
                      </div>
                      {thread.url && comment.redditId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0"
                          onClick={() => {
                            // Construct comment URL: thread_url + comment_id
                            const commentUrl = `${thread.url}${comment.redditId}/`;
                            window.open(commentUrl, '_blank');
                          }}
                        >
                          <ExternalLink className="h-2.5 w-2.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="text-xs leading-relaxed whitespace-pre-wrap max-h-16 overflow-hidden">
                    {comment.content}
                  </div>
                  {comment.content.length > 150 && (
                    <div className="absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-t from-muted/20 to-transparent pointer-events-none rounded-b-lg"></div>
                  )}
                </div>
                {/* Add separator between comments */}
                {index < comments.length - 1 && (
                  <div className="border-t border-border/30"></div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Empty state for no comments */}
      {comments.length === 0 && (
        <div className="text-center py-6 text-muted-foreground">
          <div className="space-y-1">
            <p className="text-xs">No comments loaded</p>
            <p className="text-[10px]">Comments would appear here in the full implementation</p>
          </div>
        </div>
      )}

      {/* Business Description Modal */}
      <BusinessDescriptionModal
        isOpen={showBusinessModal}
        onClose={() => setShowBusinessModal(false)}
        onSave={handleSaveBusinessDescription}
        projectName={businessContext?.projectName || "Project"}
        initialDescription={businessContext?.businessDescription || ""}
        initialCustomWritingInstructions={businessContext?.customWritingInstructions || ""}
      />
    </div>
  );
}