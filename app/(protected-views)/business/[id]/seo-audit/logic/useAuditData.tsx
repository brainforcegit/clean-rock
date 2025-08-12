import { useState, useEffect, useRef } from 'react';
import { toast } from "sonner";
import Link from 'next/link';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { GmbAuditService } from '@/lib/api/generated/services/GmbAuditService';
import { GMBAudit } from '@/lib/api/generated/models/GMBAudit';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { RunAuditRequest } from '@/lib/api/generated/models/RunAuditRequest';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { useAuditStore } from '../store/auditStore';

export function useAuditData(businessId?: string, business?: UnifiedBusiness | null) {
  // Get store state and actions
  const {
    currentAudit,
    currentAuditShareUrl,
    setCurrentAudit,
    setCurrentAuditShareUrl,
    setAuditHistory: setStoreAuditHistory,
    setIsLoadingHistory: setStoreIsLoadingHistory,
    setIsLoadingAuditSelection: setStoreIsLoadingAuditSelection,
    setIsRunningAudit: setStoreIsRunningAudit
  } = useAuditStore();
  
  // Local state for some items
  const [auditHistory, setAuditHistory] = useState<GMBAudit[]>([]);
  const [showAuditHistory, setShowAuditHistory] = useState(false);
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [hasAuditReport, setHasAuditReport] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingAuditSelection, setIsLoadingAuditSelection] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollingAuditIdRef = useRef<string | null>(null);
  
  // Sync with store
  useEffect(() => {
    setStoreAuditHistory(auditHistory);
  }, [auditHistory, setStoreAuditHistory]);
  
  useEffect(() => {
    setStoreIsLoadingHistory(isLoadingHistory);
  }, [isLoadingHistory, setStoreIsLoadingHistory]);
  
  useEffect(() => {
    setStoreIsLoadingAuditSelection(isLoadingAuditSelection);
  }, [isLoadingAuditSelection, setStoreIsLoadingAuditSelection]);
  
  useEffect(() => {
    setStoreIsRunningAudit(isRunningAudit);
  }, [isRunningAudit, setStoreIsRunningAudit]);

  // Ref for cleanup
  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch audit history for the business
  useEffect(() => {
    if (!business?.url) return;
    
    const fetchAuditHistory = async () => {
      setIsLoadingHistory(true);
      try {
        // Use the business URL (Google Maps URL) to fetch audits
        const audits = await GmbAuditService.apiGmbAuditListList(business.url || undefined);
        
        if (audits && audits.length > 0) {
          setAuditHistory(audits);
          setHasAuditReport(true);
          
          // Get details for the most recent audit
          const mostRecentAudit = audits[0];
          if (mostRecentAudit.id) {
            const auditDetails = await GmbAuditService.apiGmbAuditRetrieve(mostRecentAudit.id);
            // Ensure created_at is available from the audit history
            setCurrentAudit({
              ...auditDetails,
              audit_id: mostRecentAudit.id,
              created_at: auditDetails.created_at || mostRecentAudit.created_at
            });
            // Construct share URL from public_share_token
            const shareUrl = mostRecentAudit.public_share_token 
              ? `${window.location.origin}/share/audit/${mostRecentAudit.public_share_token}`
              : null;
            setCurrentAuditShareUrl(shareUrl);
          }
        }
      } catch (error: any) {
        console.error("Error fetching audit history:", error);
        
        // Check if it's a 403 error but don't show toast for listing
        // Only show error when user actively tries to run audit
        const is403Error = error?.status === 403 || 
                          error?.statusText?.toLowerCase().includes('forbidden');
        
        if (!is403Error) {
          // Only show error toast for non-403 errors during listing
          toast.error("Failed to load audit history");
        }
      } finally {
        setIsLoadingHistory(false);
      }
    };

    fetchAuditHistory();
  }, [business?.url]);

  // Function to start polling for audit updates
  const startPollingForAudit = (auditId: string, business: UnifiedBusiness) => {
    // Clear any existing polling
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }
    
    // Set the polling audit ID
    pollingAuditIdRef.current = auditId;
    
    let previousReviewsFetched = 0;
    
    const pollAudit = async () => {
      try {
        const result = await GmbAuditService.apiGmbAuditRetrieve(auditId);
        
        // Always update audit history with the latest data
        setAuditHistory(prev => {
          const updatedHistory = [...prev];
          const auditIndex = updatedHistory.findIndex(a => a.id === auditId);
          if (auditIndex !== -1) {
            updatedHistory[auditIndex] = {
              ...updatedHistory[auditIndex],
              status: result.status as Status316Enum,
              last_updated: new Date().toISOString()
            };
          }
          return updatedHistory;
        });

        // Only update current audit if it matches the polling audit ID
        // This prevents overriding user's selection during polling
        if (currentAudit?.audit_id === auditId) {
          setCurrentAudit({
            ...result,
            audit_id: auditId
          });
        }
        
        // If reviews fetched has increased, show a toast
        if (result.reviews_fetched && result.reviews_fetched > previousReviewsFetched) {
          previousReviewsFetched = result.reviews_fetched;
          toast.info(`Analyzing reviews: ${result.reviews_fetched} reviews fetched...`);
        }
        
        // If completed or failed, stop polling
        if (result.status === Status316Enum.COMPLETED || result.status === Status316Enum.FAILED) {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          pollingAuditIdRef.current = null;
          
          // Refresh audit history to get the final state with share token
          const audits = await GmbAuditService.apiGmbAuditListList(business.url || undefined);
          const completedAudit = audits.find(a => a.id === auditId);
          if (completedAudit) {
            const shareUrl = completedAudit.public_share_token 
              ? `${window.location.origin}/share/audit/${completedAudit.public_share_token}`
              : null;
            setCurrentAuditShareUrl(shareUrl);
          }
          
          if (result.status === Status316Enum.COMPLETED) {
            const averageRating = result.review_stats?.average_rating || 0;
            toast.success(`Audit completed! Analyzed ${result.reviews_fetched || 0} reviews. Average rating: ${averageRating.toFixed(1)}/5`);
          } else {
            toast.error('Audit failed. Please try again.');
          }
        }
      } catch (error) {
        console.error("Error polling audit:", error);
      }
    };
    
    // Start polling immediately
    pollAudit();
    
    // Then poll every 2 seconds
    pollingIntervalRef.current = setInterval(pollAudit, 2000);
  };

  const handleRunAudit = async (business: UnifiedBusiness | null) => {
    if (!business || !business.url) {
      toast.error("Business must have a Google My Business URL to run an audit.");
      return;
    }
    
    setIsRunningAudit(true);
    try {
      // Create audit request
      const request: RunAuditRequest = {
        gmb_url: business.url || undefined
      };
      
      // Run the audit
      const auditResponse = await GmbAuditService.apiGmbAuditRunCreate(request);
      
      // Show success toast and stop button loading immediately
      toast.success("Audit started successfully! We're analyzing your recent reviews...");
      setIsRunningAudit(false);
      
      if (auditResponse.audit_id) {
        // Add the new audit to history immediately with pending status
        const newAudit: GMBAudit = {
          id: auditResponse.audit_id,
          gmb_url: business.url || '',
          status: Status316Enum.PROCESSING,
          created_at: new Date().toISOString(),
          result: {},
          public_share_token: null,
          reviews_fetched: 0,
          total_reviews: null,
          last_updated: new Date().toISOString()
        };
        
        setAuditHistory(prev => [newAudit, ...prev]);
        setHasAuditReport(true);
        
        // Set as current audit with processing status
        setCurrentAudit({
          audit_id: auditResponse.audit_id,
          status: Status316Enum.PROCESSING,
          business_name: business.name || 'Processing...',
          created_at: new Date().toISOString()
        });
        
        // Start polling for updates
        startPollingForAudit(auditResponse.audit_id, business);
      }
    } catch (error: any) {
      console.error("Error running audit:", error);
      
      // Check if it's a subscription/upgrade required error
      const isUpgradeError = error?.status === 403 || 
                           error?.statusText?.toLowerCase().includes('forbidden') ||
                           error?.body?.code === 'subscription_required' ||
                           error?.body?.error?.toLowerCase().includes('subscription') ||
                           error?.body?.error?.toLowerCase().includes('plan');
      
      if (isUpgradeError) {
        // Extract the error message from the backend or use a default
        const errorMessage = error?.body?.error || 
                           "SEO Audit requires a Growth plan subscription (Starter, Professional, or Enterprise).";
        
        toast.error(
          <div className="flex flex-col gap-2">
            <div className="font-semibold">Subscription Required</div>
            <div className="text-sm">{errorMessage}</div>
            <Link href="/upgrade" className="inline-flex items-center gap-1 text-sm font-medium underline">
              Upgrade now →
            </Link>
          </div>
        );
      } else {
        toast.error("Failed to run SEO audit. Please try again.");
      }
    } finally {
      setIsRunningAudit(false);
    }
  };


  const handleSelectAudit = async (audit: GMBAudit) => {
    if (!audit.id) return;
    
    // If user selects a different audit while polling, stop current polling
    if (pollingAuditIdRef.current && pollingAuditIdRef.current !== audit.id) {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      pollingAuditIdRef.current = null;
    }
    
    setIsLoadingAuditSelection(true);
    try {
      // Always fetch fresh data for the selected audit
      const auditDetails = await GmbAuditService.apiGmbAuditRetrieve(audit.id);
      
      // Ensure created_at is available from the audit history
      const updatedAudit = {
        ...auditDetails,
        audit_id: audit.id,
        created_at: auditDetails.created_at || audit.created_at
      };
      
      setCurrentAudit(updatedAudit);
      
      // Construct share URL from public_share_token
      const shareUrl = audit.public_share_token 
        ? `${window.location.origin}/share/audit/${audit.public_share_token}`
        : null;
      setCurrentAuditShareUrl(shareUrl);
      
      // If selecting a processing audit, start polling for it
      if (auditDetails.status === Status316Enum.PROCESSING || auditDetails.status === Status316Enum.PENDING) {
        if (business) {
          startPollingForAudit(audit.id, business);
        }
      }
      
      toast.success(`Viewing audit from ${new Date(audit.created_at).toLocaleDateString()}`);
    } catch (error: any) {
      console.error("Error fetching audit details:", error);
      
      // Check if it's a subscription error
      const is403Error = error?.status === 403 || 
                        error?.statusText?.toLowerCase().includes('forbidden');
      
      if (is403Error) {
        const errorMessage = error?.body?.error || 
                           "SEO Audit requires a Growth plan subscription (Starter, Professional, or Enterprise).";
        
        toast.error(
          <div className="flex flex-col gap-2">
            <div className="font-semibold">Subscription Required</div>
            <div className="text-sm">{errorMessage}</div>
            <Link href="/upgrade" className="inline-flex items-center gap-1 text-sm font-medium underline">
              Upgrade now →
            </Link>
          </div>
        );
      } else {
        toast.error("Failed to load audit details.");
      }
    } finally {
      setIsLoadingAuditSelection(false);
    }
  };

  // Cleanup effect
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      pollingAuditIdRef.current = null;
    };
  }, []);

  return {
    auditHistory,
    currentAudit,
    currentAuditShareUrl,
    showAuditHistory,
    setShowAuditHistory,
    isRunningAudit,
    hasAuditReport,
    handleRunAudit,
    handleSelectAudit,
    isLoadingHistory,
    isLoadingAuditSelection
  };
} 