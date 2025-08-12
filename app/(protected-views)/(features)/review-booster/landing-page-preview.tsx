"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, ArrowRight, MessageSquare, ExternalLink } from 'lucide-react';

interface LandingPagePreviewProps {
  businessName?: string;
  businessLogo?: string;
}

export default function LandingPagePreview({ 
  businessName = "Acme Services",
  businessLogo
}: LandingPagePreviewProps) {
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [showThankYou, setShowThankYou] = useState(false);

  const handleRatingSelect = (rating: number) => {
    setSelectedRating(rating);
  };

  const handleSubmit = () => {
    setShowThankYou(true);
  };

  const renderStars = () => {
    return [...Array(5)].map((_, index) => {
      const starNumber = index + 1;
      const isSelected = starNumber <= selectedRating;
      const isHovered = starNumber <= hoveredRating;
      
      return (
        <button
          key={index}
          type="button"
          onClick={() => handleRatingSelect(starNumber)}
          onMouseEnter={() => setHoveredRating(starNumber)}
          onMouseLeave={() => setHoveredRating(0)}
          className={`text-4xl transition-colors duration-200 ${
            isSelected || isHovered ? 'text-yellow-400' : 'text-slate-300'
          } hover:text-yellow-400`}
        >
          <Star 
            className={`w-12 h-12 ${
              isSelected || isHovered ? 'fill-current' : ''
            }`} 
          />
        </button>
      );
    });
  };

  if (showThankYou) {
    return (
      <div className="max-w-md mx-auto">
        <Card className="border-slate-200 shadow-lg">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="w-8 h-8 text-blue-600 fill-current" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Thank You!</h2>
            <p className="text-slate-600 mb-6">
              {selectedRating > 3 
                ? "Your review has been submitted to Google. We appreciate your feedback!"
                : "Thank you for your feedback. We'll use it to improve our service."
              }
            </p>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white w-full">
              Close
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <Card className="border-slate-200 shadow-lg">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            {businessLogo ? (
              <img src={businessLogo} alt={businessName} className="w-12 h-12 rounded-full" />
            ) : (
              <span className="text-2xl font-bold text-slate-600">
                {businessName.charAt(0)}
              </span>
            )}
          </div>
          <CardTitle className="text-2xl text-slate-900">{businessName}</CardTitle>
          <p className="text-slate-600">How was your experience?</p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {!selectedRating ? (
            <div className="text-center">
              <p className="text-slate-700 mb-6">Please rate your experience:</p>
              <div className="flex justify-center space-x-2 mb-4">
                {renderStars()}
              </div>
              <p className="text-sm text-slate-500">Tap a star to rate</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <div className="flex justify-center space-x-1 mb-2">
                  {renderStars()}
                </div>
                <p className="text-lg font-medium text-slate-900">
                  {selectedRating === 5 && "Excellent!"}
                  {selectedRating === 4 && "Great!"}
                  {selectedRating === 3 && "Good"}
                  {selectedRating === 2 && "Fair"}
                  {selectedRating === 1 && "Poor"}
                </p>
              </div>

              {selectedRating > 3 ? (
                // High rating (4-5 stars) - Direct to Google
                <div className="space-y-4">
                  <div className="bg-blue-50 p-4 rounded-lg text-center">
                    <h3 className="font-semibold text-blue-900 mb-2">
                      Share your experience with others!
                    </h3>
                    <p className="text-sm text-blue-700 mb-4">
                      Help other customers find us by leaving a review on Google.
                    </p>
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                      onClick={() => {
                        // In real implementation, this would redirect to Google review page
                        window.open('https://g.page/acme-services/review', '_blank');
                      }}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Leave Google Review
                    </Button>
                  </div>
                  
                  <div className="text-center">
                    <Button 
                      variant="outline" 
                      className="border-slate-200 text-slate-600"
                      onClick={handleSubmit}
                    >
                      Maybe Later
                    </Button>
                  </div>
                </div>
              ) : (
                // Low rating (1-3 stars) - Collect private feedback
                <div className="space-y-4">
                  <div className="bg-slate-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-slate-900 mb-2">
                      Help us improve
                    </h3>
                    <p className="text-sm text-slate-600 mb-4">
                      We'd love to hear your feedback so we can make your next experience better.
                    </p>
                    <Textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Tell us what went wrong..."
                      className="border-slate-200 min-h-[100px]"
                    />
                  </div>
                  
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                    onClick={handleSubmit}
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Send Feedback
                  </Button>
                </div>
              )}

              <div className="text-center">
                <button
                  onClick={() => setSelectedRating(0)}
                  className="text-sm text-slate-500 hover:text-slate-700"
                >
                  Change rating
                </button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 