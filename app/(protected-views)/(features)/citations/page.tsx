"use client";

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import CitationIndicator from '@/components/ui/CitationIndicator';
import BoostBanner from '@/components/ui/BoostBanner';
import { SubscriptionBanner } from '@/components/ui/subscription-banner';
import { BoostModal } from '@/components/ui/BoostModal';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Filter, MoreVertical, CheckCircle2, Clock, AlertTriangle, Plus, Zap, Loader2, Circle, ChevronRight, X, Check, PlayCircle, AlertCircle, Building, CheckCircle } from "lucide-react";
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from "@/components/hooks/use-toast";
import useSWR from "swr";
import axios from "@/lib/axios";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
// import { SubscriptionLimitBanner } from '../scan/components/citations/SubscriptionLimitBanner';
import { getSubscriptionStatus, fetchOneTimePurchases } from '@/lib/server-actions/citations';
import { createCheckoutSession } from '@/lib/server-actions/checkout';
import LocalBoostHistory from './components/LocalBoostHistory';
import { stripPhoneNumber } from '@/lib/utils/phoneUtils';

/**
 * SWR fetcher for businesses
 */
async function fetchBusinesses() {
  const res = await axios.get("/citations/business/");
  return res.data;
}

const ITEMS_PER_PAGE = 10;

const StatusBadge = ({ status }: { status: string }) => {
  // Convert status to lowercase for case-insensitive comparison
  const statusLower = status?.toLowerCase() || '';
  
  switch (statusLower) {
    case 'active':
      return (
        <Badge className="bg-green-50 text-green-600 hover:bg-green-50">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Active
        </Badge>
      );
    case 'pending':
      return (
        <Badge variant="secondary" className="bg-yellow-50 text-yellow-600 hover:bg-yellow-50">
          <Clock className="w-3 h-3 mr-1" />
          Pending
        </Badge>
      );
    default:
      return (
        <Badge variant="destructive">
          <AlertTriangle className="w-3 h-3 mr-1" />
          Error
        </Badge>
      );
  }
};

const CitationsPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, error, mutate, isLoading } = useSWR("/citations/business/", fetchBusinesses);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<any>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [filteredBusinesses, setFilteredBusinesses] = useState<any[]>([]);
  const [hasBusinessInfo, setHasBusinessInfo] = useState(false);
  const [showDeploymentBanner, setShowDeploymentBanner] = useState(false);
  const [isUnlimitedPlan, setIsUnlimitedPlan] = useState(false);
  const [showSubscriptionBanner, setShowSubscriptionBanner] = useState(false);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);
  const [businessBoosts, setBusinessBoosts] = useState<Record<string, boolean>>({});
  const [hasCitations, setHasCitations] = useState(false);
  // Video dialog removed - now linking directly to overview page

  
  const pulseAnimation = `
    @keyframes green-pulse {
      0% { opacity: 0.5; }
      50% { opacity: 1; }
      100% { opacity: 0.5; }
    }
    
    .green-pulse-indicator {
      animation: green-pulse 2s infinite;
      background-color: #10b981;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
      margin-right: 8px;
    }
  `;

  
  const [totalCitations, setTotalCitations] = useState(2312); // Default fallback number
  const [isCitationsLoading, setIsCitationsLoading] = useState(true);
  const [citationsError, setCitationsError] = useState(false);

  useEffect(() => {
    // Process URL parameters for business data
    const businessNameParam = searchParams.get("businessName");
    const businessIdParam = searchParams.get("businessId");
    const addressParam = searchParams.get("address");
    const urlParam = searchParams.get("url");
    const latParam = searchParams.get("lat");
    const lngParam = searchParams.get("lng");
    const tagsParam = searchParams.get("tags");
    
    // if (businessNameParam) {
    //   setBusinessName(businessNameParam);
    // }

    // If we have comprehensive business data from URL parameters, auto-create the business
    if (businessNameParam && businessIdParam) {
      const businessData = {
        id: businessIdParam,
        name: businessNameParam,
        address: addressParam || '',
        url: urlParam || '',
        latitude: latParam ? Number(latParam) : undefined,
        longitude: lngParam ? Number(lngParam) : undefined,
        tags: tagsParam ? tagsParam.split(',').map(tag => tag.trim()) : [],
        description: tagsParam ? tagsParam.split(',').map(tag => tag.trim()).join(', ') || 'Local business providing quality services' : 'Local business providing quality services'
      };
      
      console.log('Found business data from URL parameters:', businessData);
      
      // Auto-click add business button and handle form population
      setTimeout(() => {
        // Automatically create the business with prepopulated data
        createBusinessWithData(businessData);
      }, 500);
      
      toast({
        title: "Business Information Loaded",
        description: `Setting up citations for ${businessData.name}`,
      });
    }

    const fetchTotalCitations = async () => {
      try {
        setIsCitationsLoading(true);
        const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const response = await axios.get(`${BACKEND_API_URL}/citations/total-citations/`);
        console.log('Total citations API response:', response.data);
        if (response.data && response.data.total_citations) {
          setTotalCitations(response.data.total_citations);
        }
        setCitationsError(false);
      } catch (err) {
        console.error('Error fetching total citations:', err);
        setCitationsError(true);
      } finally {
        setIsCitationsLoading(false);
      }
    };

    fetchTotalCitations();
  }, []);

  
  // Form state for adding a new Business
  const [addStatus, setAddStatus] = useState<"idle"|"loading"|"error"|"success">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  // const [businessName, setBusinessName] = useState(""); // No longer needed - removed text field

  useEffect(() => {
    setShowDeploymentBanner(hasCitations);
  }, [hasCitations]);
  
  useEffect(() => {
    const fetchSubscriptionStatus = async () => {
      try {
        const subscriptionData = await getSubscriptionStatus();
        setIsUnlimitedPlan(subscriptionData.plan === "CITATIONS_UNLIMITED");
        setShowSubscriptionBanner(subscriptionData.plan === "FREE");
      } catch (error) {
        console.error("Error fetching subscription status:", error);
      }
    };
    
    fetchSubscriptionStatus();
  }, []);
  
  useEffect(() => {
    const fetchBusinessBoostStatus = async () => {
      try {
        const purchases = await fetchOneTimePurchases();
        const purchasesData = Array.isArray(purchases) ? purchases : 
                            (purchases && 'results' in purchases) ? purchases.results : [];
        
        const boostsByBusiness: Record<string, boolean> = {};
        
        purchasesData.forEach((purchase: any) => {
          if (purchase.business_uuid) {
            boostsByBusiness[purchase.business_uuid] = true;
          }
        });
        
        setBusinessBoosts(boostsByBusiness);
        
        // Check if there are any citations to determine whether to show the banner
        if (data?.results && data.results.length > 0) {
          setHasCitations(true);
        }
      } catch (err) {
        console.error('Error checking purchased boosts:', err);
      }
    };
    
    if (data?.results) {
      fetchBusinessBoostStatus();
    }
  }, [data]);

  // Filter businesses based on search
  React.useEffect(() => {
    if (!data?.results) return;
    
    if (searchTerm) {
      const filtered = data.results.filter((business: any) => 
        (business.business_details?.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (business.business_details?.domain || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (business.business_details?.category || "").toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredBusinesses(filtered);
      setCurrentPage(1);
    } else {
      setFilteredBusinesses(data.results);
    }
  }, [searchTerm, data]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredBusinesses.length / ITEMS_PER_PAGE);
  const paginatedBusinesses = filteredBusinesses.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleAddBusiness = () => {
    router.push('/citations/submit');
  };

  // Create a new business with prepopulated data from business page
  const createBusinessWithData = async (businessData: any) => {
    setAddStatus("loading");
    setErrorMsg("");

    // Validate phone number is present
    const phoneNumber = stripPhoneNumber(businessData.phoneNumber);
    if (!phoneNumber) {
      setAddStatus("error");
      setErrorMsg("Phone number is required to create citations. Please ensure your business has a valid phone number.");
      return;
    }

    try {
      // Enhanced body with data from business page
      const body = {
        business_details: {
          name: businessData.name || "Business Name",
          tagline: businessData.description || "Added from Business Hub",
          address: businessData.address || "123 Main St",
          city: businessData.address ? businessData.address.split(',')[1]?.trim() || "New York" : "New York",
          state: businessData.address ? businessData.address.split(',')[2]?.trim() || "NY" : "NY",
          postal_code: "10001",
          phone_number: phoneNumber, // Use validated phone number
          website: businessData.url || "https://example.com",
          category: businessData.tags && businessData.tags.length > 0 ? businessData.tags[0] : "Business Services",
          domain: businessData.url || "https://example.com"
        },
        status: "ACTIVE",
        link_type: "NAKED" // Set link type to Naked as requested
      };
      
      const response = await axios.post("/citations/business/", body);
      console.log("Business creation API response:", response.data);
      
      setAddStatus("success");
      // setBusinessName(""); // No longer needed - removed text field
      
      // Store the business data for the business detail page with a different key
      // Don't clear the original data yet - let the business detail page handle it
      sessionStorage.setItem('businessDetailFormData', JSON.stringify({
        ...businessData,
        businessId: response.data.uuid,
        linkType: 'NAKED' // Ensure link type is passed
      }));
      
      // Revalidate so newly added Business appears
      mutate();
      
      toast({
        title: "Business Added with Citation Setup",
        description: "Your business has been successfully added and prepared for citations.",
      });

      localStorage.setItem('citationSubmissionTime', Date.now().toString());
      
      // Automatically redirect to the newly created business page
      if (response.data && response.data.uuid) {
        router.push(`/citations/business/${response.data.uuid}`);
      }
    } catch (err: any) {
      console.error("Failed creating business:", err);
      setAddStatus("error");
      setErrorMsg(err?.response?.data?.detail || "Error creating business. Please try again.");
    }
  };

  // Create a new business (original function)
  const createBusiness = async () => {
    setAddStatus("loading");
    setErrorMsg("");

    try {
      // Create a new business with placeholder data that users will update
      const body = {
        business_details: {
          name: "New Business", // Generic placeholder name
          tagline: "Your business tagline",
          address: "123 Main St",
          city: "New York",
          state: "NY",
          postal_code: "10001",
          phone_number: "", // Remove hardcoded phone - user must provide valid phone number
          website: "https://example.com",
          category: "Business Services"
        },
        status: "ACTIVE"
      };
      const response = await axios.post("/citations/business/", body);
      console.log("Business creation API response:", response.data);
      console.log("Status value from API:", response.data.status);
      
      setAddStatus("success");
      // Revalidate so newly added Business appears
      mutate();
      toast({
        title: "Business Profile Created",
        description: "Now let's add your business details.",
      });

      localStorage.setItem('citationSubmissionTime', Date.now().toString());
      
      // Automatically redirect to the newly created business page
      if (response.data && response.data.uuid) {
        router.push(`/citations/business/${response.data.uuid}`);
      }
    } catch (err: any) {
      console.error("Failed creating business:", err);
      setAddStatus("error");
      setErrorMsg(err?.response?.data?.detail || "Error creating business. Please try again.");
    }
  };

  const handleDelete = () => {
    // Delete business
    if (!selectedBusiness?.uuid) return;
    
    axios.delete(`/citations/business/${selectedBusiness.uuid}/`)
      .then(() => {
        toast({
          title: "Business Deleted",
          description: "The business has been removed from our network.",
        });
        setShowDeleteDialog(false);
        localStorage.setItem('citationSubmissionTime', Date.now().toString());
        // Revalidate to update the list
        mutate();
      })
      .catch((err: any) => {
        toast({
          title: "Delete Failed",
          description: err?.response?.data?.detail || "Failed to delete business. Please try again.",
          variant: "destructive",
        });
      });
  };

  const handleEdit = (business: any) => {
    router.push(`/citations/submit?edit=${business.id}`);
  };

  
  const handleBoostClick = (business: any) => {
    setSelectedBusiness(business);
    setIsBoostModalOpen(true);
  };
  
  const handleCheckout = async (details: { purchase_type: "localboost" | "superboost" }) => {
    if (!selectedBusiness) return;
    
    setIsCheckoutLoading(true);
    setCheckoutError(null);
    try {
      // Check for free LocalBoost eligibility only if the purchase type is localboost
      if (details.purchase_type === "localboost") {
        try {
          const { tryActivateFreeLocalBoost } = await import('@/lib/server-actions/citations');
          const result = await tryActivateFreeLocalBoost(selectedBusiness.uuid);
          
          if (result.success && result.activated) {
            console.log(`Free LocalBoost activated successfully.`);
            
            const updatedBoosts = { ...businessBoosts };
            updatedBoosts[selectedBusiness.uuid] = true;
            setBusinessBoosts(updatedBoosts);
            
            setIsBoostModalOpen(false);
            setIsCheckoutLoading(false);
            return;
          }
        } catch (error) {
          console.error('Error checking free LocalBoost eligibility:', error);
        }
      }
      
      console.log(`Initiating checkout for business: ${selectedBusiness.uuid}`);
      const response = await createCheckoutSession({
        businessId: selectedBusiness.uuid,
        purchaseType: details.purchase_type // Use the selected purchase type
      });
      if (response.url) {
        console.log(`Opening checkout URL in new tab: ${response.url}`);
        window.open(response.url, '_blank', 'noopener,noreferrer');
      } else {
        throw new Error("Checkout URL not received.");
      }
    } catch (err: any) {
      console.error('Checkout failed:', err);
      setCheckoutError('Failed to initiate checkout. Please try again.');
      // Reset loading state immediately on error
      setIsCheckoutLoading(false);
    } finally {
      // This ensures loading state is reset even if there's no error
      setIsCheckoutLoading(false);
      setIsBoostModalOpen(false); // Close the modal after checkout (success or failure)
    }
  };



  return (
    <>
      {/* Subscription Banner for FREE plan users */}
      {showSubscriptionBanner && <SubscriptionBanner message="Want to rank higher on Google? Unlock unlimited citations!" tab="growth"/>}
      
      
      
      {/* High Demand Banner */}
      {/* <div className="w-full bg-yellow-400 text-black px-4 py-2 flex items-center justify-center text-center font-semibold text-sm mb-4 rounded shadow-md">
        Due to unexpected high demand, scans and citations may take up to 2-3 hours.
      </div> */}
      
      <div className="container max-w-7xl mx-auto py-4 sm:py-8 px-4">
      
      {/* Subscription Limit Banner for Unlimited Plan users */}
      {/* <SubscriptionLimitBanner isUnlimitedPlan={isUnlimitedPlan} /> */}
      
      {/* Citation Retention Alert */}
      {/* {isUnlimitedPlan && (
        <Alert className="mb-6 px-6 mx-auto max-w-[60%] bg-yellow-50 border-yellow-100">
          <AlertCircle className="size-5 text-yellow-600 mr-2" />
          <AlertTitle className="text-yellow-700">
            Citation Retention Policy
          </AlertTitle>
          <AlertDescription className="text-yellow-600 mt-1">
            Your citations will be LIVE while your subscription is active. If you cancel your subscription, citations will be removed to keep our network healthy.
          </AlertDescription>
        </Alert>
      )} */}
      
      {/* Deployment Countdown Banner moved to business detail page */}
      
      {/* Onboarding Checklist */}
      {/* <div className="mb-8">
        <Card className="border border-gray-100 shadow-sm bg-gradient-to-r from-[#FFF9F8] to-white overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl">Get started with Citations</CardTitle>
            <CardDescription>Complete these steps to set up your business citations</CardDescription>
            
            <div className="mt-2">
              <div className="flex items-center justify-between text-sm">
                <span>0 of 3 completed</span>
                <span className="font-medium">0%</span>
              </div>
              <div className="h-2 bg-[#E0E0E0] rounded-full overflow-hidden mt-1">
                <div 
                  className="h-full bg-[#3B82F6] transition-all duration-500" 
                  style={{ width: `0%` }}
                ></div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-start">
                <button className="mt-0.5 mr-3 shrink-0 focus:outline-none transition-transform duration-150 active:scale-[0.98]">
                  <Circle className="h-5 w-5 text-gray-300" />
                </button>
                
                <div className="flex-1">
                  <div className="group">
                    <p className="font-medium text-[#0A0A0A]">
                      Add business
                    </p>
                    <p className="text-sm text-[#757575]">
                      Use the business name field below
                    </p>
                  </div>
                </div>
                
                <div
                  className="ml-2 shrink-0 text-[#3B82F6]"
                >
                  <ChevronRight className="h-5 w-5" />
                </div>
              </li>
              
              <li className="flex items-start">
                <button className="mt-0.5 mr-3 shrink-0 focus:outline-none transition-transform duration-150 active:scale-[0.98]">
                  <Circle className="h-5 w-5 text-gray-300" />
                </button>
                
                <div className="flex-1">
                  <div className="group">
                    <p className="font-medium text-[#0A0A0A]">
                      Create your first citation
                    </p>
                    <p className="text-sm text-[#757575]">
                      After adding a business, submit it to directories
                    </p>
                  </div>
                </div>
                
                <div
                  className="ml-2 shrink-0 text-[#3B82F6]"
                >
                  <ChevronRight className="h-5 w-5" />
                </div>
              </li>
              
              <li className="flex items-start">
                <button className="mt-0.5 mr-3 shrink-0 focus:outline-none transition-transform duration-150 active:scale-[0.98]">
                  <Circle className="h-5 w-5 text-gray-300" />
                </button>
                
                <div className="flex-1">
                  <Link href="/upgrade" className="group">
                    <p className="font-medium text-[#0A0A0A] group-hover:text-[#3B82F6]">
                      Upgrade to Pro
                    </p>
                    <p className="text-sm text-[#757575]">
                      Get access to premium directories and features
                    </p>
                  </Link>
                </div>
                
                <Link 
                  href="/upgrade"
                  className="ml-2 shrink-0 text-[#3B82F6] hover:text-[#2563EB] transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </Link>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div> */}
      
      {/* Add Business Form */}
      <Card className="mb-4 sm:mb-8 bg-gradient-to-br from-blue-50 to-white border-blue-100">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Building className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-xl sm:text-2xl">Rank higher on Google Maps, secure more paid clients</CardTitle>
                <CardDescription className="mt-2 text-gray-600">
                  By creating 350+ verified citations with one-click! Works worldwide (even better internationally). Our citations get indexed by Google (89% indexation rate). Takes only 2-3 minutes.
                </CardDescription>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">One-Click Setup</p>
                  <p className="text-xs text-gray-600">Create 350+ citations worldwide with one click. Our citations get indexed by Google (89% rate).</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Boost Google Rankings</p>
                  <p className="text-xs text-gray-600">Works in all countries (even better internationally)</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Works Everywhere</p>
                  <p className="text-xs text-gray-600">USA, UK, Canada, Australia, NZ - all countries</p>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Button 
              onClick={createBusiness} 
              disabled={addStatus === "loading"} 
              size="lg"
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
            >
              {addStatus === "loading" ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating business profile...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Add New Business
                </span>
              )}
            </Button>
          </div>
          
          {addStatus === "error" && (
            <Alert className="mt-4 border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                {errorMsg}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Businesses Table */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <CardTitle>Your Businesses</CardTitle>
              <CardDescription>
                View and manage your business listings
              </CardDescription>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  placeholder="Search businesses..."
                  className="pl-9 w-full sm:w-auto"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              {/* Filter button commented out
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
              */}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-500">Loading businesses...</span>
            </div>
          )}
          
          {error && (
            <div className="py-8 text-center">
              <p className="text-red-600">Failed to load businesses. Please try again later.</p>
            </div>
          )}
          
          {!isLoading && !error && filteredBusinesses.length === 0 && (
            <div className="py-8 text-center">
              <div className="space-y-2">
                <p className="text-gray-500">No businesses found. Add your first business above.</p>
                <p className="text-sm text-gray-500">
                  <Link href="https://localrank.pages.dev/bon-bon-hair-salon-nyzmg/" target="_blank" className="text-gray-600 hover:text-gray-600 underline">
                    <strong>This is what a citation looks like</strong>
                  </Link> - (create 350+ citations worldwide with one click- 
                  rank higher on Google within days)
                </p>
              </div>
            </div>
          )}
          
          {!isLoading && !error && filteredBusinesses.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-0">Boost</TableHead>
                  <TableHead className="hidden sm:table-cell">Last Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedBusinesses.map((business) => (
                  <TableRow key={business.uuid}>
                    <TableCell>
                      <div>
                        <div 
                          className="font-medium hover:text-blue-600 cursor-pointer"
                          onClick={() => router.push(`/citations/business/${business.uuid}`)}
                        >
                          {business.business_details?.name || "Unnamed Business"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {business.business_details?.domain || ""}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={business.status || "pending"} />
                    </TableCell>
                    <TableCell className="w-0">
                      <div className="flex items-center gap-2">
                        {!businessBoosts[business.uuid] && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleBoostClick(business)}
                            className="hover:bg-blue-50 hover:text-blue-600"
                            title="Boost Citations"
                          >
                            <Zap className="size-4" />
                          </Button>
                        )}
                        {/* Dropdown menu commented out as requested
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.push(`/citations/business/${business.uuid}`)}>
                              View Details
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        */}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {business.updated_at ? new Date(business.updated_at).toLocaleDateString() : "N/A"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {filteredBusinesses.length > 0 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-500">
                Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredBusinesses.length)} of {filteredBusinesses.length} businesses
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      {/* <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Business</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedBusiness?.name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog> */}

      {/* Indexer Dialog removed - now using BoostModal component */}
    <LocalBoostHistory />
      </div>
      
      {/* Boost Modal */}
      <BoostModal 
        isOpen={isBoostModalOpen} 
        onClose={() => setIsBoostModalOpen(false)} 
        onConfirm={(details) => handleCheckout(details)}
      />

    </>
  );
};

export default CitationsPage;  
