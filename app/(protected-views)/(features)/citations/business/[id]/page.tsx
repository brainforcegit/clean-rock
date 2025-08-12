"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Globe2, ExternalLink, CheckCircle2, Clock, AlertTriangle, ArrowUpDown, Search, Filter, Download, Zap, FilePlus, RefreshCcw, XCircle, CircleDot, AlertCircle, ChevronUp, ChevronDown, X, Info, Sparkles } from "lucide-react";
import { useRouter, useParams } from 'next/navigation';
import Link from "next/link";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { toast } from "@/components/hooks/use-toast";
import axios from "@/lib/axios";
import { BusinessInNetwork, Citation, Business, ActivityLog } from "../../types";
import { BusinessInformationForm } from "../../../scan/components/business/BusinessInformationForm";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { createCitation, listCitations, retryCitation, /* checkDeploymentStatus */ } from '@/lib/server-actions/citations';
import BoostBanner from '@/components/ui/BoostBanner';
// import GoogleAdsBoostBanner from '@/components/ui/GoogleAdsBoostBanner';
import { BoostModal } from '@/components/ui/BoostModal';
import { createCheckoutSession } from '@/lib/server-actions/checkout';
import CitationIndicator from '@/components/ui/CitationIndicator';
import BonusCitations from '../components/BonusCitations';
import { stripPhoneNumber } from '@/lib/utils/phoneUtils';
import { CitationsVideoDialog } from '@/components/ui/citations-video-dialog';

const ITEMS_PER_PAGE = 10;

const BusinessDetailsPage = () => {
  const router = useRouter();
  const params = useParams() as { id?: string };
  const businessId = params?.id;

  // Business data
  const [business, setBusiness] = useState<Business | null>(null);
  
  const [bonusCitations, setBonusCitations] = useState<any[]>([]);
  const [oneTimePurchases, setOneTimePurchases] = useState<any[]>([]);
  
  // List of citations for this business
  const [citations, setCitations] = useState<Citation[]>([]);
  
  // List of businesses for creating citations
  const [businesses, setBusinesses] = useState<Business[]>([]);

  // UI states
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<string>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [filteredCitations, setFilteredCitations] = useState<Citation[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [showIndexDialog, setShowIndexDialog] = useState(false);
  const [showBusinessForm, setShowBusinessForm] = useState(false);
  const [hasBusinessInfo, setHasBusinessInfo] = useState(false);
  const [useTestData, setUseTestData] = useState(false);
  const [testBusinessData, setTestBusinessData] = useState({
    name: "Bon Bon Hair Salon",
    address: "353 Lexington Ave, New York, NY 10016, United States",
    phone_number: "+1 212-286-5300",
    description: "This salon has redefined the concept of a traditional hair salon, offering a mesmerizing blend of opulence and unrivaled expertise.",
    business_hours: "Mo-Fr 09:00-19:00, Sa 09:00-18:00, Su 10:00-17:00",
    website: "https://fresha.com"
  });
  
  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isCitationCreating, setIsCitationCreating] = useState(false);
  
  // Activity logs
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  
  // const [deploymentStatuses, setDeploymentStatuses] = useState<Record<string, string>>({});
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [pollingInterval, setPollingInterval] = useState<number>(10000); // Start with 10 seconds
  const [showDeploymentBanner, setShowDeploymentBanner] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);
  const [aiIndexingEnabled, setAiIndexingEnabled] = useState<boolean>(false);
  const [isSavingAiToggle, setIsSavingAiToggle] = useState<boolean>(false);
  const [showAIVideo, setShowAIVideo] = useState<boolean>(false);
  
  // Fetch business, citations, and businesses on mount
  useEffect(() => {
    if (!businessId) return;
    
    const fetchBusinessAndCitations = async () => {
      try {
        setIsLoading(true);

        // Try to fetch real data
        try {
          // 1) Fetch the business
          const businessRes = await axios.get(`/citations/business/${businessId}/`);
          console.log("Business data loaded:", businessRes.data);
          setBusiness(businessRes.data);
          try {
            const aiEnabled = !!(businessRes.data?.business_details?.ai_indexing_enabled || businessRes.data?.business_details?.ai_content_enabled);
            setAiIndexingEnabled(aiEnabled);
          } catch (e) {
            console.warn('AI indexing preference not found on business_details');
          }
          
          // Check if business info is complete
          const businessDetails = businessRes.data.business_details || {};
          console.log("Business details:", businessDetails);
          const requiredFields = ['name', 'address', 'phone_number', 'description'];
          const hasAllRequiredFields = requiredFields.every(field => !!businessDetails[field]);
          console.log("Business info complete:", hasAllRequiredFields, "Missing fields:", 
            requiredFields.filter(field => !businessDetails[field]));
          setHasBusinessInfo(hasAllRequiredFields);
          
          // Auto-show the business form if info is incomplete
          if (!hasAllRequiredFields) {
            setShowBusinessForm(true);
          }

          // 2) Fetch citations for that business (using business_id instead of domain)
          // Use business ID or UUID for the query
          const businessIdFromRes = businessRes.data.uuid || businessRes.data.id;
          
          // Use server action to fetch citations
          const citationsRes = await listCitations({ business_id: businessIdFromRes.toString() });
          setCitations(citationsRes.results || []);

          // 3) Fetch user's businesses
          const businessesRes = await axios.get(`/citations/business/?page_size=100`);
          setBusinesses(businessesRes.data.results || businessesRes.data);
          
          // 4) Fetch activity logs for the business
          const activityLogsRes = await axios.get(`/citations/business/${businessId}/activity_logs/`);
          setActivityLogs(activityLogsRes.data.results || activityLogsRes.data);
        } catch (apiErr) {
          console.error("Error fetching API data:", apiErr);
          toast({
            title: "Error",
            description: "Could not load business data. Please try again later.",
            variant: "destructive",
          });
        }
      } catch (err) {
        console.error("Error fetching business or citations:", err);
        toast({
          title: "Error",
          description: "Could not load business data. Please try again later.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchBusinessAndCitations();
  }, [businessId]);

  // Handle business hub prepopulated data
  useEffect(() => {
    if (!business || !businessId) return;
    
    try {
      // Check for business data from session storage (from business hub)
      const businessDetailFormData = sessionStorage.getItem('businessDetailFormData');
      if (businessDetailFormData) {
        const formData = JSON.parse(businessDetailFormData);
        console.log('Found business hub data for business detail page:', formData);
        
        // Only proceed if this is the correct business
        if (formData.businessId === businessId) {
          // Auto-expand the business form
          setShowBusinessForm(true);
          
          // Prepare enhanced business details with data from business hub
          const enhancedBusinessDetails = {
            ...(business.business_details || {}),
            name: formData.name || business.business_details?.name,
            address: formData.address || business.business_details?.address,
            phone_number: stripPhoneNumber(formData.phoneNumber) || business.business_details?.phone_number || "",
            website: formData.url || business.business_details?.website,
            description: formData.description || business.business_details?.description || 'Local business providing quality services',
            business_hours: business.business_details?.business_hours || "Mo-Fr 9:00-17:00",
            category: (formData.tags && formData.tags.length > 0 ? formData.tags[0] : null) || business.business_details?.category || "Business Services"
          };
          
          // Save the enhanced business details to the backend first
          const updatePayload = {
            business_details: enhancedBusinessDetails,
            status: "ACTIVE",
            link_type: formData.linkType || "NAKED"
          };
          
          // Update the business in the backend
          axios.put(`/citations/business/${businessId}/`, updatePayload)
            .then(async () => {
              console.log('Business details updated successfully with hub data');
              
              // Refresh business data from backend to ensure form displays all fields properly
              try {
                const refreshedBusinessRes = await axios.get(`/citations/business/${businessId}/`);
                console.log('Refreshed business data after hub update:', refreshedBusinessRes.data);
                setBusiness(refreshedBusinessRes.data);
                try {
                  const aiEnabledRefreshed = !!(refreshedBusinessRes.data?.business_details?.ai_indexing_enabled || refreshedBusinessRes.data?.business_details?.ai_content_enabled);
                  setAiIndexingEnabled(aiEnabledRefreshed);
                } catch (e) {
                  // no-op
                }
                
                // Update business info status based on refreshed data
                const refreshedDetails = refreshedBusinessRes.data.business_details || {};
                const hasAllRequiredFields = !!(
                  refreshedDetails.name && 
                  refreshedDetails.address && 
                  refreshedDetails.phone_number && 
                  refreshedDetails.description
                );
                setHasBusinessInfo(hasAllRequiredFields);
                
                toast({
                  title: "Business Information Updated",
                  description: "Your business details have been populated and saved.",
                });
              } catch (refreshError) {
                console.error('Error refreshing business data after hub update:', refreshError);
                // Fall back to local state update if refresh fails
                const updatedBusiness = {
                  ...business,
                  business_details: enhancedBusinessDetails,
                  link_type: formData.linkType || "NAKED"
                };
                setBusiness(updatedBusiness);
                
                const hasAllRequiredFields = !!(
                  enhancedBusinessDetails.name && 
                  enhancedBusinessDetails.address && 
                  enhancedBusinessDetails.phone_number && 
                  enhancedBusinessDetails.description
                );
                setHasBusinessInfo(hasAllRequiredFields);
              }
            })
            .catch((error: any) => {
              console.error('Error updating business details:', error);
            });
          
          // Clear session storage after use
          sessionStorage.removeItem('businessDetailFormData');
        }
      }
    } catch (error) {
      console.error('Error processing business hub data:', error);
    }
  }, [business, businessId]);

  // Filter and sort citations
  useEffect(() => {
    if (!citations.length) {
      setFilteredCitations([]);
      return;
    }
    
    let filtered = [...citations];
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(citation => 
        (citation.domain_url ? citation.domain_url.toLowerCase().includes(query) : citation.url_path?.toLowerCase().includes(query)) ||
        citation.status?.toLowerCase().includes(query)
      );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(citation => citation.status === statusFilter);
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      const aValue = a[sortField as keyof typeof a];
      const bValue = b[sortField as keyof typeof b];
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      return sortDirection === 'asc'
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number);
    });
    
    setFilteredCitations(filtered);
    setCurrentPage(1);
  }, [citations, searchQuery, statusFilter, sortField, sortDirection]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusBadge = (citation: Citation) => {
    // Calculate estimated completion time (6 hours from creation)
    const getEstimatedTime = () => {
      if (!citation.created_at) return '';
      const hoursElapsed = (Date.now() - new Date(citation.created_at).getTime()) / 3600000;
      const hoursRemaining = Math.max(0, Math.ceil(6 - hoursElapsed));
      return hoursRemaining > 0 ? ` (≈${hoursRemaining}h left)` : ' (ready soon)';
    };
    
    /* Deployment status checks temporarily disabled
    if (citation.status === 'DEPLOYED' && deploymentStatuses[citation.id] === 'PENDING') {
      return (
        <Badge variant="secondary" className="bg-blue-50 text-blue-600 hover:bg-blue-50">
          <Clock className="w-3 h-3 mr-1" />
          Deployment in Progress
        </Badge>
      );
    }
    
    if (citation.status === 'DEPLOYED' && 
        deploymentStatuses[citation.id] && 
        !['PENDING', 'COMPLETED', 'FAILED'].includes(deploymentStatuses[citation.id])) {
      return (
        <Badge variant="secondary" className="bg-purple-50 text-purple-600 hover:bg-purple-50">
          <AlertCircle className="w-3 h-3 mr-1" />
          Deployment Status: {deploymentStatuses[citation.id]}
        </Badge>
      );
    }
    */
    
    switch (citation.status) {
      case 'DEPLOYED':
        return (
          <Badge className="bg-green-50 text-green-600 hover:bg-green-50">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Deployed
          </Badge>
        );
      case 'WAITING':
        return (
          <Badge variant="secondary" className="bg-yellow-50 text-yellow-600 hover:bg-yellow-50">
            <Clock className="w-3 h-3 mr-1" />
            Processing{getEstimatedTime()}
          </Badge>
        );
      case 'NEW_DOMAIN_PENDING':
        return (
          <Badge variant="secondary" className="bg-blue-50 text-blue-600 hover:bg-blue-50">
            <CircleDot className="w-3 h-3 mr-1" />
            New Domain Pending{getEstimatedTime()}
          </Badge>
        );
      case 'FAILED':
        return (
          <Badge variant="secondary" className="bg-yellow-50 text-yellow-600 hover:bg-yellow-50">
            <Clock className="w-3 h-3 mr-1" />
            Pending{getEstimatedTime()}
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            {citation.status}
          </Badge>
        );
    }
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Calculate pagination
  const totalPages = Math.ceil(filteredCitations.length / ITEMS_PER_PAGE);
  const paginatedLinks = filteredCitations.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Persist AI content + indexing preference to the business
  const updateAiIndexingPreference = async (enabled: boolean) => {
    if (!businessId) return;
    if (enabled === aiIndexingEnabled) return;
    if (isLoading || !business) return; // guard against partial data

    const previous = aiIndexingEnabled;
    setIsSavingAiToggle(true);
    try {
      // Always fetch fresh server state to avoid overwriting fields with stale data
      const refreshed = await axios.get(`/citations/business/${businessId}/`);
      const serverDetails = (refreshed.data?.business_details || {}) as Record<string, any>;

      const mergedDetails = {
        ...serverDetails,
        ai_indexing_enabled: enabled,
        ai_content_enabled: enabled,
      };

      const updatePayload = {
        business_details: mergedDetails,
        status: 'ACTIVE',
      };

      console.log('Updating AI content + indexing preference', { businessId, updatePayload });
      await axios.put(`/citations/business/${businessId}/`, updatePayload);

      setAiIndexingEnabled(enabled);
      setBusiness({
        ...(refreshed.data || {}),
        business_details: mergedDetails,
      } as any);

      toast({
        title: enabled ? 'AI Content + Indexing Enabled' : 'AI Content + Indexing Disabled',
        description: enabled
          ? 'New citations will include AI-written content and be queued for indexing.'
          : 'New citations will be created without AI content or indexing.',
      });
    } catch (error: any) {
      setAiIndexingEnabled(previous);
      console.error('Failed to update AI indexing preference', { businessId, enabled, error: error?.response || error });
      toast({
        title: 'Failed to save preference',
        description: error?.response?.data?.detail || error?.message || 'Unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingAiToggle(false);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      // Convert the filtered data to CSV
      const headers = ['Status', 'Created', 'URL'];
      const csvData = [
        headers.join(','),
        ...filteredCitations.map(citation => [
          citation.status,
          formatDate(citation.created_at),
          citation.domain_url || citation.url_path
        ].join(','))
      ].join('\n');

      // Create blob and download
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${business?.business_details?.name || 'business'}-citations-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Export Successful",
        description: "Your data has been exported to CSV",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "There was an error exporting your data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingBusinessItem, setPendingBusinessItem] = useState<Business | null>(null);
  const [dangerZoneOpen, setDangerZoneOpen] = useState(false);
  
  // Simple polling for citation updates
  const pollingIntervalRef = useRef<number | null>(null);


  useEffect(() => {
    if (!business || !businessId) return;
    
    const fetchBonusCitationsData = async () => {
      try {
        const businessIdOrUuid = business.uuid || business.id;
        if (!businessIdOrUuid) return;
        
        const { fetchBonusCitations } = await import('@/lib/server-actions/citations');
        const data = await fetchBonusCitations({ 
          business_id: businessIdOrUuid.toString(),
          page: 1,
          page_size: 1
        });
        
        setBonusCitations(data.results || []);
      } catch (err) {
        console.error('Error fetching bonus citations:', err);
        setBonusCitations([]);
      }
    };
    
    const fetchOneTimePurchasesData = async () => {
      try {
        const { fetchOneTimePurchases } = await import('@/lib/server-actions/citations');
        const data = await fetchOneTimePurchases();
        setOneTimePurchases(Array.isArray(data) ? data : 
                          (data && 'results' in data) ? data.results : []);
      } catch (err) {
        console.error('Error fetching one-time purchases:', err);
        setOneTimePurchases([]);
      }
    };
    
    fetchBonusCitationsData();
    fetchOneTimePurchasesData();
  }, [business, businessId]);

  // Set up polling when business data is loaded
  useEffect(() => {
    if (!business) return;
    
    const businessIdOrUuid = business.uuid || business.id;
    if (!businessIdOrUuid) return;
    
    // Function to refresh citations data
    const refreshCitations = async () => {
      try {
        const citationsRes = await listCitations({ business_id: businessIdOrUuid.toString() });
        const newCitations = citationsRes.results || [];
        
        // Only update and notify if there's a meaningful change
        const hasNewCitations = newCitations.length !== citations.length;
        const hasStatusChanges = newCitations.some((newCitation: any) => {
          const existingCitation = citations.find((c: any) => c.id === newCitation.id);
          return existingCitation && existingCitation.status !== newCitation.status;
        });
        
        if (hasNewCitations || hasStatusChanges) {
          setCitations(newCitations);
          toast({
            title: "Citations Updated",
            description: "Citation status has been updated"
          });
        }
        
        const deployedCitations = newCitations.filter((citation: any) => citation.status === "DEPLOYED");
        /* Deployment status checks temporarily disabled
        if (deployedCitations.length > 0) {
          const statusRes = await checkDeploymentStatus();
          const newDeploymentStatuses: Record<string, string> = {};
          
          statusRes.results.forEach(result => {
            newDeploymentStatuses[result.citation_id] = result.deployment_status;
          });
          
          setDeploymentStatuses(newDeploymentStatuses);
        }
        */
        
        setLastUpdated(new Date());
        
        const allDeployed = newCitations.every((citation: any) => 
          citation.status === "DEPLOYED" 
          /* Deployment status check temporarily disabled
          && (!deploymentStatuses[citation.id] || deploymentStatuses[citation.id] === "COMPLETED")
          */
        );
        
        if (allDeployed && pollingInterval < 30000) {
          setPollingInterval(30000);
        } else if (!allDeployed && pollingInterval > 10000) {
          setPollingInterval(10000);
        }
      } catch (error) {
        console.error("Error refreshing citations:", error);
      }
    };
    
    // Set up interval to refresh citations regularly
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    pollingIntervalRef.current = window.setInterval(refreshCitations, pollingInterval);
    
    // Clean up on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [business, citations]);

  // Function to handle adding a new citation
  const handleAddCitation = async (businessItem: Business) => {
    if (!business) return;
    
    if (!hasBusinessInfo && !useTestData) {
      const businessDetails = business?.business_details || {};
      const missingDescription = !businessDetails.description;
      
      toast({
        title: "Business Information Required",
        description: missingDescription 
          ? "Please provide a business description before creating citations. A complete description is required."
          : "Please complete your business information before creating citations.",
        variant: "destructive",
      });
      setShowBusinessForm(true);
      return;
    }
    
    // Validate phone number is present (unless in test mode)
    if (!useTestData) {
      const phoneNumber = business?.business_details?.phone_number;
      if (!phoneNumber || phoneNumber.trim() === "") {
        toast({
          title: "Phone Number Required",
          description: "A valid phone number is required to create citations. Please add your business phone number before proceeding.",
          variant: "destructive",
        });
        setShowBusinessForm(true);
        return;
      }
    }
    
    // Store business item for confirmation dialog
    setPendingBusinessItem(businessItem);
    setShowConfirmation(true);
  };
  
  // Function to create citation after confirmation
  const confirmCreateCitation = async () => {
    if (!business || !pendingBusinessItem) return;
    
    setIsCitationCreating(true);

    try {
      // Use the server action to create the citation
      const businessIdOrUuid = business.uuid || business.id;
      
      if (businessIdOrUuid) {
        if (useTestData && !hasBusinessInfo) {
          const payload = {
            business_details: testBusinessData,
            status: "ACTIVE"
          };
          
          console.log("Updating business with test data:", payload);
          
          await axios.put(`/citations/business/${businessIdOrUuid}/`, payload);
          
          const updatedBusiness = {
            ...business,
            business_details: {
              ...(business.business_details || {}),
              ...testBusinessData
            }
          };
          setBusiness(updatedBusiness);
          setHasBusinessInfo(true);
        }
        
        // Pass the test mode flag to the server action
        const newCitation = await createCitation(businessIdOrUuid.toString(), useTestData);
        
        toast({
          title: "Citation creation started",
          description: `Your citations will be completd in 30 minutes..`,
        });

        // Use the server action to refresh citations
        const citationsRes = await listCitations({ business_id: businessIdOrUuid.toString() });
        setCitations(citationsRes.results || []);
        
        // Collapse the business info dropdown after successful citation creation
        setShowBusinessForm(false);
        
        // The background polling will automatically handle status updates
      } else {
        throw new Error("Business ID is not available");
      }
    } catch (error: any) {
      console.error("Error creating citation:", error);
      
      // Extract error message from API response if available
      let errorMessage = "";
      
      if (error.response?.data?.error) {
        // Use the specific error message from the API
        errorMessage = error.response.data.error;
        console.log("API error message:", errorMessage);
      } else if (error instanceof Error) {
        errorMessage = error.message;
        console.log("Error message:", errorMessage);
      } else {
        errorMessage = String(error);
      }
      
      // Check if the error is related to upgrade/subscription
      const is403Error = errorMessage.includes("403") || errorMessage.includes("Forbidden");
      const isUpgradeRequired = 
        is403Error ||
        errorMessage.toLowerCase().includes("upgrade") || 
        errorMessage.toLowerCase().includes("premium") ||
        errorMessage.toLowerCase().includes("paid") ||
        errorMessage.toLowerCase().includes("subscription") ||
        errorMessage.toLowerCase().includes("plan");
      
      if (isUpgradeRequired) {
        toast({
          title: "Upgrade Required",
          description: (
            <div>
              {errorMessage || "This feature requires a premium subscription."}
              <Link href="/upgrade" className="ml-2 underline font-medium">
                Upgrade now
              </Link>
            </div>
          ),
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: errorMessage || "Could not create a new citation. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setIsCitationCreating(false);
      setShowConfirmation(false);
    }
  };

  // Function to retry a failed citation
  const retryDeployment = async (citationId: number | string) => {
    try {
      // Use the server action for retrying
      await retryCitation(citationId);
      toast({
        title: "Retry started",
        description: "Deployment retry for citation " + citationId,
      });
      
      // Use the server action to refresh the list
      if (business) {
        const businessIdOrUuid = business.uuid || business.id;
        if (businessIdOrUuid) {
          const citationsRes = await listCitations({ business_id: businessIdOrUuid.toString() });
          setCitations(citationsRes.results || []);
          
          // The background polling will automatically handle status updates
        }
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Could not retry citation deployment.",
        variant: "destructive",
      });
    }
  };

  const handleIndexSubmit = () => {
    toast({
      title: "Indexing Started",
      description: "We'll notify you once the process is complete. This may take up to 24 hours.",
    });
    setShowIndexDialog(false);
  };
  
  const handleCheckout = async (optionsOrEvent?: { purchase_type: "localboost" | "superboost" } | React.MouseEvent) => {
    if (!business || !businessId) return;
    
    setIsLoading(true);
    try {
      // Check if the parameter is a MouseEvent (from onClick) or options object
      const purchaseType = optionsOrEvent && 
        typeof optionsOrEvent === 'object' && 
        'purchase_type' in optionsOrEvent
        ? optionsOrEvent.purchase_type 
        : "superboost";
      
      if (purchaseType === "localboost") {
        try {
          // Check eligibility and activate free LocalBoost if available
          const { tryActivateFreeLocalBoost } = await import('@/lib/server-actions/citations');
          const result = await tryActivateFreeLocalBoost(businessId.toString());
          
          if (result.success && result.activated) {
            console.log(`Free LocalBoost activated successfully. Remaining: ${result.remaining_boosts}`);
            return;
          }
        } catch (error) {
          console.error('Error checking free LocalBoost eligibility:', error);
        }
      }
      
      console.log(`Initiating checkout for business: ${businessId}, purchase type: ${purchaseType}`);
      const response = await createCheckoutSession({ 
        businessId: businessId.toString(), 
        purchaseType 
      });
      
      if (response.url) {
        console.log(`Opening checkout URL in new tab: ${response.url}`);
        window.open(response.url, '_blank', 'noopener,noreferrer');
      } else {
        throw new Error("Checkout URL not received.");
      }
    } catch (err: any) {
      console.error('Checkout failed:', err);
      toast({
        variant: "destructive",
        title: "Checkout Failed",
        description: err.message || 'Failed to initiate checkout. Please try again.'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Helper functions for activity log
  const getActivityIcon = (eventType: string) => {
    switch (eventType) {
      case 'BUSINESS_CREATED':
        return <FilePlus className="h-4 w-4 text-green-600" />;
      case 'CITATION_STARTED':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'CITATION_COMPLETED':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'CITATION_FAILED':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'CITATION_RETRIED':
        return <RefreshCcw className="h-4 w-4 text-amber-600" />;
      default:
        return <CircleDot className="h-4 w-4 text-gray-600" />;
    }
  };
  
  const getActivityTitle = (eventType: string) => {
    switch (eventType) {
      case 'BUSINESS_CREATED':
        return 'Business Created';
      case 'CITATION_STARTED':
        return 'Citation Started';
      case 'CITATION_COMPLETED':
        return 'Citation Completed';
      case 'CITATION_FAILED':
        return 'Citation Failed';
      case 'CITATION_RETRIED':
        return 'Citation Retry Attempted';
      default:
        return eventType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  // Handle business information save
  const handleBusinessInfoSave = async (businessData: any) => {
    console.log("Business data saved:", businessData);
    
    // Check if all required fields are filled
    const requiredFields = ['name', 'address', 'phone_number', 'description'];
    const hasAllRequiredFields = requiredFields.every(field => !!businessData[field]);
    console.log("Business info complete check:", 
      requiredFields.map(field => ({ field, value: businessData[field] })));
    
    setHasBusinessInfo(hasAllRequiredFields);
    setShowBusinessForm(false);
    
    if (business) {
      const updatedBusiness = {
        ...business,
        business_details: {
          ...(business.business_details || {}),
          ...businessData
        },
        // Map follow_nofollow back to link_type for the business object
        link_type: businessData.follow_nofollow || "naked"
      };
      console.log("Updated business state:", updatedBusiness);
      setBusiness(updatedBusiness as any);
    }
    
    if (businessId) {
      try {
        // Update the business with both business_details and link_type
        const updatePayload = {
          business_details: businessData,
          status: "ACTIVE",
          link_type: businessData.follow_nofollow || "naked"
        };
        
        await axios.put(`/citations/business/${businessId}/`, updatePayload);
        
        // Fetch fresh data to ensure consistency
        const businessRes = await axios.get(`/citations/business/${businessId}/`);
        console.log("Fresh business data loaded after save:", businessRes.data);
        setBusiness(businessRes.data);
      } catch (err) {
        console.error("Error fetching updated business data:", err);
      }
    }
    
    toast({
      title: "Business Information Updated",
      description: "Your business information has been saved successfully.",
    });
  };

  const handleDeleteBusiness = async () => {
    if (!businessId) return;
    
    setIsDeleting(true);
    try {
      await axios.post('/citations/delete-all-citations/', {
        business_uuid: businessId
      });
      
      toast({
        title: "Business Deleted",
        description: "Your business and all associated citations have been scheduled for deletion."
      });
      
      router.push('/citations');
    } catch (error: any) {
      console.error("Error deleting business:", error);
      // Handle rate limit error specifically
      if (error.response?.status === 429) {
        toast({
          title: "Daily Limit Reached",
          description: error.response.data.error,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Error",
          description: error.response?.data?.error || "Failed to delete business. Please try again.",
          variant: "destructive"
        });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Function to open the boost modal
  const handleBoostClick = () => {
    setIsBoostModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="container max-w-7xl mx-auto py-6 px-4">
        {/* Removed standalone CitationIndicator - now integrated into BoostBanner */}
        {/* Commented out Deployment Countdown Banner 
        {showDeploymentBanner && (
          <div className="mb-6 border rounded-lg p-4 shadow-sm">
            <h3 className="text-center font-medium mb-3">$500 in 7 Days</h3>
            <div className="grid grid-cols-4 gap-2 text-center mb-4">
              <div className="flex flex-col items-center">
                <div className="bg-indigo-600 text-white font-bold text-2xl w-12 h-12 flex items-center justify-center rounded">{countdownMinutes >= 60 ? Math.floor(countdownMinutes / 60).toString() : '0'}</div>
                <div className="text-xs text-gray-500 mt-1">DAYS</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="bg-indigo-600 text-white font-bold text-2xl w-12 h-12 flex items-center justify-center rounded">{countdownMinutes % 60}</div>
                <div className="text-xs text-gray-500 mt-1">HRS</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="bg-indigo-600 text-white font-bold text-2xl w-12 h-12 flex items-center justify-center rounded">{countdownSeconds >= 60 ? Math.floor(countdownSeconds / 60).toString() : '0'}</div>
                <div className="text-xs text-gray-500 mt-1">MINS</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="bg-indigo-600 text-white font-bold text-2xl w-12 h-12 flex items-center justify-center rounded">{countdownSeconds % 60}</div>
                <div className="text-xs text-gray-500 mt-1">SECS</div>
              </div>
            </div>
            <div className="flex items-center gap-2 justify-center mb-4">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <span className="text-sm">Citation deployment in progress</span>
            </div>
            <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
              View Milestone
            </Button>
          </div>
        ) */}

        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push('/citations')}
            className="mb-4 hover:bg-gray-100"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          


          <div className="flex flex-col space-y-4">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div className="flex items-center gap-4">
                <h1 className="text-2xl font-semibold">
                  {business?.business_details?.name || "Loading business..."}
                </h1>
                {citations.length === 1 && (
                  <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100 border border-orange-200">
                    ✨ Test Citations
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center gap-4">
                
                <Button 
                  onClick={() => {
                    // Don't allow creating citations if they already exist
                    if (citations.length > 0) return;
                    
                    const businessItem = business ? { id: business.id } : undefined;
                    if (businessItem) {
                      handleAddCitation(businessItem as Business);
                    }
                  }}
                  disabled={(!hasBusinessInfo && !useTestData) || isCitationCreating || citations.length > 0}
                  className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCitationCreating ? (
                    <>
                      <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Creating...
                    </>
                  ) : citations.length > 0 ? (
                    <>Citations Already Created</>
                  ) : (
                    <>Create Citations</>
                  )}
                </Button>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mt-4">
              <div className="flex items-center space-x-2">
              </div>
              
              <div className="flex flex-wrap items-center gap-4">
                {/* Only show test mode toggle if no citations exist yet */}
                {citations.length === 0 && (
                  <div className="flex items-center space-x-2" key="test-mode-toggle">
                    <Switch
                      id="testModeToggle"
                      checked={useTestData}
                      onCheckedChange={(checked) => {
                        setUseTestData(checked);
                        if (checked && business) {
                          // Set up the pending business item for confirmation dialog
                          setPendingBusinessItem(business);
                          // Automatically open confirmation popup when test mode is enabled
                          setShowConfirmation(true);
                        }
                      }}
                      className={useTestData ? "data-[state=checked]:bg-orange-500" : ""}
                    />
                    <Label 
                      htmlFor="testModeToggle" 
                      className={`font-medium ${useTestData ? "text-orange-500" : ""}`}
                    >
                      ✨ Test Mode
                    </Label>
                  </div>
                )}

                {/* AI Content + Indexing toggle */}
                <div className="flex items-center space-x-2" key="ai-indexing-toggle">
                  <Switch
                    id="aiIndexingToggle"
                    checked={aiIndexingEnabled}
                    onCheckedChange={(checked) => updateAiIndexingPreference(checked)}
                    disabled={isSavingAiToggle || isLoading || !business}
                    className={aiIndexingEnabled ? "data-[state=checked]:bg-blue-600" : ""}
                  />
                  <Label htmlFor="aiIndexingToggle" className={`font-medium ${aiIndexingEnabled ? 'text-blue-600' : ''}`}>
                    AI Content + Indexing
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label="What is AI Content + Indexing?"
                        className="text-gray-500 hover:text-gray-700"
                      >
                        <Info className="h-4 w-4" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-80">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-blue-600" />
                          <p className="font-medium text-sm">AI Content + Indexing</p>
                        </div>
                        <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                          <li>AI‑written titles and descriptions tailored to your business</li>
                          <li>Automatic indexing submissions for faster discovery</li>
                          <li>Works worldwide; no extra steps required</li>
                        </ul>
                        <Button variant="outline" size="sm" className="w-full" onClick={() => setShowAIVideo(true)}>
                          Watch 1‑min overview
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                
                {hasBusinessInfo && (
                  <Button 
                    variant="outline"
                    onClick={() => setShowBusinessForm(!showBusinessForm)}
                    className="flex items-center gap-2 w-full sm:w-auto"
                  >
                    <div className="flex items-center">
                      <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
                      Business Info
                    </div>
                    {showBusinessForm ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>


        {/* Business Information Form for users who already completed it */}
        {hasBusinessInfo && showBusinessForm && (
          <div className="mb-6">
            <BusinessInformationForm 
              businessId={businessId}
              initialData={{
                ...business?.business_details,
                follow_nofollow: (business as any)?.link_type || business?.business_details?.follow_nofollow || "naked"
              }}
              onSave={handleBusinessInfoSave}
              onToggle={() => setShowBusinessForm(!showBusinessForm)}
              isExpanded={true}
              showAlert={false}
            />
          </div>
        )}

        {/* Business Information Alert & Form (merged component) */}
        {!hasBusinessInfo && !useTestData && (
          <div className="mb-6">
            <BusinessInformationForm 
              businessId={businessId}
              initialData={{
                ...business?.business_details,
                follow_nofollow: (business as any)?.link_type || business?.business_details?.follow_nofollow || "naked"
              }}
              onSave={handleBusinessInfoSave}
              onToggle={() => setShowBusinessForm(!showBusinessForm)}
              isExpanded={showBusinessForm}
              showAlert={true}
              onTestModeClick={() => {
                setUseTestData(true);
                toast({
                  title: "Test Mode Enabled",
                  description: "Citations will be created with sample data.",
                });
              }}
            />
          </div>
        )}

        {/* Use BoostBanner with business object for created_at timestamp */}
        {business && business.uuid && 
          citations.length > 0 && 
          bonusCitations.length === 0 && 
          !isLoading && 
          !useTestData && 
          !business?.business_details?.test_mode && (
          <BoostBanner 
            businessId={business.uuid}
            business={business}
            onBoostClick={handleBoostClick}
          />
        )}

        {/* Upgrade Banner for Test Citations */}
        {business && business.uuid && 
          citations.length > 0 && 
          !isLoading && 
          (useTestData || business?.business_details?.test_mode) && (
          <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-blue-900 mb-1">
                    Upgrade to Create Real Citations for {business?.business_details?.name || 'Your Business'}!
                  </h3>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-blue-700">
                      <svg className="w-4 h-4 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Create citations on 350+ high-authority domains
                    </div>
                    <div className="flex items-center text-sm text-blue-700">
                      <svg className="w-4 h-4 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Boost your Google Maps ranking
                    </div>
                    <div className="flex items-center text-sm text-blue-700">
                      <svg className="w-4 h-4 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Start getting more customers online
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <Link 
                  href="/upgrade"
                  className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 font-medium rounded-md"
                >
                  Upgrade to Pro Plans
                </Link>
                <p className="text-xs text-blue-600 mt-2">
                  ✨ You're currently using test citations
                </p>
              </div>
            </div>
          </div>
        )}

        {/* CITATIONS TABLE */}
        {/* Only show citations card if business info is complete or test mode is active */}
        {(hasBusinessInfo || useTestData) && (
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div className="space-y-1">
                <h3 className="text-lg font-medium">All Citations</h3>
                <p className="text-sm text-gray-500">
                  {filteredCitations.length} citations found
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mt-4 sm:mt-0">
                <div className="relative w-full sm:w-auto">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                  <Input
                    placeholder="Search citations..."
                    className="pl-9 w-full"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-4">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-[150px]">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="WAITING">WAITING</SelectItem>
                      <SelectItem value="DEPLOYED">DEPLOYED</SelectItem>
                      <SelectItem value="FAILED">PENDING</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="outline" 
                    onClick={handleExport}
                    disabled={isExporting || filteredCitations.length === 0}
                    className="flex items-center gap-2 w-full sm:w-auto"
                  >
                    {isExporting ? (
                      <>
                        <div className="size-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                        Exporting...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        Export
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Upgrade Banner */}
            {/* <div className="mb-6 bg-gradient-to-r from-blue-600 to-blue-500 rounded-lg p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-white bg-opacity-20 rounded-full p-2">
                    <Zap className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Upgrade Now!</h4>
                    <p className="text-white text-opacity-90 text-sm">
                      Get your business listed on our network of 100+ citation sites
                    </p>
                  </div>
                </div>
                <Link
                  href="/upgrade"
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-white text-blue-600 hover:bg-blue-50 px-4 py-2"
                >
                  Upgrade
                </Link>
              </div>
            </div> */}
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <div className="min-w-full inline-block align-middle px-4 sm:px-0">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow className="bg-gray-50 hover:bg-gray-50">
                      <TableHead className="font-medium">URL</TableHead>
                      <TableHead className="font-medium">
                        Status
                      </TableHead>
                      <TableHead className="font-medium">Created</TableHead>
                      <TableHead className="font-medium">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedLinks.map((citation) => (
                      <TableRow key={citation.id} className="hover:bg-gray-50">
                        <TableCell className="max-w-[180px] sm:max-w-none truncate">
                          {business?.business_details?.test_mode || useTestData || citation.test_mode ? (
                            <a
                              href="https://localrank.pages.dev/bon-bon-hair-salon-nyzmg/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 inline-flex items-center"
                            >
                              <span className="truncate block">localrank.pages.dev/bon-bon-hair-salon-nyzmg</span>
                              <ExternalLink className="ml-1 w-3 h-3 flex-shrink-0" />
                            </a>
                          ) : (citation.status === "DEPLOYED" /* Deployment status check temporarily disabled || deploymentStatuses[citation.id] === 'PENDING' */) && (citation.domain_url || citation.url_path) ? (
                            <a
                              href={citation.domain_url || citation.url_path}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 inline-flex items-center"
                            >
                              <span className="truncate block">{citation.domain_url || citation.url_path}</span>
                              <ExternalLink className="ml-1 w-3 h-3 flex-shrink-0" />
                            </a>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Processing...</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {business?.business_details?.test_mode || useTestData || citation.test_mode ? (
                            <Badge className="bg-green-50 text-green-600 hover:bg-green-50">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Deployed
                            </Badge>
                          ) : (
                            getStatusBadge(citation)
                          )}
                        </TableCell>
                        <TableCell>{formatDate(citation.created_at)}</TableCell>
                        <TableCell>
                          {/* Retry button removed */}
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredCitations.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-6">
                          {isLoading ? "Loading citations..." : "Please input your business information and press 'Create Citations' to get started"}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Pagination */}
            {filteredCitations.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6">
                <div className="text-sm text-gray-500 text-center sm:text-left">
                  Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredCitations.length)} of {filteredCitations.length} results
                </div>
                <div className="flex justify-center sm:justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="w-full sm:w-auto"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="w-full sm:w-auto"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        )}

        {/* Google Ads Boost Banner - positioned under all citations */}
        {/* {business && business.uuid && 
          citations.length > 0 && 
          bonusCitations.length === 0 && 
          !isLoading && (
          <GoogleAdsBoostBanner 
            businessId={business.uuid}
            businessName={business?.business_details?.name}
            onBoostClick={handleBoostClick}
          />
        )} */}

        {/* ACTIVITY LOG */}
        {/* <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="space-y-1">
                <h3 className="text-lg font-medium">Activity Log</h3>
                <p className="text-sm text-gray-500">
                  {activityLogs.length} activities recorded
                </p>
              </div>
            </div>
            
            <div className="overflow-hidden">
              {activityLogs.length > 0 ? (
                <div className="relative">
                  <div className="absolute left-4 top-0 h-full w-px bg-gray-200"></div>
                  <ul className="space-y-4">
                    {activityLogs.map((log) => (
                      <li key={log.id} className="relative pl-10">
                        <div className="absolute left-0 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white">
                          {getActivityIcon(log.event_type)}
                        </div>
                        <div className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
                          <div className="mb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                            <span className="font-medium">{getActivityTitle(log.event_type)}</span>
                            <span className="text-sm text-gray-500">
                              {formatDate(log.created_at)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{log.description}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No activity logs available
                </div>
              )}
            </div>
          </CardContent>
        </Card> */}

        {/* Bonus Citations Section */}
        {businessId && (hasBusinessInfo || useTestData) && !useTestData && !business?.business_details?.test_mode && (
          <BonusCitations 
            businessId={businessId} 
            businessName={business?.business_details?.name}
            onBoostClick={handleBoostClick}
            isTestMode={useTestData || business?.business_details?.test_mode}
          />
        )}

        {/* Business Delete Section - Placed at the bottom */}
        {businessId && hasBusinessInfo && (
          <div className="mt-8">
            <Card className="w-full border-red-200">
              <CardContent className="p-6">
                <Collapsible className="space-y-4" open={dangerZoneOpen} onOpenChange={setDangerZoneOpen}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between cursor-pointer hover:bg-gray-50 -m-2 p-2 rounded-lg transition-colors">
                      <div className="flex items-center gap-4">
                        <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${dangerZoneOpen ? 'rotate-180' : ''}`} />
                        <div className="text-left">
                          <h3 className="text-lg font-medium text-red-700">Danger Zone</h3>
                          <p className="text-sm text-gray-500 mt-1">
                            Once you delete a business, there is no going back. Please be certain.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="destructive"
                          className="w-full"
                          disabled={isDeleting}
                        >
                          {isDeleting ? "Deleting..." : "Delete Business"}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your business
                            and remove all associated citations from our network.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleDeleteBusiness}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete Business
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Indexer Dialog */}
      <Dialog open={showIndexDialog} onOpenChange={setShowIndexDialog}>
        <DialogContent className="sm:max-w-md max-w-[90%] p-0 overflow-hidden">
          <div className="relative rounded-lg bg-gradient-to-r from-blue-500 to-blue-400 p-5 text-white">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 text-blue-100 hover:bg-blue-500/50 hover:text-white"
              onClick={() => setShowIndexDialog(false)}
            >
              <X className="h-5 w-5" />
            </Button>

            <div className="flex flex-col items-center mb-4">
              <h3 className="text-xl font-semibold mb-2">
                Submit {business?.business_details?.name || 'Your Business'} to Indexer
              </h3>
              <p className="text-blue-50 text-center">
                This will send all citations for this business to our indexing service. 
                This process costs $20 and typically takes 24-48 hours.
              </p>
            </div>

            {/* Estimated Completion Time */}
            <div className="text-center mb-4 bg-blue-700 p-3 rounded-lg">
              <p className="text-white font-medium">Estimated completion time: 24-48 hours</p>
            </div>

            <div className="bg-blue-600/30 rounded-lg p-4 mb-5">
              <h4 className="font-medium mb-2 text-white">What's included:</h4>
              <ul className="space-y-2 text-sm">
                <li key="submission" className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-200" />
                  Submission to indexing service
                </li>
                <li key="priority" className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-200" />
                  Priority processing
                </li>
                <li key="report" className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-200" />
                  Detailed indexing report
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-end">
              <Button 
                variant="outline" 
                onClick={() => setShowIndexDialog(false)}
                className="bg-transparent border-white text-white hover:bg-blue-500/50 hover:text-white"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleCheckout}
                disabled={isLoading}
                className="bg-white text-blue-600 hover:bg-gray-100 hover:text-blue-700"
              >
                {isLoading ? 'Processing...' : 'Pay $20 & Start Indexing'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Citation Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Citation Creation</DialogTitle>
            <DialogDescription>
              Please review your citation details before proceeding
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <h4 className="font-medium text-sm">Business</h4>
                <p className="truncate">
                  {useTestData ? "Bon Bon Hair Salon" : (business?.business_details?.name || "Your business")}
                </p>
              </div>
              
              
              {useTestData && (
                <div className="rounded-lg bg-orange-50 p-4 text-orange-800" key="test-mode-dialog-notice">
                  <p className="flex items-center text-sm">
                    <span className="mr-2">✨</span>
                    Test Mode: This will create a citation with FAKE data. No credits will be used.
                  </p>
                </div>
              )}
              
              {/* Subtle upsell: AI Content + Indexing toggle */}
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    <div className="leading-tight">
                      <p className="text-sm font-medium text-gray-900">AI Content + Indexing</p>
                      <p className="text-xs text-gray-600">Boost indexation rate (avg 89%) for faster visibility</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="aiToggleConfirm"
                      checked={aiIndexingEnabled}
                      onCheckedChange={(checked) => updateAiIndexingPreference(checked)}
                      disabled={isSavingAiToggle || isLoading || !business}
                      className={aiIndexingEnabled ? 'data-[state=checked]:bg-blue-600' : ''}
                    />
                    <Label htmlFor="aiToggleConfirm" className={`text-sm ${aiIndexingEnabled ? 'text-blue-600' : 'text-gray-700'}`}>
                      {aiIndexingEnabled ? 'Enabled' : 'Enable'}
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button type="button" aria-label="More info" className="text-gray-500 hover:text-gray-700">
                          <Info className="h-4 w-4" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-80">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">What this does</p>
                          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                            <li>More citations indexed by Google (avg 89% indexation rate)</li>
                            <li>Faster visibility in Maps and Search</li>
                            <li>AI‑written titles and descriptions that improve relevance</li>
                          </ul>
                          <Button variant="outline" size="sm" className="w-full" onClick={() => setShowAIVideo(true)}>
                            Watch 1‑min overview
                          </Button>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
              
              <div className="rounded-lg bg-blue-50 p-4 text-blue-900">
                <h4 className="font-medium mb-2">What happens next:</h4>
                <ul className="space-y-2 text-sm">
                  <li key="create-page" className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    A new citation page will be created
                  </li>
                  <li key="generate-page" className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    The system will generate the page with your business details
                  </li>
                  <li key="receive-url" className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    You'll receive the URL once deployment is complete
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Cancel
            </Button>
            <Button 
              onClick={confirmCreateCitation} 
              disabled={isCitationCreating || citations.length > 0}
              className="bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCitationCreating ? (
                <>
                  <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating...
                </>
              ) : citations.length > 0 ? (
                "Citations Already Created"
              ) : (
                "Create Citations"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Boost Modal */}
      <BoostModal
        isOpen={isBoostModalOpen}
        onClose={() => setIsBoostModalOpen(false)}
        onConfirm={handleCheckout}
      />

      {/* AI Feature Video */}
      <CitationsVideoDialog isOpen={showAIVideo} onClose={() => setShowAIVideo(false)} />
    </div>
  );
};

export default BusinessDetailsPage;
