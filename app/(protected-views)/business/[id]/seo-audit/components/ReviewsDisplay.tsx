import React from 'react';
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Star, Check, AlertTriangle } from "lucide-react";
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';

interface ReviewItem {
  id?: string;
  rating?: number;
  date?: string;
  isoDate?: string;
  snippet?: string;
  likes?: number;
  user?: {
    name?: string;
    thumbnail?: string;
    link?: string;
    reviews?: number;
    photos?: number;
  };
  businessResponse?: {
    snippet?: string;
    date?: string;
    isoDate?: string;
  } | null;
}

interface ReviewsDisplayProps {
  currentAudit: AuditResult | null;
}

function ReviewsDisplayComponent({ currentAudit }: ReviewsDisplayProps) {
  if (!currentAudit) {
    return null;
  }

  const isProcessing = currentAudit.status === Status316Enum.PROCESSING;
  
  if (!isProcessing && (
      !('reviews_sample' in currentAudit) || 
      !Array.isArray((currentAudit as any).reviews_sample) || 
      (currentAudit as any).reviews_sample.length === 0)) {
    return null;
  }

  const reviewsSample = isProcessing ? [] : (currentAudit as any).reviews_sample as ReviewItem[];
  const issues = (!isProcessing && 
    'issues_identified' in currentAudit && 
    Array.isArray((currentAudit as any).issues_identified)) 
    ? (currentAudit as any).issues_identified as string[] 
    : [];

  if (isProcessing) {
    return (
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-gray-200 rounded-2xl blur-xl opacity-30 group-hover:opacity-40 transition-opacity"></div>
        <div className="relative bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
          <Skeleton className="h-6 w-80 mb-4" />
          
          {/* Review Analysis Badges */}
          <div className="flex flex-wrap gap-2 mb-6">
            <div className="bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 text-blue-600" />
              <div className="flex items-baseline gap-1">
                <Skeleton className="h-4 w-8" />
                <span className="text-xs text-gray-600">Reviews Analyzed</span>
              </div>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-green-600" />
              <div className="flex items-baseline gap-1">
                <Skeleton className="h-4 w-8" />
                <span className="text-xs text-gray-600">Response Rate</span>
              </div>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <div className="flex items-baseline gap-1">
                <Skeleton className="h-4 w-8" />
                <span className="text-xs text-gray-600">Unanswered</span>
              </div>
            </div>
          </div>
          
          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border-b pb-4 last:border-b-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-start gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div>
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center">
                          {[...Array(5)].map((_, starIndex) => (
                            <Star
                              key={starIndex}
                              className="h-3 w-3 text-gray-300"
                            />
                          ))}
                        </div>
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                  </div>
                </div>
                <Skeleton className="h-4 w-full mt-3" />
                <Skeleton className="h-4 w-3/4 mt-1" />
                <Skeleton className="h-4 w-1/2 mt-1" />
                <div className="mt-3 flex items-center gap-2">
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-gray-200 rounded-2xl blur-xl opacity-30 group-hover:opacity-40 transition-opacity"></div>
      <div className="relative bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recent Reviews Analysis
        </h3>
        
        {/* Review Analysis Badges */}
        {currentAudit.review_stats && (
          <div className="flex flex-wrap gap-2 mb-6">
            <div className="bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 text-blue-600" />
              <div className="flex items-baseline gap-1">
                <span className="text-base font-semibold text-gray-900">
                  {currentAudit.review_stats?.total_reviews || 0}
                </span>
                <span className="text-xs text-gray-600">Reviews Analyzed</span>
              </div>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-green-600" />
              <div className="flex items-baseline gap-1">
                <span className="text-base font-semibold text-gray-900">
                  {currentAudit.review_stats?.response_rate || 0}%
                </span>
                <span className="text-xs text-gray-600">Response Rate</span>
              </div>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <div className="flex items-baseline gap-1">
                <span className="text-base font-semibold text-gray-900">
                  {currentAudit.review_stats?.unanswered_reviews || 0}
                </span>
                <span className="text-xs text-gray-600">Unanswered</span>
              </div>
            </div>
          </div>
        )}
        
        {/* Issues Identified Section */}
        {issues.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <h4 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Issues Found in Recent Reviews
            </h4>
            <div className="flex flex-wrap gap-2">
              {issues.map((issue, index) => (
                <div
                  key={index}
                  className="bg-white border border-amber-200 rounded-full px-3 py-1.5 flex items-center gap-2"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
                  <p className="text-sm text-gray-700">{issue}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Accordion */}
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="reviews" className="border-none">
            <AccordionTrigger className="hover:no-underline">
              <span className="text-base font-medium text-gray-900">
                View Reviews (showing {Math.min(10, reviewsSample.length)} of {(currentAudit as any).reviews_fetched || reviewsSample.length} latest reviews)
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {reviewsSample.slice(0, 10).map((review, index) => (
                  <div key={review.id || index} className="border-b pb-4 last:border-b-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-start gap-3">
                        {review.user?.thumbnail && (
                          <img
                            src={review.user.thumbnail}
                            alt={review.user.name || 'User'}
                            className="w-10 h-10 rounded-full"
                          />
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900">
                              {review.user?.name || 'Anonymous'}
                            </span>
                            {review.user?.reviews && review.user.reviews > 0 && (
                              <span className="text-xs text-gray-500">
                                • {review.user.reviews} reviews
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex items-center">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${
                                    i < (review.rating || 0)
                                      ? 'text-yellow-500 fill-current'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-xs text-gray-500">{review.date || 'Unknown date'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {review.snippet && (
                      <p className="text-sm text-gray-700 mt-3 leading-relaxed">{review.snippet}</p>
                    )}
                    {review.businessResponse && review.businessResponse.snippet && (
                      <div className="mt-3 ml-8 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                        <div className="flex items-start gap-2">
                          <span className="text-xs font-medium text-blue-700">Business Response:</span>
                          <span className="text-xs text-gray-500">{review.businessResponse.date}</span>
                        </div>
                        <p className="text-sm text-gray-700 mt-1">{review.businessResponse.snippet}</p>
                      </div>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      {!review.businessResponse && (
                        <Badge variant="outline" className="text-xs text-orange-600 border-orange-600">
                          No response
                        </Badge>
                      )}
                      {review.likes && review.likes > 0 && (
                        <span className="text-xs text-gray-500">
                          {review.likes} {review.likes === 1 ? 'like' : 'likes'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {reviewsSample.length > 10 && (
                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-500">
                    Showing 10 of {reviewsSample.length} reviews
                  </p>
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}

export const ReviewsDisplay = React.memo(ReviewsDisplayComponent);