import { Review } from "@/lib/api/generated";
import ReviewComponent from "./Review";
import { RefreshCw, Search, Check, Filter } from "lucide-react";
import { useReviewStore } from "../store/reviewStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReviewList() {
    const {
        filteredReviews,
        setFilteredReviews,
        loadingReviews,
        isRepliedReviewsHidden,
        setIsRepliedReviewsHidden,
        reviews
    } = useReviewStore();

    // Generate appropriate empty state message based on filters
    const renderEmptyState = () => {
        if (filteredReviews.length === 0) {
            // Case 1: No reviews at all
            if (reviews.length === 0) {
                return (
                    <Card className="w-full max-w-xl mx-auto mt-8">
                        <CardHeader>
                            <CardTitle className="text-center">No Reviews Found</CardTitle>
                            <CardDescription className="text-center">There are no reviews available for your business yet.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex justify-center pb-6">
                            <Search className="h-16 w-16 text-muted-foreground" />
                        </CardContent>
                    </Card>
                );
            }
            
            // Case 2: All reviews are hidden because of 'Hide Responded' filter
            if (isRepliedReviewsHidden && reviews.some(r => r.reply_comment)) {
                return (
                    <Card className="w-full max-w-xl mx-auto mt-8">
                        <CardHeader>
                            <CardTitle className="text-center">All Reviews Have Responses</CardTitle>
                            <CardDescription className="text-center">
                                All reviews have been responded to or are being published.
                            </CardDescription>
                        </CardHeader>
                       
                        <CardFooter className="flex justify-center">
                            <Button 
                                variant="outline" 
                                onClick={() => setIsRepliedReviewsHidden(false)}
                            >
                                Show All Reviews
                            </Button>
                        </CardFooter>
                    </Card>
                );
            }
            
            // Case 3: Generic no results
            return (
                <Card className="w-full max-w-xl mx-auto mt-8">
                    <CardHeader>
                        <CardTitle className="text-center">No Matching Reviews</CardTitle>
                        <CardDescription className="text-center">Try adjusting your filters to see more reviews.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <Filter className="h-16 w-16 text-muted-foreground" />
                    </CardContent>
                </Card>
            );
        }
        
        // Has reviews to display
        return (
            <div className="flex flex-col justify-start items-center gap-y-3 w-full">
                {filteredReviews.map((review) => (
                    <ReviewComponent key={review.review_id} review={review} />
                ))}
            </div>
        );
    };

    return (
        <div className="w-full flex flex-col justify-start items-center">
            {
                loadingReviews ?
                    <div className="mt-10">
                        <RefreshCw className="w-12 h-12 animate-spin text-gray-400" />
                    </div> :
                    renderEmptyState()
            }
        </div>
    );
}