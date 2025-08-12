import React from 'react';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import {
  RevenueImpact,
  RankingAnalysis,
  CitationsSection,
  ReviewsDisplay,
  CompetitorAnalysis,
  SerpApiDebug,
  GMBDataAnalysis,
  BacklinkAnalysis
} from './';

interface AuditContentProps {
  currentAudit: AuditResult | null;
  isLoadingAuditSelection: boolean;
  business?: UnifiedBusiness | null;
}

/**
 * Renders the main content sections of an audit
 * Only shows content when audit is completed
 */
export const AuditContent = React.memo(({ 
  currentAudit, 
  isLoadingAuditSelection,
  business
}: AuditContentProps) => {
  // Don't show any content if no audit or audit is not completed
  if (!currentAudit || currentAudit.status !== Status316Enum.COMPLETED) {
    return null;
  }
  
  return (
    <div className={`space-y-4 transition-opacity duration-200 ${
      isLoadingAuditSelection ? 'opacity-50' : 'opacity-100'
    }`}>
      {/* Debug section - shows SerpAPI response data */}
      {/* <SerpApiDebug currentAudit={currentAudit} /> */}
      
      <RevenueImpact currentAudit={currentAudit} />
      <RankingAnalysis currentAudit={currentAudit} />
      <BacklinkAnalysis />
      <GMBDataAnalysis business={business} auditData={currentAudit} />
      <CitationsSection business={business} auditData={currentAudit} />
      <ReviewsDisplay currentAudit={currentAudit} />
      <CompetitorAnalysis currentAudit={currentAudit} />
    </div>
  );
});

AuditContent.displayName = 'AuditContent';