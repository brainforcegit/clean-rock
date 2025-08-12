import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { Target, AlertTriangle } from "lucide-react";
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { auditTheme } from '@/lib/styles/audit-theme';

interface RankingAnalysisProps {
  currentAudit: AuditResult | null;
}

function RankingAnalysisComponent({ currentAudit }: RankingAnalysisProps) {
  if (!currentAudit) {
    return null;
  }

  const isProcessing = currentAudit.status === Status316Enum.PROCESSING;

  if (!currentAudit.ranking_data && !isProcessing) {
    return null;
  }

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="ranking-analysis" className="border border-neutral-200 rounded-lg">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary-600" />
            <span className="font-medium text-neutral-900 text-sm">Ranking Analysis</span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          {isProcessing ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-80 mb-4" />
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-lg p-3 border border-neutral-200">
                  <Skeleton className="h-3 w-32 mb-2" />
                  <Skeleton className="h-7 w-12" />
                </div>
                <div className="bg-white rounded-lg p-3 border border-neutral-200">
                  <Skeleton className="h-3 w-28 mb-2" />
                  <Skeleton className="h-7 w-8" />
                </div>
              </div>
              <div>
                <Skeleton className="h-4 w-48 mb-2" />
                <div className="space-y-2">
                  <div className="flex items-start gap-2 bg-neutral-50 p-2 rounded-lg border border-neutral-200">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <Skeleton className="h-3 w-64" />
                  </div>
                  <div className="flex items-start gap-2 bg-neutral-50 p-2 rounded-lg border border-neutral-200">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-neutral-600">How recent reviews affect your search rankings</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-lg p-3 border border-neutral-200">
                  <p className="text-xs text-neutral-600">Current Ranking Position</p>
                  <p className="text-xl font-bold text-primary-700">
                    #{currentAudit.ranking_data?.current_ranking || 'N/A'}
                  </p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-neutral-200">
                  <p className="text-xs text-neutral-600">Competitors Ahead</p>
                  <p className="text-xl font-bold text-amber-600">
                    {currentAudit.ranking_data?.competitors_ahead || 0}
                  </p>
                </div>
              </div>

              {currentAudit.ranking_data?.ranking_factors_missing && 
               currentAudit.ranking_data.ranking_factors_missing.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-neutral-700 mb-2">Missing Ranking Factors:</p>
                  <div className="space-y-2">
                    {currentAudit.ranking_data.ranking_factors_missing.map((factor, index) => (
                      <div key={index} className="flex items-start gap-2 bg-neutral-50 p-2 rounded-lg border border-neutral-200">
                        <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-neutral-700">{factor}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export const RankingAnalysis = React.memo(RankingAnalysisComponent);