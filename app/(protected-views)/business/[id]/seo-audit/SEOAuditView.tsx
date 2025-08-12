import React from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { GMBAudit } from '@/lib/api/generated/models/GMBAudit';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { auditTheme } from '@/lib/styles/audit-theme';
import {
  AuditHeader,
  AuditHistory,
  AuditProcessing,
  AuditLoadingState,
  AuditEmptyState,
  AuditContent
} from './components';

interface SEOAuditViewProps {
  business: UnifiedBusiness;
  hasAuditReport: boolean;
  currentAudit: AuditResult | null;
  currentAuditShareUrl: string | null;
  auditHistory: GMBAudit[];
  isRunningAudit: boolean;
  handleRunAudit: (business: UnifiedBusiness | null) => void;
  handleSelectAudit: (audit: GMBAudit) => void;
  isLoadingHistory?: boolean;
  isLoadingAuditSelection?: boolean;
}

/**
 * Pure presentation component for SEO Audit
 * Receives all data and handlers as props
 */
export const SEOAuditView = React.memo(({
  business,
  hasAuditReport,
  currentAudit,
  currentAuditShareUrl,
  auditHistory,
  isRunningAudit,
  handleRunAudit,
  handleSelectAudit,
  isLoadingHistory = false,
  isLoadingAuditSelection = false
}: SEOAuditViewProps) => {
  // Determine when to show processing state
  const shouldShowProcessing = () => {
    if (!currentAudit) return false;
    
    // If completed or failed, always show content
    if (currentAudit.status === Status316Enum.COMPLETED || currentAudit.status === Status316Enum.FAILED) {
      return false;
    }
    
    // If pending or processing, only show processing state if we have no meaningful data
    if (currentAudit.status === Status316Enum.PROCESSING || currentAudit.status === Status316Enum.PENDING) {
      return !currentAudit.review_stats && !currentAudit.ranking_data && !currentAudit.business_info;
    }
    
    return false;
  };

  // Show loading state
  if (isLoadingHistory) {
    return <AuditLoadingState />;
  }

  // Show empty state only if no audit history AND no current audit
  if (!hasAuditReport && !currentAudit) {
    return (
      <AuditEmptyState
        business={business}
        currentAudit={currentAudit}
        isRunningAudit={isRunningAudit}
        hasAuditReport={hasAuditReport}
        handleRunAudit={handleRunAudit}
      />
    );
  }

  // Show main audit view
  return (
    <div className="space-y-4">
        <Card className={`${auditTheme.components.card} border-0`}>
          <CardHeader className="pb-3">
            <AuditHeader
              business={business}
              currentAudit={currentAudit}
              isRunningAudit={isRunningAudit}
              hasAuditReport={hasAuditReport}
              handleRunAudit={handleRunAudit}
            />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <AuditHistory
                auditHistory={auditHistory}
                currentAudit={currentAudit}
                handleSelectAudit={handleSelectAudit}
              />
              
              {shouldShowProcessing() ? (
                <AuditProcessing business={business} currentAudit={currentAudit} />
              ) : (
                <AuditContent 
                  currentAudit={currentAudit}
                  isLoadingAuditSelection={isLoadingAuditSelection}
                  business={business}
                />
              )}
            </div>
          </CardContent>
        </Card>
    </div>
  );
});

SEOAuditView.displayName = 'SEOAuditView';