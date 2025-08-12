"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
  Building,
  Search,
  Filter,
  ChevronDown,
  User,
  Briefcase,
  Link as LinkIcon,
  Users,
  FileText,
  ChevronRight,
  Mail,
  Phone,
  MapPin,
  Download,
  Loader2,
  Check,
  X,
  Eye,
  Plus,
  AlertCircle
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import Link from 'next/link';
import LeadsTable from './components/table';
import { toast } from 'sonner';
import { LeadsService } from '@/lib/api/generated';
import type { 
  HumanToFiltersResponse,
  LeadSearchCreateRequest,
  LeadSearchCreate,
  DemoLeadsResponse,
  DemoLead,
  LeadCredit
} from '@/lib/api/generated';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

type IndustryFilter = string;

interface StoredSearchData {
  humanQuery: string;
  response: HumanToFiltersResponse;
  testMode?: boolean;
  quantity?: number;
}

// Type that the table expects (keeping this interface since the table component uses it)
interface Lead {
  name: string;
  company: string;
  title: string;
  location: string;
  phone: string;
  url: string;
  email: string;
  desc: string;
}

const getStoredSearchData = (): StoredSearchData | null => {
  try {
    const storedData = sessionStorage.getItem('leadSearchData');
    if (!storedData) return null;
    const parsed = JSON.parse(storedData);
    // Ensure the response is typed as HumanToFiltersResponse and include testMode and quantity
    return {
      humanQuery: parsed.humanQuery,
      response: parsed.response as HumanToFiltersResponse,
      testMode: parsed.testMode || false,
      quantity: parsed.quantity || 100,
    };
  } catch {
    return null;
  }
};

const PreviewLeadsPage = () => {
  const router = useRouter();
  const [storedSearchData, setStoredSearchData] = useState<StoredSearchData | null>(null);
  const [showFilters, setShowFilters] = useState(true);
  // Beta modal removed - LocalLeads now available to all users
  const [demoLeads, setDemoLeads] = useState<Lead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [totalDemoResults, setTotalDemoResults] = useState(0);

  // New state for search creation
  const [isCreatingSearch, setIsCreatingSearch] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Credit state
  const [creditBalance, setCreditBalance] = useState<LeadCredit | null>(null);
  const [loadingCredits, setLoadingCredits] = useState(true);
  const [showCreditAlert, setShowCreditAlert] = useState(false);

  // Test mode state derived from stored data
  const [testMode, setTestMode] = useState(storedSearchData?.testMode || false);
  
  // Quantity state - can be adjusted on preview page
  const [quantity, setQuantity] = useState(storedSearchData?.quantity || 100);

  // Preview pagination state
  const [previewCurrentPage, setPreviewCurrentPage] = useState(1);
  const previewItemsPerPage = 10;
  
  // Calculate pagination based on actual available demo data, not backend total_count
  // since demo leads are limited for preview purposes
  const actualAvailableLeads = demoLeads.length;
  const previewTotalPages = Math.ceil(actualAvailableLeads / previewItemsPerPage);
  
  // Display total from backend but clarify it's estimated for full search
  const estimatedTotalResults = totalDemoResults;

  // Example filter state (replace with real data as needed)
  // Initialize phoneOnly and emailOnly from backend response if available
  const [phoneOnly, setPhoneOnly] = useState<boolean | undefined>(undefined);
  const [emailOnly, setEmailOnly] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const searchData = getStoredSearchData();
    if (searchData) {
      setStoredSearchData(searchData);
      setTestMode(searchData.testMode || false);
      setQuantity(searchData.quantity || 100);
      // Clear session storage immediately after loading into state
      // This allows current preview to work but prevents redirect loops on refresh
      sessionStorage.removeItem('leadSearchData');
      console.log('Loaded search data into state and cleared session storage');
    }
  }, []);

  // Set phoneOnly and emailOnly from backend response on load
  // Load credit balance
  useEffect(() => {
    const loadCreditBalance = async () => {
      setLoadingCredits(true);
      
      try {
        const balance = await LeadsService.getUserLeadCreditBalance();
        setCreditBalance(balance);
      } catch (error: any) {
        console.error('Error loading credit balance:', error);
      } finally {
        setLoadingCredits(false);
      }
    };

    loadCreditBalance();
  }, []);

  useEffect(() => {
    if (storedSearchData?.response) {
      if (typeof storedSearchData.response.phone_available === 'boolean') {
        setPhoneOnly(storedSearchData.response.phone_available);
      }
      if (typeof storedSearchData.response.email_available === 'boolean') {
        setEmailOnly(storedSearchData.response.email_available);
      }
    }
  }, [storedSearchData]);

  // Check if user has enough credits and show alert if needed
  useEffect(() => {
    const availableCredits = creditBalance?.balance || 0;
    const estimatedCredits = testMode ? 0 : (quantity * 5);
    
    if (!loadingCredits && estimatedCredits > availableCredits && !testMode) {
      setShowCreditAlert(true);
    } else {
      setShowCreditAlert(false);
    }
  }, [creditBalance, loadingCredits, quantity, testMode]);

  // Function to map API response to table format
  const mapDemoLeadToTableLead = (apiLead: DemoLead): Lead => ({
    name: apiLead.full_name || 'Unknown',
    company: apiLead.company || apiLead.business_name || 'Unknown Company',
    title: apiLead.job_title || 'Unknown Title',
    location: apiLead.location || apiLead.address || 'Unknown Location', 
    phone: apiLead.phone || 'XXX-XXX-XXXX',
    url: apiLead.url || apiLead.website || 'https://example.com',
    email: apiLead.email || 'example@company.com',
    desc: apiLead.description || 'No description available.'
  });

  // Fetch demo leads from API
  const fetchDemoLeads = async () => {
    if (!storedSearchData?.response?.location?.length) return;
    
    setIsLoadingLeads(true);
    try {
      // Use the first location from the filters
      const location = storedSearchData.response.location[0];
      console.log("Location", location);
      console.log("Requested Count", storedSearchData.response.requested_count);
      
      // For demo leads, we fetch a reasonable preview amount (max 50 for performance)
      const demoCount = Math.min(quantity, 50);
      const response: DemoLeadsResponse = await LeadsService.getDemoLeads(location, demoCount);
      
      console.log("Fetched Demo Leads for Preview", response);

      if (response.leads) {
        const mappedLeads = response.leads.map(mapDemoLeadToTableLead);
        setDemoLeads(mappedLeads);
        // Store the backend total_count for display, but use actual leads length for pagination
        setTotalDemoResults(response.total_count || mappedLeads.length);
      } else {
        setDemoLeads([]);
        setTotalDemoResults(0);
      }
    } catch (error) {
      console.error('Error fetching demo leads:', error);
      // Fallback to empty state or show error message
      setDemoLeads([]);
      setTotalDemoResults(0);
      toast.error('Failed to load demo leads');
    } finally {
      setIsLoadingLeads(false);
    }
  };

  // Fetch demo leads when stored search data is available
  useEffect(() => {
    if (storedSearchData?.response?.location?.length) {
      fetchDemoLeads();
    }
  }, [storedSearchData]);

  // Reset page to 1 when demo leads change
  useEffect(() => {
    setPreviewCurrentPage(1);
  }, [demoLeads.length]);

  if (!storedSearchData) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold mb-4">No preview data available</h2>
        <p className="text-gray-600 mb-6">
          The search preview data is no longer available. This happens after refreshing the page or if the session has expired.
        </p>
        <div className="flex gap-4 justify-center">
          <Button onClick={() => router.push('/leads/search')} className="bg-blue-600 hover:bg-blue-700">
            Create New Search
          </Button>
          <Button onClick={() => router.push('/leads/search')} variant="outline">
            View Previous Results
          </Button>
        </div>
      </div>
    );
  }

  const searchResponse = storedSearchData.response;
  const humanQuery = storedSearchData.humanQuery || '';
  const industryFilters = searchResponse?.industries || [];
  const locationFilters = searchResponse?.location || [];
  // Set credits to 0 if test mode is enabled, otherwise calculate from quantity
  const estimatedCredits = testMode ? 0 : (quantity * 5);

  // Get paginated demo data - only paginate the actual available data
  const getPreviewData = (page: number): Lead[] => {
    const start = (page - 1) * previewItemsPerPage;
    const end = start + previewItemsPerPage;
    return demoLeads.slice(start, end);
  };

  // Pagination handlers with proper bounds checking
  const previewPaginate = (pageNumber: number) => {
    if (!isLoadingLeads && pageNumber >= 1 && pageNumber <= previewTotalPages) {
      setPreviewCurrentPage(pageNumber);
    }
  };
  
  const goToPreviousPreviewPage = () => {
    if (!isLoadingLeads && previewCurrentPage > 1) {
      setPreviewCurrentPage(previewCurrentPage - 1);
    }
  };
  
  const goToNextPreviewPage = () => {
    if (!isLoadingLeads && previewCurrentPage < previewTotalPages) {
      setPreviewCurrentPage(previewCurrentPage + 1);
    }
  };

  // Render processed filters (replace with real icons/logic as needed)
  const renderProcessedFilters = () => {
    const filters = [];
    if (industryFilters.length)
      filters.push({ icon: <Building className="h-3 w-3" />, type: 'Industry', value: industryFilters.join(', ') });
    if (locationFilters.length)
      filters.push({ icon: <MapPin className="h-3 w-3" />, type: 'Location', value: locationFilters.join(', ') });
    return filters;
  };

  const processedFilters = renderProcessedFilters();

  // Function to enable test mode from preview page
  const enableTestMode = () => {
    setTestMode(true);
    
    // Update session storage to include test mode
    if (storedSearchData) {
      const updatedData = { ...storedSearchData, testMode: true, quantity: quantity };
      sessionStorage.setItem('leadSearchData', JSON.stringify(updatedData));
    }
  };

  // Check if user has insufficient credits and not in test mode
  const hasInsufficientCredits = showCreditAlert && !testMode;

  // Function to create the actual lead search
  const handleUnlockResults = async () => {
    if (!storedSearchData?.response) {
      toast.error('No search data found');
      return;
    }

    const response = storedSearchData.response;
    
    // Validate required fields
    if (!response.location || response.location.length === 0) {
      toast.error('Location is required to create a search');
      return;
    }

    if (!quantity || quantity <= 0) {
      toast.error('Invalid requested count');
      return;
    }

    setIsCreatingSearch(true);
    setSearchError(null);

    try {

      var leadSearchRequest: LeadSearchCreateRequest = {
        human_query: storedSearchData.humanQuery || 'Lead search',
        location: response.location[0], // Use the first location
        requested_count: quantity,
        industries_filter: response.industries || [],
        require_phone: response.phone_available || false,
        require_email: response.email_available || false,
        is_test_mode: testMode,
      }

      console.log("Lead Search Request input data", leadSearchRequest);
      // Call the API to create the search
      const searchResponse: LeadSearchCreate = await LeadsService.createLeadSearch(leadSearchRequest);
      
      console.log('Lead search response:', searchResponse);

      // Session storage was already cleared when component mounted
      // No need to clear it again here

      // Show success message
      toast.success('Lead search created successfully! Redirecting to history...');

      // Redirect to the leads history page
      setTimeout(() => {
        router.push('/leads/history');
      }, 1000);

    } catch (error: any) {
      console.error('Error creating lead search:', error);
      
      let errorMessage = 'Failed to create lead search';
      
      // Handle specific error types
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.body?.detail) {
        errorMessage = error.body.detail;
      } else if (error?.body?.message) {
        errorMessage = error.body.message;
      }

      setSearchError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsCreatingSearch(false);
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-6">
      {/* Header */}
      <div className="space-y-4 mb-6">
        {/* Back Button Row */}
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/leads/search')}
            className="flex items-center gap-2"
          >
            ← Back to Search
          </Button>
        </div>

        {/* Title and Actions Row */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Local Leads</h1>
            <p className="text-gray-600 mt-1 text-sm sm:text-base">Review your search and unlock results</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Link href="/leads/history">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">View Search History</span>
                <span className="sm:hidden">History</span>
              </Button>
            </Link>

            <Link href="/leads/packs">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Lead Packs</span>
                <span className="sm:hidden">Packs</span>
              </Button>
            </Link>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center px-2 sm:px-2.5 py-1.5 bg-white border rounded-md shadow-sm gap-1 sm:gap-2 cursor-pointer">
                  <span className="flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 bg-yellow-400 text-yellow-800 rounded-full text-xs font-bold">
                    $
                  </span>
                  <span className="font-medium text-xs sm:text-sm">
                    {loadingCredits ? 'Loading...' : `${creditBalance?.balance || 0} credits`}
                  </span>
                  <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-400" />
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Link href="/upgrade?tab=leads" className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    <span>Buy More Credits</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/leads/earn" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Earn More Credits</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Credit Alert Banner - Always show when there's insufficient credits */}
      {showCreditAlert && (
        <div className="mb-6">
          <Alert variant="default" className="bg-amber-50 border-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <AlertTitle className="text-amber-800 text-sm sm:text-base">Not enough credits</AlertTitle>
              <AlertDescription className="text-amber-700">
                <p className="mb-2 text-sm break-words">
                  You need {(quantity * 5).toLocaleString()} credits for this search, but you only have {(creditBalance?.balance || 0).toLocaleString()} credits available.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="border-amber-300 text-amber-700 hover:bg-amber-100 text-xs sm:text-sm"
                    onClick={enableTestMode}
                  >
                    Try with Test Mode
                  </Button>
                  <Button 
                    size="sm" 
                    variant="default"
                    className="text-xs sm:text-sm"
                    onClick={() => window.location.href = "/upgrade?tab=leads"}
                  >
                    Upgrade Plan
                  </Button>
                </div>
              </AlertDescription>
            </div>
          </Alert>
        </div>
      )}

      {/* Main content with sidebar layout - Always show */}
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
        {/* Filters Section - Always visible on mobile, sidebar on desktop */}
        <div className="w-full lg:w-1/4 lg:min-w-[300px]">
          <Card className="bg-gray-50/70 lg:sticky lg:top-4 overflow-hidden shadow-md">
            <CardContent className="p-3 sm:p-4 space-y-4 sm:space-y-5">
              {/* Search Summary Section */}
              <div className="space-y-3 pb-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-900">Search Query</h4>
                </div>
                <div className="bg-blue-50/50 rounded-lg p-3 border border-blue-200">
                  <p className="text-sm text-gray-800 mb-2">"{humanQuery}"</p>
                </div>
              </div>

              {/* Quantity and Cost */}
              <div className="space-y-3">
                <label className="font-medium text-sm text-gray-800">Lead Quantity</label>
                <Input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 0)}
                  min={100}
                  max={10000}
                  step={100}
                  disabled={isCreatingSearch}
                  className="w-full text-center h-10 bg-gradient-to-b from-blue-50 to-blue-100 border border-blue-200 focus-visible:ring-blue-500 text-blue-900 font-medium"
                  placeholder="Enter quantity"
                />
                <p className="text-xs text-gray-500 text-center">
                  Cost: {estimatedCredits.toLocaleString()} credits
                </p>
              </div>

              {/* Test Mode Toggle */}
              <div className="space-y-3 pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="testModeToggle"
                      checked={testMode}
                      onCheckedChange={(checked) => setTestMode(checked)}
                      className={testMode ? "data-[state=checked]:bg-orange-400" : ""}
                    />
                    <Label 
                      htmlFor="testModeToggle" 
                      className={`text-sm font-medium ${testMode ? "text-orange-500" : ""}`}
                    >
                      ✨ Test Mode
                    </Label>
                  </div>
                  {testMode && (
                    <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs">
                      Active
                    </Badge>
                  )}
                </div>
                {testMode && (
                  <div className="text-xs text-orange-600 bg-orange-50 rounded px-2 py-1">
                    Test mode enabled - Sample data shown, no credits will be used
                  </div>
                )}
              </div>

              {/* Location Filter */}
              <div className="space-y-3">
                <div className="flex items-center justify-between cursor-pointer">
                  <h4 className="text-sm font-medium flex items-center">
                    <MapPin className="h-4 w-4 text-gray-500 mr-2" />
                    Locations {locationFilters.length > 0 && `(${locationFilters.length})`}
                  </h4>
                </div>
                <div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {locationFilters.length > 0 ? (
                      locationFilters.map((filter: string, index: number) => (
                        <Badge key={index} className="bg-blue-50 text-blue-600 hover:bg-blue-100 py-1 pl-2 pr-1 whitespace-nowrap">
                          {filter}
                        </Badge>
                      ))
                    ) : (
                      <div className="text-xs text-gray-500 bg-gray-100 rounded px-2 py-1">
                        {searchResponse ? 'No locations extracted' : 'Loading...'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {/* Industries Filter */}
              <div className="space-y-3 pt-2 border-t border-gray-200">
                <div className="flex items-center justify-between cursor-pointer">
                  <h4 className="text-sm font-medium flex items-center">
                    <Building className="h-4 w-4 text-gray-500 mr-2" />
                    Industries {industryFilters.length > 0 && `(${industryFilters.length})`}
                  </h4>
                </div>
                <div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {industryFilters.length > 0 ? (
                      industryFilters.map((filter: string, index: number) => (
                        <Badge key={index} className="bg-blue-50 text-blue-600 hover:bg-blue-100 py-1 pl-2 pr-1 whitespace-nowrap">
                          {filter}
                        </Badge>
                      ))
                    ) : (
                      <div className="text-xs text-gray-500 bg-gray-100 rounded px-2 py-1">
                        {searchResponse ? 'No industries extracted' : 'Loading...'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {/* Phone Number Filter */}
              <div className="space-y-4">
                {/* Phone Availability */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-medium flex items-center">
                      <Phone className="h-4 w-4 text-gray-500 mr-2" />
                      Phone Availability
                    </h4>
                    <p className="text-xs text-gray-400 mt-0.5">Show only leads with a phone number</p>
                  </div>
                  <Switch
                    checked={phoneOnly}
                    className="data-[state=checked]:bg-blue-600"
                  />
                </div>
                
                {/* Email Availability */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-medium flex items-center">
                      <Mail className="h-4 w-4 text-gray-500 mr-2" />
                      Email Availability
                    </h4>
                    <p className="text-xs text-gray-400 mt-0.5">Show only leads with an email</p>
                  </div>
                  <Switch
                    checked={emailOnly}
                    className="data-[state=checked]:bg-blue-600"
                  />
                </div>
              </div>
              {/* Unlock Results Button */}
              <div className="pt-4 flex flex-col items-center">
                <Button
                  className={`w-full flex flex-col items-center justify-center px-6 py-3 rounded-full shadow-md font-semibold text-md focus:outline-none transition-all duration-150 ${
                    testMode 
                      ? 'bg-gradient-to-b from-orange-400 to-orange-500 text-white' 
                      : 'bg-gradient-to-b from-blue-500 to-blue-600 text-white'
                  } ${hasInsufficientCredits && !testMode ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isLoadingLeads || isCreatingSearch || (hasInsufficientCredits && !testMode)}
                  onClick={handleUnlockResults}
                >
                  <div className="flex items-center gap-2">
                    {(isLoadingLeads || isCreatingSearch) && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isCreatingSearch ? 'Creating Search...' : (testMode ? 'Create Test Search' : 'Unlock Leads')}
                  </div>
                  {estimatedCredits !== null && (
                    <div className={`ml-2 px-2 py-0.5 rounded-full font-bold text-xs shadow-inner ${
                      testMode 
                        ? 'bg-orange-100 text-orange-800' 
                        : 'bg-yellow-300 text-yellow-900'
                    }`}>
                      {testMode ? 'Free' : `${estimatedCredits} Credits`}
                    </div>
                  )}
                </Button>
                <p className="text-xs text-gray-400 mt-2 text-center">
                  {hasInsufficientCredits && !testMode 
                    ? 'Insufficient credits - Enable test mode or upgrade to proceed'
                    : testMode 
                      ? 'Test mode - No credits used, sample data provided'
                      : 'Credits are only deducted if we find contact info.'
                  }
                </p>
                {searchError && (
                  <p className="text-xs text-red-500 mt-2 text-center">
                    {searchError}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Results Table - Hidden on mobile, visible on desktop */}
        <div className="hidden lg:block lg:w-3/4 xl:w-2/3">
          {isLoadingLeads ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Loading demo leads...</span>
            </div>
          ) : (
            <LeadsTable
              leads={getPreviewData(previewCurrentPage)}
              currentPage={previewCurrentPage}
              totalResults={actualAvailableLeads}
              itemsPerPage={previewItemsPerPage}
              totalPages={previewTotalPages}
              estimatedCredits={estimatedCredits}
              estimatedTotalResults={estimatedTotalResults}
              isLoading={isLoadingLeads}
              isCreatingSearch={isCreatingSearch}
              hasInsufficientCredits={hasInsufficientCredits}
              testMode={testMode}
              onPageChange={previewPaginate}
              onPreviousPage={goToPreviousPreviewPage}
              onNextPage={goToNextPreviewPage}
            />
          )}
        </div>
      </div>
      
      {/* Beta Access Modal removed - LocalLeads now available to all users */}
    </div>
  );
};

export default PreviewLeadsPage;
