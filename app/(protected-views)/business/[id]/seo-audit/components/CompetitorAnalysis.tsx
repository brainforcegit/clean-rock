import React from 'react';
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Target, Star } from "lucide-react";
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';

interface CompetitorAnalysisProps {
  currentAudit: AuditResult | null;
}

function CompetitorAnalysisComponent({ currentAudit }: CompetitorAnalysisProps) {
  if (!currentAudit) {
    return null;
  }

  const isProcessing = currentAudit.status === Status316Enum.PROCESSING;
  
  if (!isProcessing && (
      !('competitor_analysis' in currentAudit) || 
      !(currentAudit as any).competitor_analysis)) {
    return null;
  }

  const competitorAnalysis = isProcessing ? null : (currentAudit as any).competitor_analysis;

  if (isProcessing) {
    return (
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-100 to-blue-200 rounded-2xl blur-xl opacity-30 group-hover:opacity-40 transition-opacity"></div>
        <div className="relative bg-gradient-to-br from-blue-50 via-white to-blue-50 border border-blue-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
          <div className="p-4 border-b bg-gradient-to-r from-blue-100 to-blue-50">
            <h4 className="font-medium flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-600" />
              Competitive Landscape
            </h4>
            <p className="text-sm text-gray-600">How you stack up against local competitors</p>
          </div>
          <div className="p-4">
            <div className="mb-6">
              <Skeleton className="h-5 w-32 mb-3" />
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-white rounded-lg border border-blue-100">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-6 w-8" />
                      <div>
                        <Skeleton className="h-4 w-32 mb-1" />
                        <div className="flex items-center gap-4">
                          <Skeleton className="h-3 w-12" />
                          <Skeleton className="h-3 w-16" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                    </div>
                    {i === 1 && (
                      <Skeleton className="h-6 w-24 rounded-full" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-100 to-blue-200 rounded-2xl blur-xl opacity-30 group-hover:opacity-40 transition-opacity"></div>
      <div className="relative bg-gradient-to-br from-blue-50 via-white to-blue-50 border border-blue-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
        <div className="p-4 border-b bg-gradient-to-r from-blue-100 to-blue-50">
          <h4 className="font-medium flex items-center gap-2">
            <Target className="h-4 w-4 text-blue-600" />
            Competitive Landscape
          </h4>
          <p className="text-sm text-gray-600">How you stack up against local competitors</p>
        </div>
        <div className="p-4">
          {/* Top Competitors */}
          {competitorAnalysis.top_competitors && (
            <div className="mb-6">
              <h5 className="font-medium text-gray-900 mb-3">Top Competitors</h5>
              <div className="space-y-3">
                {competitorAnalysis.top_competitors.map((competitor: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-white rounded-lg border border-blue-100">
                    <div className="flex items-center gap-3">
                      <div className="text-lg font-bold text-blue-600">#{competitor.ranking}</div>
                      <div>
                        <p className="font-medium text-gray-900">{competitor.name}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 text-yellow-500" />
                            {competitor.rating}
                          </span>
                          <span>{competitor.reviews} reviews</span>
                          <span>{competitor.response_rate}% response rate</span>
                        </div>
                      </div>
                    </div>
                    {index === 0 && (
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 border border-blue-200">
                        Market Leader
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export const CompetitorAnalysis = React.memo(CompetitorAnalysisComponent);