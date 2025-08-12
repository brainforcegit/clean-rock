import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, Users, ArrowUp } from "lucide-react";
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { auditTheme } from '@/lib/styles/audit-theme';

interface RevenueImpactProps {
  currentAudit: AuditResult | null;
}

function RevenueImpactComponent({ currentAudit }: RevenueImpactProps) {
  if (!currentAudit) {
    return null;
  }

  const isProcessing = currentAudit.status === Status316Enum.PROCESSING;
  
  if (!currentAudit.revenue_impact && !isProcessing) {
    return null;
  }

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="revenue-impact" className="border border-neutral-200 rounded-lg">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary-600" />
            <span className="font-medium text-neutral-900 text-md">Revenue Impact</span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          {isProcessing ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-64 mb-4" />
              <div className="flex flex-wrap gap-3">
                <div className="flex-1 min-w-[200px] bg-neutral-50 rounded-lg p-3 border border-neutral-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <Skeleton className="h-3 w-20 mb-2" />
                      <Skeleton className="h-7 w-16 mb-1" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                    <Skeleton className="h-7 w-7 rounded" />
                  </div>
                </div>
                <div className="flex-1 min-w-[200px] bg-neutral-50 rounded-lg p-3 border border-neutral-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <Skeleton className="h-3 w-24 mb-2" />
                      <Skeleton className="h-7 w-20 mb-1" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                    <Skeleton className="h-7 w-7 rounded" />
                  </div>
                </div>
                <div className="flex-1 min-w-[200px] bg-primary-50 rounded-lg p-3 border border-primary-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <Skeleton className="h-3 w-32 mb-2" />
                      <Skeleton className="h-7 w-24 mb-1" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-7 w-7 rounded" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-neutral-600">How reviews affect your bottom line</p>
              <div className="flex flex-wrap gap-3">
                <div className="flex-1 min-w-[200px] bg-neutral-50 rounded-lg p-3 border border-neutral-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-neutral-600 mb-1">Lost Leads</p>
                      <p className="text-xl font-semibold text-neutral-900">
                        {currentAudit.revenue_impact?.lost_leads_monthly || 0}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">monthly</p>
                    </div>
                    <div className="p-1.5 bg-red-50 rounded">
                      <Users className="h-4 w-4 text-red-600" />
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-[200px] bg-neutral-50 rounded-lg p-3 border border-neutral-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-neutral-600 mb-1">Lost Revenue</p>
                      <p className="text-xl font-semibold text-neutral-900">
                        ${currentAudit.revenue_impact?.lost_revenue_monthly || 0}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">monthly</p>
                    </div>
                    <div className="p-1.5 bg-red-50 rounded">
                      <DollarSign className="h-4 w-4 text-red-600" />
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-[200px] bg-primary-50 rounded-lg p-3 border border-primary-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-neutral-600 mb-1">Recovery Potential</p>
                      <p className="text-xl font-semibold text-primary-700">
                        ${currentAudit.revenue_impact?.potential_revenue_recovery || 0}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">opportunity</p>
                    </div>
                    <div className="p-1.5 bg-primary-50 rounded">
                      <ArrowUp className="h-4 w-4 text-primary-600" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export const RevenueImpact = React.memo(RevenueImpactComponent);