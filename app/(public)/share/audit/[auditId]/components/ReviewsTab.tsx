import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Users, MessageCircle, AlertTriangle } from "lucide-react";
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { auditTheme } from '@/lib/styles/audit-theme';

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

interface ReviewsTabProps {
  auditData: AuditResult;
}

export const ReviewsTab = ({ auditData }: ReviewsTabProps) => {
  const reviewAnalysis = (auditData as any).review_analysis;
  const reviewsSample = (auditData as any).reviews_sample || [];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card className={auditTheme.components.card}>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="p-2 bg-amber-50 rounded-lg mx-auto mb-2 w-fit">
                <Star className="h-5 w-5 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-neutral-900">{auditData.review_stats?.average_rating?.toFixed(1) || '0.0'}</div>
              <div className="text-xs text-neutral-500">Average Rating</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={auditTheme.components.card}>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="p-2 bg-primary-50 rounded-lg mx-auto mb-2 w-fit">
                <Users className="h-5 w-5 text-primary-600" />
              </div>
              <div className="text-2xl font-bold text-neutral-900">{auditData.review_stats?.total_reviews || 0}</div>
              <div className="text-xs text-neutral-500">Total Reviews</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={auditTheme.components.card}>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="p-2 bg-green-50 rounded-lg mx-auto mb-2 w-fit">
                <MessageCircle className="h-5 w-5 text-green-600" />
              </div>
              <div className="text-2xl font-bold text-neutral-900">{auditData.review_stats?.response_rate || 0}%</div>
              <div className="text-xs text-neutral-500">Response Rate</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={auditTheme.components.card}>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="p-2 bg-red-50 rounded-lg mx-auto mb-2 w-fit">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div className="text-2xl font-bold text-neutral-900">{auditData.review_stats?.unanswered_reviews || 0}</div>
              <div className="text-xs text-neutral-500">Unanswered</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {reviewAnalysis?.rating_distribution && (
        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-neutral-900">Rating Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = reviewAnalysis.rating_distribution[rating] || 0;
                const total = auditData?.review_stats?.total_reviews || 1;
                const percentage = (count / total) * 100;
                
                return (
                  <div key={rating} className="flex items-center gap-4">
                    <div className="flex items-center gap-1 w-16">
                      <span className="text-sm font-medium">{rating}</span>
                      <Star className="h-3 w-3 text-amber-500 fill-current" />
                    </div>
                    <div className="flex-1 bg-neutral-200 rounded-full h-4 relative overflow-hidden">
                      <div
                        className="bg-blue-400 h-full rounded-full transition-all duration-300"
                        style={{ 
                          width: `${Math.max(percentage, count > 0 ? 2 : 0)}%`,
                          minWidth: count > 0 ? '8px' : '0px'
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium w-12 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {reviewAnalysis?.sentiment_breakdown && (
        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-neutral-900">Sentiment Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div className="text-xl font-bold text-neutral-900">
                  {reviewAnalysis.sentiment_breakdown.positive || 0}
                </div>
                <div className="text-xs text-neutral-500">Positive</div>
              </div>
              <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div className="text-xl font-bold text-neutral-900">
                  {reviewAnalysis.sentiment_breakdown.neutral || 0}
                </div>
                <div className="text-xs text-neutral-500">Neutral</div>
              </div>
              <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div className="text-xl font-bold text-neutral-900">
                  {reviewAnalysis.sentiment_breakdown.negative || 0}
                </div>
                <div className="text-xs text-neutral-500">Negative</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {reviewsSample.length > 0 && (
        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-neutral-900">Recent Reviews</CardTitle>
            <CardDescription className="text-xs text-neutral-500">
              Showing {Math.min(10, reviewsSample.length)} of {auditData.review_stats?.total_reviews || 0} latest reviews
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reviewsSample.slice(0, 10).map((review: ReviewItem, index: number) => (
                <div key={review.id || index} className="border-b border-neutral-200 pb-3 last:border-b-0">
                  <div className="flex items-start gap-3">
                    {review.user?.thumbnail && (
                      <img 
                        src={review.user.thumbnail} 
                        alt={review.user.name || 'User'} 
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm text-neutral-900">
                          {review.user?.name || 'Anonymous'}
                        </span>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < (review.rating || 0)
                                  ? 'text-amber-500 fill-current'
                                  : 'text-neutral-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-neutral-500">{review.date}</span>
                      </div>
                      {review.snippet && (
                        <p className="text-sm text-neutral-700 leading-relaxed mb-2">{review.snippet}</p>
                      )}
                      {review.businessResponse && review.businessResponse.snippet && (
                        <div className="ml-4 p-2 bg-neutral-50 rounded-lg border-l-2 border-primary-500">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-primary-700">Business Response</span>
                            <span className="text-xs text-neutral-500">{review.businessResponse.date}</span>
                          </div>
                          <p className="text-sm text-neutral-700">{review.businessResponse.snippet}</p>
                        </div>
                      )}
                      {!review.businessResponse && (
                        <Badge variant="outline" className="text-xs text-amber-600 border-amber-600">
                          No response
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
};