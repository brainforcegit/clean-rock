"use client";

import React, { useState } from "react";
import { GmbService, Review, AIGenerationRequestRequest, AiResponseStatusEnum, ReplyPublishStatusEnum } from "@/lib/api/generated";
import {
    Info,
    AlertCircle,
    RefreshCw,
    Sparkles,
    X,
    Clock,
    Delete,
    DeleteIcon,
    Trash2,
    Loader2
} from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/hooks/use-toast";
import { useReviewStore } from "../store/reviewStore";

//function to get the initials of the reviewer.
function getReviewerInitials(name: string) {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase();
}

//function to format the date into a readable format.
function formatDate(date: string) {
    if (!date) return '';
    return new Date(date).toLocaleDateString();
}


//function to display the star rating.
const StarRating = ({ rating }: { rating: number }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <svg
                key={i}
                className={`h-5 w-5 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
            >
                <polygon points="12,2 15,8.5 22,9.3 17,14.1 18.3,21 12,17.8 5.7,21 7,14.1 2,9.3 9,8.5" />
            </svg>
        ))}
    </div>
);

//function to add a response to a review.
async function addResponse({ review, responseText, setIsAddingReviewReply, setReviews, reviews, setOpen, setResponseText }: any) {
    try {
        setIsAddingReviewReply(true);
        
        // Immediately update local state for instant feedback
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? {
                        ...r,
                        draft_reply_comment: responseText,
                        reply_publish_status: ReplyPublishStatusEnum.QUEUED,
                        has_reply: false // Keep false until actually published
                    }
                    : r
            )
        );
        
        await GmbService.gmbReviewsReplyCreate(review.review_id, { 
            comment: responseText
        });
        
        toast({
            title: "Reply Queued",
            description: "Your reply will be published automatically within the next minute.",
        });
        
        setOpen(false);
        setResponseText("");
    } catch (error: any) {
        // Revert local state on error
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { ...r, draft_reply_comment: "", reply_publish_status: ReplyPublishStatusEnum.FAILED }
                    : r
            )
        );
        toast({
            title: "Error Adding Response",
            variant: "destructive",
            description: error?.message || "Failed to add review response.",
        });
    } finally {
        setIsAddingReviewReply(false);
    }
}

async function removeResponse({ review, setIsDeletingReviewReply, setReviews, reviews }: any) {
    try {
        setIsDeletingReviewReply(true);
        // Set deleting status immediately for UI feedback
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { 
                        ...r, 
                        reply_publish_status: ReplyPublishStatusEnum.DELETING,
                        // Keep the existing reply data until deletion is confirmed
                        reply_comment: r.reply_comment,
                        has_reply: r.has_reply,
                        reply_update_time: r.reply_update_time
                    }
                    : r
            )
        );
        
        var resp = await GmbService.gmbReviewsDeleteReplyDestroy(review.review_id);
        console.log(resp);
        
        // Don't immediately clear the reply - it's in a queue
        // Just keep the DELETING status until the backend confirms deletion
        setIsDeletingReviewReply(false);
        toast({
            title: "Delete Request Queued",
            variant: "default",
            description: "The response will be deleted shortly.",
        });
    } catch (error: any) {
        setIsDeletingReviewReply(false);
        // Reset the status on error
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { 
                        ...r, 
                        reply_publish_status: null,
                        // Keep the original reply data since deletion failed
                        reply_comment: r.reply_comment,
                        has_reply: r.has_reply,
                        reply_update_time: r.reply_update_time
                    }
                    : r
            )
        );
        toast({
            title: "Error Deleting Response",
            variant: "destructive",
            description: error?.message || "Failed to delete review response.",
        });
    }
}

//function to generate an AI reply for a review.
async function generateAIReply({ review, setIsAddingReviewReply, setResponseText, setReviews, reviews }: any) {
    try {
        setIsAddingReviewReply(true);
        
        // Update local state to show generating status
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { ...r, ai_response_status: AiResponseStatusEnum.GENERATING }
                    : r
            )
        );
        
        const response = await GmbService.gmbReviewsAiGenerateCreate({
            review_ids: [review.review_id],
            save_as_draft: true
        } as AIGenerationRequestRequest);

        if (response.success && response.results && response.results.length > 0) {
            const generatedResponse = response.results[0];
            if (generatedResponse.success && generatedResponse.reply) {
                // Update review with the generated draft
                setReviews(
                    reviews.map((r: any) =>
                        r.review_id === review.review_id
                            ? { 
                                ...r, 
                                draft_reply_comment: generatedResponse.reply,
                                ai_response_status: AiResponseStatusEnum.READY,
                                draft_updated_at: new Date().toISOString()
                            }
                            : r
                    )
                );
                
                toast({
                    title: "AI Response Generated",
                    description: "Draft response has been created.",
                    variant: "default",
                });
                return;
            }
        }
        
        // If we got here, something went wrong with the AI generation
        throw new Error("Failed to generate an AI response");
        
    } catch (error: any) {
        // Update status on error
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { ...r, ai_response_status: AiResponseStatusEnum.ERROR }
                    : r
            )
        );
        
        toast({
            title: "Error Generating AI Response",
            description: error?.message || "Failed to generate an AI response.",
            variant: "destructive",
        });
    } finally {
        setIsAddingReviewReply(false);
    }
}

// Function to get the status of a review reply
const getReplyStatus = (review: Review) => {
    if (review.ai_response_status === AiResponseStatusEnum.GENERATING) return { text: 'Generating AI...', color: 'blue', icon: 'spinner' };
    if (review.reply_publish_status === ReplyPublishStatusEnum.DELETING) return { text: 'Deleting Response...', color: 'red', icon: 'spinner' };
    if (review.reply_publish_status === ReplyPublishStatusEnum.QUEUED) return { text: 'Queued - Publishing Soon', color: 'yellow', icon: 'clock' };
    if (review.reply_publish_status === ReplyPublishStatusEnum.PUBLISHING) return { text: 'Publishing...', color: 'blue', icon: 'spinner' };
    if (review.reply_publish_status === ReplyPublishStatusEnum.FAILED) return { text: 'Failed', color: 'red', icon: 'x' };
    if (review.reply_comment) return { text: 'Published', color: 'green', icon: 'check' };
    if (review.draft_reply_comment) return { text: 'Draft Ready', color: 'purple', icon: 'edit' };
    return null;
};

//UI for the reply dropdown.
function ReplyToggleUI({ review }: { review: Review }) {
    const [open, setOpen] = React.useState(false);
    const [responseText, setResponseText] = useState<string>("")
    const [isAddingReviewReply, setIsAddingReviewReply] = useState(false);
    const { reviews, setReviews } = useReviewStore();
    
    // Check if any operation is in progress
    const isProcessingAI = review.ai_response_status === AiResponseStatusEnum.GENERATING;

    return (
        <div className="mt-2">
            {!open ? (
                <div className="flex space-x-2">
                    <Button
                        variant="outline"
                        className="border-gray-300 text-gray-600 rounded px-3 py-1 text-sm font-medium hover:bg-gray-50 transition"
                        onClick={() => setOpen(true)}
                        disabled={isProcessingAI}
                    >
                        Write Response
                    </Button>
                    <Button
                        variant="outline"
                        className="flex items-center gap-1 border-gray-300 text-yellow-600 rounded px-3 py-1 text-sm font-medium hover:bg-yellow-50 transition disabled:opacity-50"
                        disabled={isAddingReviewReply || isProcessingAI || review.draft_reply_comment !== ""}
                        onClick={() => {
                            console.log('Reply with AI clicked for review:', review.review_id);
                            generateAIReply({
                                review,
                                setIsAddingReviewReply,
                                setResponseText,
                                setReviews,
                                reviews
                            });
                        }}
                    >
                        {isProcessingAI ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-1 animate-spin text-yellow-500" />
                                Generating AI...
                            </>
                        ) : (
                            <>
                                <Sparkles className="h-4 w-4 mr-1 text-yellow-500" />
                                Reply with AI
                            </>
                        )}
                    </Button>
                </div>
            ) : (
                <div className="relative z-0">
                    {isAddingReviewReply && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/5 backdrop-blur-xl rounded-xl">
                            <div className="text-sm text-gray-600 mb-2">Adding Response...</div>
                            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                        </div>
                    )}
                    <Textarea
                        className="relative z-0 min-h-[80px] w-full border border-gray-300 rounded-lg p-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-600"
                        placeholder="Write your response here..."
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        disabled={isProcessingAI}
                    />
                    <div className="relative z-0 flex gap-2 mt-4">
                        <Button
                            disabled={isAddingReviewReply || isProcessingAI}
                            className="bg-green-600 hover:bg-green-700 text-white rounded px-4 py-2 text-sm font-semibold transition"
                            onClick={() => {
                                addResponse({
                                    review,
                                    responseText,
                                    setIsAddingReviewReply,
                                    setReviews,
                                    reviews,
                                    setOpen,
                                    setResponseText
                                });
                            }}
                        >
                            Submit
                        </Button>
                        <Button
                            variant="outline"
                            className="border-gray-300 text-gray-600 rounded px-4 py-2 text-sm font-medium hover:bg-gray-50 transition"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

// Function to update a draft reply
async function updateDraftReply({ review, draftText, setReviews, reviews, setIsEditingDraft, setDraftText }: any) {
    try {
        // Update draft on the backend
        await GmbService.gmbReviewsPartialUpdate(review.review_id, {
            draft_reply_comment: draftText
        });
        
        // Update local state
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { ...r, draft_reply_comment: draftText }
                    : r
            )
        );
        
        toast({
            title: "Draft Updated",
            description: "Your draft has been saved successfully.",
            variant: "default",
        });
        
        setIsEditingDraft(false);
    } catch (error: any) {
        toast({
            title: "Error Updating Draft",
            variant: "destructive",
            description: error?.message || "Failed to update draft response.",
        });
    }
}

// Function to publish a single draft
async function publishDraft({ review, setReviews, reviews }: any) {
    try {
        // Update local state immediately to show queued status
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { ...r, reply_publish_status: ReplyPublishStatusEnum.QUEUED }
                    : r
            )
        );

        // Call API to publish the draft
        await GmbService.gmbReviewsReplyCreate(review.review_id, {
            comment: review.draft_reply_comment
        });
        
        toast({
            title: "Draft Queued",
            description: "Your draft will be published shortly.",
            variant: "default",
        });
    } catch (error: any) {
        // Revert status on error
        setReviews(
            reviews.map((r: any) =>
                r.review_id === review.review_id
                    ? { ...r, reply_publish_status: ReplyPublishStatusEnum.FAILED }
                    : r
            )
        );
        
        toast({
            title: "Error Publishing Draft",
            variant: "destructive",
            description: error?.message || "Failed to publish draft response.",
        });
    }
}

// DraftEditor component
function DraftEditor({ review }: { review: Review }) {
    const [isEditingDraft, setIsEditingDraft] = useState(false);
    const [draftText, setDraftText] = useState(review.draft_reply_comment || "");
    const { reviews, setReviews } = useReviewStore();
    
    // Check if any operation is in progress
    const isOperationInProgress = 
        review.ai_response_status === AiResponseStatusEnum.GENERATING ||
        review.reply_publish_status === ReplyPublishStatusEnum.QUEUED ||
        review.reply_publish_status === ReplyPublishStatusEnum.PUBLISHING ||
        review.reply_publish_status === ReplyPublishStatusEnum.DELETING;

    // Only show edit functionality when there's a draft and no operation is in progress
    const canEditDraft = review.draft_reply_comment && !isOperationInProgress;
    
    if (!isEditingDraft) {
        return (
            <>
                <p className="text-sm text-gray-800 mt-5">{review.draft_reply_comment}</p>
                <div className="flex flex-col space-y-6">
                    <div className="mt-5 flex items-center gap-2 text-xs text-gray-500">
                        <Clock className="h-3 w-3 flex-shrink-0" />
                        <span>Draft created on {formatDate(review.draft_updated_at || '')}</span>
                    </div>
                    {canEditDraft && (
                        <div className="flex space-x-2">
                            <Button
                                variant="outline"
                                className="border-gray-300 text-gray-600 rounded px-3 py-1 text-sm font-medium hover:bg-gray-50 transition"
                                onClick={() => setIsEditingDraft(true)}
                            >
                                Edit Draft
                            </Button>
                            <Button
                                variant="default"
                                className="flex items-center gap-1 rounded px-3 py-1 text-sm font-medium hover:bg-green-50 transition"
                                onClick={() => publishDraft({ review, setReviews, reviews })}
                            >
                                <RefreshCw className="h-4 w-4 mr-1" />
                                Publish Draft
                            </Button>
                        </div>
                    )}
                </div>
            </>
        );
    }

    return (
        <div className="mt-2">
            <Textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                className="min-h-[80px] w-full border border-gray-300 rounded-lg p-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="Edit your draft response..."
                disabled={isOperationInProgress}
            />
            <div className="flex gap-2 mt-4">
                <Button
                    variant="outline"
                    className="border-gray-300 text-gray-600 rounded px-4 py-2 text-sm font-medium hover:bg-gray-50 transition"
                    onClick={() => {
                        setDraftText(review.draft_reply_comment || "");
                        setIsEditingDraft(false);
                    }}
                >
                    Cancel
                </Button>
                <Button
                    className="bg-green-600 hover:bg-green-700 text-white rounded px-4 py-2 text-sm font-semibold transition"
                    disabled={isOperationInProgress}
                    onClick={() => {
                        updateDraftReply({
                            review,
                            draftText,
                            setReviews,
                            reviews,
                            setIsEditingDraft,
                            setDraftText
                        });
                    }}
                >
                    Save Draft
                </Button>
            </div>
        </div>
    );
}

export default function ReviewComponent({ review }: { review: Review }) {
    const { reviews, setReviews } = useReviewStore();
    const [deletingReviewReply, setIsDeletingReviewReply] = useState(false);

    return (
        <Card key={review.review_id} className="shadow-sm overflow-hidden relative w-full">
            {/* Conditional Left Indicator Div */}
            {!review.has_reply && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-400"></div>
            )}

            {/* CardHeader needs pl adjustment due to absolute div */}
            <CardHeader className="pl-6 pr-4 py-4 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center gap-4">
                    {/* Reviewer avatar/initials - more muted colors */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-semibold">
                        {getReviewerInitials(review.reviewer_name || '')}
                    </div>

                    <div className="flex flex-col gap-2">
                        {/* Star rating at the top by itself */}
                        <StarRating rating={review.star_rating} />

                        {/* Sub information in the second row */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-gray-800 mr-1">{review.reviewer_name}</p>
                            {review.location_name === 'Unknown Location' ? (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Info className="h-4 w-4 text-gray-400" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Unknown Location</p>
                                    </TooltipContent>
                                </Tooltip>
                            ) : (
                                <Badge variant="outline" className="font-normal border-gray-400 text-[11px] tracking-wide">{review.location_name}</Badge>
                            )}
                            {!review.reply_comment && !review.draft_reply_comment && (
                                <Badge variant="outline" className="border-yellow-400 bg-yellow-50 text-yellow-600 text-[11px] flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    Action Required
                                </Badge>
                            )}
                            <div className="flex-1 flex justify-end">
                                <div className="text-xs text-gray-500">{formatDate(review.update_time)}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pl-6 pr-4 py-4 space-y-4">
                <div>
                    <p className="text-gray-700">{review.comment}</p>
                </div>

                {/* Response Area Container */}
                <div>
                    {review.has_reply && review.reply_comment ? (
                        <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-3">
                            <div className="flex justify-between items-start w-full relative z-0">
                                <div className="w-full relative z-0">
                                    <div className="flex items-center justify-between">
                                        {review.reply_publish_status === ReplyPublishStatusEnum.DELETING || deletingReviewReply ? (
                                            <Badge variant="outline" className="text-red-600 border-red-300">
                                                <div className="flex items-center">
                                                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                                    {deletingReviewReply ? "Initiating Deletion..." : "Deleting Response..."}
                                                </div>
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-gray-600 border-gray-300">Published Response</Badge>
                                        )}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="text-red-600 border-red-300 hover:bg-red-50"
                                            disabled={deletingReviewReply || review.reply_publish_status === ReplyPublishStatusEnum.DELETING}
                                            onClick={() => {
                                                removeResponse({
                                                    review,
                                                    setIsDeletingReviewReply,
                                                    setReviews,
                                                    reviews
                                                });
                                            }}
                                        >
                                            {(deletingReviewReply || review.reply_publish_status === ReplyPublishStatusEnum.DELETING) ? (
                                                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                            ) : (
                                                <Trash2 className="h-4 w-4 mr-1" />
                                            )}
                                            Delete
                                        </Button>
                                    </div>
                                    <p className="text-sm text-gray-800 mt-2">{review.reply_comment}</p>
                                    <div className="flex flex-row justify-between items-end w-full">
                                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-2 flex-wrap">
                                            <Clock className="h-3 w-3 flex-shrink-0" />
                                            <span>Responded on {formatDate(review.reply_update_time || '')}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : review.draft_reply_comment ? (
                        <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-3">
                            <div className="flex justify-between items-start w-full relative z-0">
                                <div className="w-full relative z-0">
                                    <div className="flex items-center justify-between">
                                        {getReplyStatus(review) ? (
                                            <Badge variant="outline" className={`border-${getReplyStatus(review)?.color}-400 text-${getReplyStatus(review)?.color}-600`}>
                                                <div className="flex items-center">
                                                    {getReplyStatus(review)?.icon === 'spinner' ? (
                                                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                                    ) : getReplyStatus(review)?.icon === 'check' ? (
                                                        <RefreshCw className="h-3 w-3 mr-1" />
                                                    ) : getReplyStatus(review)?.icon === 'clock' ? (
                                                        <Clock className="h-3 w-3 mr-1" />
                                                    ) : getReplyStatus(review)?.icon === 'spinner' ? (
                                                        <RefreshCw className="h-3 w-3 mr-1" />
                                                    ) : getReplyStatus(review)?.icon === 'x' ? (
                                                        <X className="h-3 w-3 mr-1" />
                                                    ) : getReplyStatus(review)?.icon === 'edit' ? (
                                                        <RefreshCw className="h-3 w-3 mr-1" />
                                                    ) : null}
                                                    {getReplyStatus(review)?.text}
                                                </div>
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-purple-600 border-purple-400">Draft Response</Badge>
                                        )}
                                    </div>
                                    <DraftEditor review={review} />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <ReplyToggleUI review={review} />
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
