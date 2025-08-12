import { create } from 'zustand';
import { Location, Review, ReplyPublishStatusEnum, AiResponseStatusEnum } from '@/lib/api/generated';

interface BulkOperationStates {
  isGeneratingAI: boolean;
  isBulkPublishing: boolean;
  selectedReviewIds: string[];
}

// Helper function to check if a review is under operation
export const isReviewUnderOperation = (review: Review): boolean => {
  return (
    review.ai_response_status === AiResponseStatusEnum.GENERATING ||
    review.reply_publish_status === ReplyPublishStatusEnum.QUEUED ||
    review.reply_publish_status === ReplyPublishStatusEnum.PUBLISHING ||
    review.reply_publish_status === ReplyPublishStatusEnum.DELETING
  );
};

interface ReviewStoreState {
  reviews: Review[];
  setReviews: (reviews: Review[]) => void;
  filteredReviews:Review[];
  setFilteredReviews: (reviews: Review[]) => void;
  loadingReviews:boolean;
  setLoadingReviews: (loadingReviews: boolean) => void;
  totalPages:number;
  setTotalPages: (totalPages: number) => void;
  currentPage:number;
  setCurrentPage: (currentPage: number) => void;
  isRepliedReviewsHidden:boolean;
  setIsRepliedReviewsHidden: (isRepliedReviewsHidden: boolean) => void;
  ratingsFilter:string;
  setRatingsFilter: (ratingsFilter: string) => void;
  sortFilter:string;
  setSortFilter: (sortFilter: string) => void;
  locations:Location[];
  setLocations: (locations: Location[]) => void;
  locationsFilter:string;
  setLocationsFilter: (locationsFilter: string) => void;
  syncingReviews:boolean;
  setSyncingReviews: (syncingReviews: boolean) => void;
  
  // Bulk operation states
  bulkOperationStates: BulkOperationStates;
  setBulkOperationStates: (states: Partial<BulkOperationStates>) => void;
  
  // Helper function to get available reviews for bulk operations
  getAvailableReviewsForBulkOperation: () => Review[];
}

export const useReviewStore = create<ReviewStoreState>((set, get) => ({
  reviews: [],
  setReviews: (reviews) => set({ reviews }),
  filteredReviews: [],
  setFilteredReviews: (reviews) => set({ filteredReviews: reviews }),
  loadingReviews:false,
  setLoadingReviews: (loadingReviews) => set({ loadingReviews }),
  totalPages:2,
  setTotalPages: (totalPages) => set({ totalPages }),
  currentPage:1,
  setCurrentPage: (currentPage) => set({ currentPage }),
  isRepliedReviewsHidden:true,
  setIsRepliedReviewsHidden: (isRepliedReviewsHidden) => set({ isRepliedReviewsHidden }),
  ratingsFilter:"",
  setRatingsFilter: (ratingsFilter) => set({ ratingsFilter }),
  sortFilter:"",
  setSortFilter: (sortFilter) => set({ sortFilter }),
  locations:[],
  setLocations: (locations) => set({ locations }),
  locationsFilter:"",
  setLocationsFilter: (locationsFilter) => set({ locationsFilter }),
  syncingReviews:false,
  setSyncingReviews: (syncingReviews) => set({ syncingReviews }),
  
  // Bulk operation states
  bulkOperationStates: {
    isGeneratingAI: false,
    isBulkPublishing: false,
    selectedReviewIds: [],
  },
  setBulkOperationStates: (states) => set((currentState) => ({
    bulkOperationStates: { ...currentState.bulkOperationStates, ...states }
  })),
  
  // Helper function to get reviews available for bulk operations
  getAvailableReviewsForBulkOperation: () => {
    const state = get();
    return state.reviews.filter(review => !isReviewUnderOperation(review));
  }
}));
