import { useState, useEffect, useCallback } from 'react';
import { GmbService, Location, OpenAPI, PaginatedLocationList, Review, ReplyPublishStatusEnum, AiResponseStatusEnum } from '@/lib/api/generated';
import { toast } from '@/components/hooks/use-toast';
import { useReviewStore } from '../store/reviewStore';

export default function useReviewLogic() {
  const {
    reviews,
    setReviews,
    setFilteredReviews,
    loadingReviews,
    setLoadingReviews,
    isRepliedReviewsHidden,
    ratingsFilter,
    sortFilter,
    totalPages,
    setTotalPages,
    currentPage,
    setCurrentPage,
    setLocations,
    locationsFilter,
    syncingReviews
  } = useReviewStore();

  const REVIEWS_PER_PAGE = 20;
  const POLLING_INTERVAL = 10000; // 10 seconds

  // Function to merge new reviews with existing ones
  const mergeReviews = (existingReviews: Review[], newReviews: Review[]): Review[] => {
    const mergedReviews = [...existingReviews];
    
    newReviews.forEach(newReview => {
      const existingIndex = mergedReviews.findIndex(r => r.review_id === newReview.review_id);
      if (existingIndex !== -1) {
        // Update existing review if it has changed
        if (JSON.stringify(mergedReviews[existingIndex]) !== JSON.stringify(newReview)) {
          mergedReviews[existingIndex] = newReview;
        }
      } else {
        // Add new review if it doesn't exist
        mergedReviews.push(newReview);
      }
    });
    
    return mergedReviews;
  };

  // Function to fetch reviews
  const fetchReviews = useCallback(async (isPolling = false) => {
    try {
      if (!isPolling) setLoadingReviews(true);
      
      console.log(`[useReviewLogic] ${isPolling ? 'Polling for' : 'Fetching'} reviews from API...`);
      const data = await GmbService.gmbReviewsList();
      
      // Merge new data with existing data
      const mergedReviews = mergeReviews(reviews, data.results);
      setReviews(mergedReviews);
      
      console.log(`[useReviewLogic] Reviews ${isPolling ? 'updated' : 'fetched'} successfully:`, data);
      if (!isPolling) setLoadingReviews(false);
    } catch (error) {
      console.log(`[useReviewLogic] Error while ${isPolling ? 'polling' : 'fetching'} reviews:`, error);
      if (!isPolling) {
        toast({
          title: `Error: ${error}`,
          description: "Failed to fetch reviews",
          variant: "destructive",
        });
        setReviews([]);
        setLoadingReviews(false);
      }
    }
  }, [reviews, setReviews, setLoadingReviews]);

  // Initial fetch
  useEffect(() => {
    fetchReviews();
  }, [syncingReviews]);

  // Set up polling
  useEffect(() => {
    const pollInterval = setInterval(() => {
      fetchReviews(true);
    }, POLLING_INTERVAL);

    // Cleanup on unmount
    return () => clearInterval(pollInterval);
  }, [fetchReviews]);

  //fetching the locations for the location filter seperately.
  useEffect(()=>{
    GmbService.gmbLocationsList().then((res)=>{
      console.log("[useReviewLogic] Fetching locations for filter...");
      console.log("[useReviewLogic] Locations fetched:", res);
      setLocations([...res as unknown as Location[]]);
    })
  },[])

  // Filter reviews whenever reviews array or filter conditions change
  useEffect(() => {
    function filterReviews() {
      console.log(`[useReviewLogic] Applying filters: isRepliedReviewsHidden=${isRepliedReviewsHidden}, ratingsFilter='${ratingsFilter}', sortFilter='${sortFilter}', locationsFilter='${locationsFilter}', currentPage=${currentPage}`);

      let tempFilteredReviews = [...reviews];

      // Filtering the reviews based on the replied reviews hidden filter
      if (isRepliedReviewsHidden === true) {
        tempFilteredReviews = tempFilteredReviews.filter((review) => {
          return !review.reply_comment || review.reply_publish_status === ReplyPublishStatusEnum.DELETING; // Show reviews without replies or those being deleted
        });
      }
      
      // Filtering the reviews based on the ratings filter
      if (ratingsFilter !== "") {
        tempFilteredReviews = tempFilteredReviews.filter((review) => {
          if (ratingsFilter === "all") {
            return true;
          }
          return review.star_rating === Number(ratingsFilter);
        });
      }

      // Sorting the reviews based on the sort filter
      if (sortFilter !== "") {
        if (sortFilter === "newest") {
          tempFilteredReviews = tempFilteredReviews.sort((a, b) => new Date(b.update_time).getTime() - new Date(a.update_time).getTime());
        } else if (sortFilter === "oldest") {
          tempFilteredReviews = tempFilteredReviews.sort((a, b) => new Date(a.update_time).getTime() - new Date(b.update_time).getTime());
        } else if (sortFilter === "highest") {
          tempFilteredReviews = tempFilteredReviews.sort((a, b) => b.star_rating - a.star_rating);
        } else if (sortFilter === "lowest") {
          tempFilteredReviews = tempFilteredReviews.sort((a, b) => a.star_rating - b.star_rating);
        }
      }

      // Filtering the reviews based on the location filter
      if (locationsFilter !== "" && locationsFilter !== "All Locations") {
        tempFilteredReviews = tempFilteredReviews.filter((review) => review.location_resource_name === locationsFilter);
      }

      // Handling an edge case where the current page is greater than the total pages after filters change
      if(currentPage > Math.ceil(tempFilteredReviews.length / REVIEWS_PER_PAGE)){
        setCurrentPage(1);
      }
      
      // Setting the total pages to show pagination controls
      setTotalPages(Math.ceil(tempFilteredReviews.length / REVIEWS_PER_PAGE));

      // Slicing the reviews for the current page
      tempFilteredReviews = tempFilteredReviews.slice((currentPage - 1) * REVIEWS_PER_PAGE, currentPage * REVIEWS_PER_PAGE);

      setFilteredReviews(tempFilteredReviews);
    }

    filterReviews();
  }, [currentPage, reviews, isRepliedReviewsHidden, ratingsFilter, sortFilter, locationsFilter])

  return { reviews, currentPage, setCurrentPage, totalPages, loadingReviews };
}