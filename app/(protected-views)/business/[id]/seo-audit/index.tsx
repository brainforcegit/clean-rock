import React from 'react';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { useSEOAudit } from './logic/useSEOAudit';
import { SEOAuditView } from './SEOAuditView';

interface SEOAuditContainerProps {
  business: UnifiedBusiness;
  businessId?: string;
}

/**
 * Container component for SEO Audit feature
 * Handles all data fetching and state management
 */
export function SEOAuditContainer({ business, businessId }: SEOAuditContainerProps) {
  const auditData = useSEOAudit(businessId, business);
  
  return (
    <SEOAuditView
      business={business}
      hasAuditReport={auditData.hasAuditReport}
      currentAudit={auditData.currentAudit}
      currentAuditShareUrl={auditData.currentAuditShareUrl}
      auditHistory={auditData.auditHistory}
      isRunningAudit={auditData.isRunningAudit}
      handleRunAudit={auditData.handleRunAudit}
      handleSelectAudit={auditData.handleSelectAudit}
      isLoadingHistory={auditData.isLoadingHistory}
      isLoadingAuditSelection={auditData.isLoadingAuditSelection}
    />
  );
}