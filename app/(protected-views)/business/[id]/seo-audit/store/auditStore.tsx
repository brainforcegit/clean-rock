import { create } from 'zustand';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { GMBAudit } from '@/lib/api/generated/models/GMBAudit';

interface AuditStore {
  // State
  showAuditHistory: boolean;
  showAllAudits: boolean;
  showSharePopup: boolean;
  currentAudit: AuditResult | null;
  auditHistory: GMBAudit[];
  currentAuditShareUrl: string | null;
  isLoadingHistory: boolean;
  isLoadingAuditSelection: boolean;
  isRunningAudit: boolean;

  // Actions
  setShowAuditHistory: (show: boolean) => void;
  setShowAllAudits: (show: boolean) => void;
  setShowSharePopup: (show: boolean) => void;
  setCurrentAudit: (audit: AuditResult | null) => void;
  setAuditHistory: (history: GMBAudit[]) => void;
  setCurrentAuditShareUrl: (url: string | null) => void;
  setIsLoadingHistory: (loading: boolean) => void;
  setIsLoadingAuditSelection: (loading: boolean) => void;
  setIsRunningAudit: (running: boolean) => void;
  
  // Reset function
  resetAuditState: () => void;
}

export const useAuditStore = create<AuditStore>((set) => ({
  // Initial state
  showAuditHistory: false,
  showAllAudits: false,
  showSharePopup: false,
  currentAudit: null,
  auditHistory: [],
  currentAuditShareUrl: null,
  isLoadingHistory: false,
  isLoadingAuditSelection: false,
  isRunningAudit: false,

  // Actions
  setShowAuditHistory: (show) => set({ showAuditHistory: show }),
  setShowAllAudits: (show) => set({ showAllAudits: show }),
  setShowSharePopup: (show) => set({ showSharePopup: show }),
  setCurrentAudit: (audit) => set({ currentAudit: audit }),
  setAuditHistory: (history) => set({ auditHistory: history }),
  setCurrentAuditShareUrl: (url) => set({ currentAuditShareUrl: url }),
  setIsLoadingHistory: (loading) => set({ isLoadingHistory: loading }),
  setIsLoadingAuditSelection: (loading) => set({ isLoadingAuditSelection: loading }),
  setIsRunningAudit: (running) => set({ isRunningAudit: running }),
  
  // Reset function
  resetAuditState: () => set({
    showAuditHistory: false,
    showAllAudits: false,
    showSharePopup: false,
    currentAudit: null,
    auditHistory: [],
    currentAuditShareUrl: null,
    isLoadingHistory: false,
    isLoadingAuditSelection: false,
    isRunningAudit: false,
  }),
}));