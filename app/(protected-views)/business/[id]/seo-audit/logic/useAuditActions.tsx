import { useEffect } from 'react';
import { toast } from 'sonner';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { GMBAudit } from '@/lib/api/generated/models/GMBAudit';
import { useAuditStore } from '../store/auditStore';

export const useAuditActions = () => {
  const { 
    showSharePopup, 
    setShowSharePopup, 
    currentAuditShareUrl 
  } = useAuditStore();

  // Close share popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const sharePopup = document.querySelector('[data-share-popup]');
      if (sharePopup && !sharePopup.contains(event.target as Node)) {
        setShowSharePopup(false);
      }
    };

    if (showSharePopup) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showSharePopup, setShowSharePopup]);

  const handleCopyShareLink = () => {
    if (currentAuditShareUrl) {
      navigator.clipboard.writeText(currentAuditShareUrl);
      toast.success("Share link copied to clipboard!");
      setShowSharePopup(false);
    }
  };

  const handleOpenShareLink = () => {
    if (currentAuditShareUrl) {
      window.open(currentAuditShareUrl, '_blank');
    }
  };

  const handleDownload = () => {
    if (currentAuditShareUrl) {
      // Add ?print=true parameter to the URL
      const printUrl = `${currentAuditShareUrl}?print=true`;
      window.open(printUrl, '_blank');
    }
  };

  return {
    handleCopyShareLink,
    handleOpenShareLink,
    handleDownload,
  };
};