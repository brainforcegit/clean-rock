import { useAuditData } from './useAuditData';
import { useAuditActions } from './useAuditActions';
import { useAuditStore } from '../store/auditStore';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';

/**
 * Main custom hook for SEO Audit feature
 * Consolidates all audit-related logic, data fetching, and state management
 */
export function useSEOAudit(businessId?: string, business?: UnifiedBusiness | null) {
  // Get audit data and actions
  const auditData = useAuditData(businessId, business);
  const auditActions = useAuditActions();
  
  // Get store state and actions
  const {
    showAuditHistory,
    showAllAudits,
    showSharePopup,
    setShowAuditHistory,
    setShowAllAudits,
    setShowSharePopup,
    resetAuditState
  } = useAuditStore();
  
  return {
    // Data
    ...auditData,
    
    // Actions
    ...auditActions,
    
    // UI State
    showAuditHistory,
    showAllAudits,
    showSharePopup,
    setShowAuditHistory,
    setShowAllAudits,
    setShowSharePopup,
    
    // Utils
    resetAuditState
  };
}