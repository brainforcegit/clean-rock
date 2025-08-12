import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, EyeOff, Sparkles } from 'lucide-react';
import { useReviewStore } from '../store/reviewStore';
import { BulkPublishRequestRequest, GmbService } from '@/lib/api';
import { toast } from '@/components/hooks/use-toast';
import { AiResponseStatusEnum, ReplyPublishStatusEnum } from '@/lib/api/generated';
import { AIGenerationRequestRequest } from '@/lib/api';



const ratings = [
  { id: 'all', name: 'All Ratings' },
  { id: '5', name: '5 Stars' },
  { id: '4', name: '4 Stars' },
  { id: '3', name: '3 Stars' },
  { id: '2', name: '2 Stars' },
  { id: '1', name: '1 Star' },
];

const sortOptions = [
  { id: 'newest', name: 'Newest First' },
  { id: 'oldest', name: 'Oldest First' },
  { id: 'highest', name: 'Highest Rating' },
  { id: 'lowest', name: 'Lowest Rating' }
];




export default function ReviewManagementHeader() {
  const [selectedSort, setSelectedSort] = useState('newest');
  const {
    isRepliedReviewsHidden,
    setIsRepliedReviewsHidden,
    ratingsFilter,
    setRatingsFilter,
    sortFilter,
    setSortFilter,
    locations,
    locationsFilter,
    setLocationsFilter,
    syncingReviews,
    setSyncingReviews,
    reviews,
    setReviews,
    bulkOperationStates,
    setBulkOperationStates
  } = useReviewStore();

  const handleBulkAIGeneration = async () => {
    // Only select reviews that don't have a draft response and aren't under operation
    const availableReviews = useReviewStore.getState().getAvailableReviewsForBulkOperation();
    const unrespondedReviews = availableReviews.filter(r => !r.draft_reply_comment && !r.reply_comment);
    const reviewIds = unrespondedReviews.map(r => r.review_id);
    
    if (reviewIds.length === 0) {
      toast({ 
        title: "No reviews to process", 
        description: "All reviews either have responses, drafts, or are being processed.",
        variant: "default"
      });
      return;
    }
    
    // Update bulk operation states
    setBulkOperationStates({ isGeneratingAI: true });
    
    // Immediately update local state to show generating status for all selected reviews
    setReviews(reviews.map(r => 
      reviewIds.includes(r.review_id) 
        ? { 
            ...r, 
            ai_response_status: AiResponseStatusEnum.GENERATING
          }
        : r
    ));

    try {
      const response = await GmbService.gmbReviewsAiGenerateCreate({
        review_ids: reviewIds,
        save_as_draft: true // Set to true to save as draft
      } as AIGenerationRequestRequest);

      console.log("Bulk AI Generation Response:", response);

      // Check if the request was accepted
      if (response.success) {
        toast({
          title: "AI Generation Started",
          description: `Generating responses for ${reviewIds.length} reviews. Please refresh in a few moments.`,
          variant: "default"
        });
        return;
      }

      // If we get here, the request wasn't accepted
      throw new Error("Failed to start AI generation");
    } catch (error: any) {
      // On error, reset the AI generation status for the affected reviews
      setReviews(reviews.map(r => 
        reviewIds.includes(r.review_id)
          ? { 
              ...r, 
              ai_response_status: AiResponseStatusEnum.ERROR
            }
          : r
      ));

      toast({
        title: "Error Starting AI Generation",
        description: error?.message || "Failed to start AI generation.",
        variant: "destructive"
      });
    } finally {
      setBulkOperationStates({ isGeneratingAI: false });
    }
  };

  const handleBulkPublish = async () => {
    // Only select reviews that have drafts and aren't under any operation
    const availableReviews = useReviewStore.getState().getAvailableReviewsForBulkOperation();
    let draftReviews = availableReviews.filter(r => r.draft_reply_comment && !r.reply_comment);
    
    // Filter by location if a specific location is selected
    if (locationsFilter !== "" && locationsFilter !== "All Locations") {
      draftReviews = draftReviews.filter(r => r.location_resource_name === locationsFilter);
    }
    
    const reviewIds = draftReviews.map(r => r.review_id);
    
    if (reviewIds.length === 0) {
      const locationSpecificMessage = locationsFilter !== "" && locationsFilter !== "All Locations"
        ? "No drafts available for the selected location or all drafts are being processed."
        : "No drafts available for publishing or all drafts are being processed.";
      
      toast({ 
        title: "No drafts to publish", 
        description: locationSpecificMessage,
        variant: "default"
      });
      return;
    }
    
    setBulkOperationStates({ isBulkPublishing: true });
    
    // Immediately update local state to show queued status
    setReviews(reviews.map(r => 
      reviewIds.includes(r.review_id)
        ? { ...r, reply_publish_status: ReplyPublishStatusEnum.QUEUED }
        : r
    ));
    
    try {
      const response = await GmbService.gmbReviewsBulkPublishDraftsCreate({
        review_ids: reviewIds
      } as BulkPublishRequestRequest);
      
      const locationName = locationsFilter !== "" && locationsFilter !== "All Locations"
        ? locations.find(loc => loc.resource_name === locationsFilter)?.title || "selected location"
        : "all locations";
      
      toast({
        title: "Replies Queued",
        description: `Queued ${response.queued_count || reviewIds.length} replies for publication for ${locationName}. Please refresh in a few moments.`,
        variant: "default"
      });
    } catch (error: any) {
      // Revert status on error
      setReviews(reviews.map(r => 
        reviewIds.includes(r.review_id) 
          ? { ...r, reply_publish_status: ReplyPublishStatusEnum.FAILED }
          : r
      ));
      
      console.error('Bulk publish error:', error);
      toast({
        title: "Error Publishing Drafts",
        description: error?.message || "Failed to publish draft replies.",
        variant: "destructive",
      });
    } finally {
      setBulkOperationStates({ isBulkPublishing: false });
    }
  };

  // Count drafts that can be published (have drafts and not under operation)
  // Filter by location if a specific location is selected
  const getPublishableDraftCount = () => {
    let availableReviews = useReviewStore.getState().getAvailableReviewsForBulkOperation()
      .filter(review => review.draft_reply_comment && !review.reply_comment);
    
    if (locationsFilter !== "" && locationsFilter !== "All Locations") {
      availableReviews = availableReviews.filter(review => review.location_resource_name === locationsFilter);
    }
    
    return availableReviews.length;
  };

  const publishableDraftCount = getPublishableDraftCount();
  
  // Get the selected location name for button text
  const selectedLocationName = locationsFilter !== "" && locationsFilter !== "All Locations"
    ? locations.find(loc => loc.resource_name === locationsFilter)?.title
    : null;

  return (
    <div className="mb-6 w-full">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">Review Management</h1>
          <p className="text-muted-foreground text-sm">
            Manage and respond to reviews across all your Google Business locations
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 flex-1">
            <Button
              onClick={handleBulkAIGeneration}
              disabled={bulkOperationStates.isGeneratingAI || reviews.length === 0}
              variant="outline" 
              className="flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              {bulkOperationStates.isGeneratingAI ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Generating AI Responses...</span>
                  <span className="sm:hidden">Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-yellow-500" />
                  <span className="hidden lg:inline">Generate AI Responses</span>
                  <span className="lg:hidden">Generate AI</span>
                </>
              )}
            </Button>
            <Button
              onClick={handleBulkPublish}
              disabled={bulkOperationStates.isBulkPublishing || publishableDraftCount === 0}
              variant="default"
              className="flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              {bulkOperationStates.isBulkPublishing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Publishing...</span>
                  <span className="sm:hidden">Publishing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span className="hidden lg:inline">
                    {selectedLocationName 
                      ? `Publish Drafts for ${selectedLocationName} (${publishableDraftCount})`
                      : `Publish All Drafts (${publishableDraftCount})`
                    }
                  </span>
                  <span className="lg:hidden">Publish ({publishableDraftCount})</span>
                </>
              )}
            </Button>
            <Button
              disabled={syncingReviews}
              onClick={() => {
                try {
                  setSyncingReviews(true);
                  GmbService.gmbReviewsSyncCreate().then((res) => {
                    console.log("reviews synced");
                    console.log(res);
                    toast({
                      title:"Reviews Synced",
                      description:"Reviews have been synced successfully.",
                      variant:"default",
                    })
                    setSyncingReviews(false);
                  })
                } catch (error) {
                  console.log(error);
                  toast({
                    title: "Error Syncing Reviews",
                    variant: "destructive",
                    description: "Failed to sync reviews. Please try again later.",
                  })
                  setSyncingReviews(false);
                }
              }}
              variant="outline" 
              className="flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <RefreshCw className={`w-4 h-4 ${syncingReviews ? "animate-spin" : ""}`} />
              <span className="hidden lg:inline">{syncingReviews ? "Syncing..." : "Sync Reviews"}</span>
              <span className="lg:hidden">{syncingReviews ? "Syncing..." : "Sync"}</span>
            </Button>
          </div>
          <div className="flex items-center justify-center sm:justify-end gap-2 px-3 py-2 bg-muted/30 rounded-md">
            <span className="text-xs font-medium text-muted-foreground">ON</span>
            <Switch 
              checked={isRepliedReviewsHidden} 
              onCheckedChange={(checked) => setIsRepliedReviewsHidden(checked)} 
            />
            <EyeOff className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground hidden sm:inline">Hide Responded</span>
            <span className="text-xs text-muted-foreground sm:hidden">Hide</span>
          </div>
        </div>
      </div>
      <Card className="mb-2">
        <CardContent className="py-4 flex flex-col gap-4">
          <div className="w-full">
            <Select
              disabled={locations.length == 0}
              value={locationsFilter} 
              onValueChange={(value) => {
                setLocationsFilter(value);
              }}
            >
              <SelectTrigger className="w-auto min-w-[200px]">
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem key="all" value="All Locations">All Locations</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc.resource_name} value={loc.resource_name}>{loc.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full">
            <Select value={ratingsFilter} onValueChange={(value) => setRatingsFilter(value)}>
              <SelectTrigger className="w-auto min-w-[120px]">
                <SelectValue placeholder="All Ratings" />
              </SelectTrigger>
              <SelectContent>
                {ratings.map((r) => (
                  <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortFilter} onValueChange={(value) => setSortFilter(value)}>
              <SelectTrigger className="w-auto min-w-[160px]">
                <SelectValue placeholder="Newest First" />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
