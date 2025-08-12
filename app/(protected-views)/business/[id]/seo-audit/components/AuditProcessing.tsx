import React from 'react';
import { Loader2, Clock } from "lucide-react";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';

interface AuditProcessingProps {
  business: UnifiedBusiness;
  currentAudit: AuditResult | null;
}

function AuditProcessingComponent({ business, currentAudit }: AuditProcessingProps) {
  const isPending = currentAudit?.status === Status316Enum.PENDING;
  const isProcessing = currentAudit?.status === Status316Enum.PROCESSING;
  
  // Check if we have any reviews fetched to determine if we're in the initial loading phase
  const hasStartedAnalysis = currentAudit?.reviews_fetched !== undefined && currentAudit.reviews_fetched > 0;
  const isInitialLoading = isProcessing && !hasStartedAnalysis;

  return (
    <div className="space-y-6">
      {/* Business Information at Top */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-200 to-blue-300 rounded-2xl blur-xl opacity-50 group-hover:opacity-60 transition-opacity"></div>
        <div className="relative bg-gradient-to-br from-blue-50 via-white to-blue-50 border border-blue-200 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {business?.name}
              </h3>
              <p className="text-gray-600 mb-4">{business?.address}</p>
              <div className="flex items-center gap-4 text-sm">
                <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                  Audit started at {currentAudit?.created_at ? new Date(currentAudit.created_at).toLocaleTimeString() : new Date().toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start gap-3">
          {isPending ? (
            <Clock className="h-5 w-5 text-blue-600 mt-1" />
          ) : (
            <Loader2 className="h-5 w-5 text-blue-600 animate-spin mt-1" />
          )}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {isPending 
                ? 'Preparing Your Audit...' 
                : isInitialLoading 
                  ? 'Your Audit is Loading...' 
                  : 'Analyzing Your Reviews...'
              }
            </h3>
            <div className="space-y-2">
              <p className="text-sm text-gray-700">
                {isPending 
                  ? 'Your audit is being prepared and will start processing shortly.'
                  : isInitialLoading
                    ? 'Setting up your audit and preparing to analyze your business data.'
                    : 'We\'re fetching and analyzing your recent reviews to provide insights on how they impact your local search rankings.'
                }
              </p>
              {isProcessing && currentAudit?.reviews_fetched !== undefined && currentAudit.reviews_fetched > 0 && (
                <div className="mt-3">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600">Reviews analyzed</span>
                    <span className="font-medium text-blue-600">
                      {currentAudit.reviews_fetched}
                      {currentAudit.total_reviews && ` / ${currentAudit.total_reviews}`}
                    </span>
                  </div>
                  {currentAudit.total_reviews && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, (currentAudit.reviews_fetched / currentAudit.total_reviews) * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              )}
              <p className="text-xs text-gray-500 mt-2">
                This process typically takes 30-60 seconds depending on the number of reviews.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const AuditProcessing = React.memo(AuditProcessingComponent);