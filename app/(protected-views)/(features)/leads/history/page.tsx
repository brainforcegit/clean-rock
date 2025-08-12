"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  Download, 
  Search, 
  Calendar, 
  Loader2, 
  Eye, 
  RefreshCw,
  ArrowLeft,
  MapPin,
  Users,
  CheckCircle,
  AlertCircle,
  Clock,
  XCircle,
  ExternalLink,
  ChevronRight,
  Filter,
  ChevronDown,
  Building,
  Phone,
  Mail,
  Sparkles,
  Copy,
  Receipt
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from '@/contexts/auth-context';
import { LeadsService } from "@/lib/api/generated";
import { exportLeadSearchResults } from '@/lib/utils/export-helpers';
import type { 
  LeadSearch, 
  PaginatedLeadResultList, 
  LeadResult,
  LeadSearchStatus
} from "@/lib/api/generated";
import { useLeadsPolling, type SearchWithStatus } from '../hooks';
import { ExportSettingsDialog } from '../components/ExportSettingsDialog';

export default function LeadsHistoryPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  
  // Use polling hook for real-time search updates
  const { 
    searches, 
    loading, 
    error: pollingError,
    refreshSearches,
    creditBalance
  } = useLeadsPolling({
    pollingInterval: 5000, // Poll every 5 seconds
    enablePolling: true,
    fetchStatus: true // We need status info for the history view
  });
  
  const [filteredSearches, setFilteredSearches] = useState<SearchWithStatus[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedSearch, setExpandedSearch] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<{ [key: string]: PaginatedLeadResultList }>({});
  const [loadingResults, setLoadingResults] = useState<{ [key: string]: boolean }>({});
  const [exporting, setExporting] = useState<{ [key: string]: boolean }>({});
  const [visibleFilters, setVisibleFilters] = useState<{ [key: string]: boolean }>({});
  
  // Export dialog state
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [pendingExportSearch, setPendingExportSearch] = useState<{ id: string; query: string } | null>(null);
  
  // Filter and search state
  const [showFilters, setShowFilters] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [testModeFilter, setTestModeFilter] = useState<string>('all');

  // No need for manual loading - polling hook handles it

  // Filter searches based on search term and filters
  useEffect(() => {
    let filtered = searches;

    // Search term filter
    if (searchTerm) {
      filtered = filtered.filter(search => 
        search.human_query.toLowerCase().includes(searchTerm.toLowerCase()) ||
        search.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(search => 
        (search.statusInfo?.status || search.status) === statusFilter
      );
    }

    // Location filter
    if (locationFilter !== 'all') {
      filtered = filtered.filter(search => 
        search.location.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }

    // Test mode filter
    if (testModeFilter !== 'all') {
      filtered = filtered.filter(search => {
        if (testModeFilter === 'test') {
          return search.is_test_mode === true;
        } else if (testModeFilter === 'real') {
          return !search.is_test_mode;
        }
        return true;
      });
    }

    setFilteredSearches(filtered);
  }, [searches, searchTerm, statusFilter, locationFilter, testModeFilter]);

  const handleRefreshSearches = async () => {
    setRefreshing(true);
    await refreshSearches();
    setRefreshing(false);
    toast.success('Search history refreshed');
  };

  const loadSearchResults = async (searchId: string) => {
    if (loadingResults[searchId] || searchResults[searchId]) {
      return;
    }

    try {
      setLoadingResults(prev => ({ ...prev, [searchId]: true }));
      const results = await LeadsService.getSearchResults(searchId, 1, 50); // Load first 50 results
      setSearchResults(prev => ({ ...prev, [searchId]: results }));
    } catch (error: any) {
      console.error('Error loading search results:', error);
      toast.error('Failed to load search results');
    } finally {
      setLoadingResults(prev => ({ ...prev, [searchId]: false }));
    }
  };

  const toggleSearchExpansion = (searchId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent any card click behavior
    
    if (expandedSearch === searchId) {
      setExpandedSearch(null);
    } else {
      setExpandedSearch(searchId);
      loadSearchResults(searchId);
    }
  };

  const toggleFiltersVisibility = (searchId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent any card click behavior
    setVisibleFilters(prev => ({
      ...prev,
      [searchId]: !prev[searchId]
    }));
  };

  const openExportDialog = (searchId: string, searchQuery: string, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation(); // Prevent any card click behavior
    }
    setPendingExportSearch({ id: searchId, query: searchQuery });
    setExportDialogOpen(true);
  };

  const handleExportWithSettings = async (options: { filterGenericEmails: boolean; excludeEmails: string[] }) => {
    if (!pendingExportSearch) return;

    const toastAdapter = (params: { title: string; description: string; variant?: "default" | "destructive" }) => {
      if (params.variant === "destructive") {
        toast.error(params.description);
      } else {
        toast.success(params.description);
      }
    };

    await exportLeadSearchResults(
      pendingExportSearch.id,
      pendingExportSearch.query,
      LeadsService.getSearchResults,
      toastAdapter,
      (exporting: boolean) => setExporting(prev => ({ ...prev, [pendingExportSearch.id]: exporting })),
      options
    );

    setExportDialogOpen(false);
    setPendingExportSearch(null);
  };

  const cloneSearch = (search: SearchWithStatus, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation(); // Prevent any card click behavior
    }
    
    // Extract search parameters
    const params = new URLSearchParams();
    
    // Basic parameters
    if (search.location) params.set('location', search.location);
    if (search.requested_count) params.set('quantity', search.requested_count.toString());
    if (search.is_test_mode) params.set('testMode', 'true');
    
    // Extract from processed_filters if available
    if (search.processed_filters && typeof search.processed_filters === 'object') {
      const filters = search.processed_filters as Record<string, any>;
      
      // Handle phone requirement
      if ('require_phone' in filters && typeof filters.require_phone === 'boolean') {
        params.set('phoneRequired', String(filters.require_phone));
      }
      
      // Handle email requirement
      if ('require_email' in filters && typeof filters.require_email === 'boolean') {
        params.set('emailRequired', String(filters.require_email));
      }
      
      // Handle industries filter
      if ('industries_filter' in filters && Array.isArray(filters.industries_filter) && filters.industries_filter.length > 0) {
        params.set('industries', filters.industries_filter.join(','));
      }
    }
    
    // Navigate to search page with parameters
    const searchUrl = `/leads/search?${params.toString()}`;
    router.push(searchUrl);
    
    toast.success('Search parameters copied! Redirecting to create a similar search.');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'processing':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'processing':
        return 'Scraping (est. < 15 min)';
      case 'failed':
        return 'Failed';
      case 'pending':
        return 'In queue to be requested (< 15 min)';
      default:
        return 'Unknown';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const renderProcessedFilters = (processedFilters: any) => {
    if (!processedFilters || typeof processedFilters !== 'object') return [];
    
    const filters: Array<{ key: string; value: string; icon: React.ReactNode }> = [];
    
    Object.entries(processedFilters).forEach(([key, value]) => {
      // Skip unwanted keys
      if (key === 'location' || key === 'keyword' || key === 'locations') {
        return;
      }
      
      // Skip the generic 'industries' key in favor of 'industries_filter'
      if (key === 'industries' && processedFilters.industries_filter) {
        return; // Skip this key if industries_filter exists
      }
      
      // Check if value is valid
      const hasValidValue = Array.isArray(value) 
        ? value.length > 0 
        : value !== null && value !== undefined && value !== '' && value !== false;
      
      if (!hasValidValue) {
        return;
      }
      
      let icon = <Filter className="h-3 w-3" />;
      let displayKey = key;
      let displayValue = '';
      
      if (key === 'industries_filter') {
        icon = <Building className="h-3 w-3" />;
        displayKey = 'Industries';
        // Format industry names to be human-friendly
        if (Array.isArray(value)) {
          displayValue = value.map(industry => 
            industry.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
          ).join(', ');
        } else {
          displayValue = String(value).replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
        }
      } else if (key.includes('industry') || key.includes('categories')) {
        icon = <Building className="h-3 w-3" />;
        displayKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        displayValue = Array.isArray(value) ? value.join(', ') : String(value);
      } else if (key.includes('phone')) {
        icon = <Phone className="h-3 w-3" />;
        displayKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        displayValue = value === true ? 'Required' : String(value);
      } else if (key.includes('email')) {
        icon = <Mail className="h-3 w-3" />;
        displayKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        displayValue = value === true ? 'Required' : String(value);
      } else {
        displayKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        displayValue = Array.isArray(value) ? value.join(', ') : String(value);
      }
      
      filters.push({
        key: displayKey,
        value: displayValue,
        icon
      });
    });

    return filters.slice(0, 4); // Show up to 4 filters to accommodate industries_filter
  };

  // Get unique locations for filter dropdown
  const uniqueLocations = [...new Set(searches.map(search => search.location))];

  if (loading) {
    return (
      <div className="p-3 sm:p-4 md:p-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600">Loading search history...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 md:p-6">
      {/* Header */}
      <div className="space-y-3 mb-5">
        {/* Back Button Row */}
        <div>
          <Link href="/leads/search">
            <Button variant="ghost" size="sm" className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
              <ArrowLeft className="h-4 w-4" />
              Back to Leads
            </Button>
          </Link>
        </div>

        {/* Title and Actions Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Search className="h-6 w-6 text-blue-600" />
              Search History
            </h1>
            <p className="text-gray-600 text-sm">
              View, export, and clone your previous lead searches
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setShowFilters(!showFilters)} className="gap-2 lg:hidden transition-all duration-200 hover:scale-105">
              <Filter className="h-4 w-4" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
              <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </Button>
            <Link href="/leads/search">
              <Button 
                variant="threeD"
                className="transition-all duration-200 hover:scale-105"
                size="sm">
                <Search className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">New Search</span>
              </Button>
            </Link>
            <Link href="/leads/orders" className="hidden sm:inline-block">
              <Button 
                variant="outline"
                size="sm"
                className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <Receipt className="h-4 w-4" />
                Lead Pack Orders
              </Button>
            </Link>
            <Button 
              variant="outline" 
              onClick={handleRefreshSearches}
              disabled={refreshing}
              size="sm"
              className="flex items-center gap-2 transition-all duration-200 hover:scale-105"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main content with sidebar layout */}
      <div className="flex flex-col lg:flex-row gap-5">
        {/* Filters Sidebar */}
        <div className={`w-full lg:w-1/4 lg:min-w-[300px] ${showFilters ? 'block' : 'hidden md:block'} ${!showFilters ? 'lg:block' : ''}`}>
          <Card className="bg-gray-50/70 lg:sticky lg:top-4 overflow-hidden shadow-md animate-slideUp">
            <CardContent className="p-4 space-y-4">
              {/* Search Input */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium flex items-center">
                  <Search className="h-4 w-4 text-gray-500 mr-2" />
                  Search Queries
                </h4>
                <Input
                  placeholder="Search by query or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="text-sm transition-all duration-200 focus:scale-105"
                />
              </div>

              {/* Status Filter */}
              <div className="space-y-2 pt-2 border-t border-gray-200">
                <h4 className="text-sm font-medium flex items-center">
                  <CheckCircle className="h-4 w-4 text-gray-500 mr-2" />
                  Status
                </h4>
                <select 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full text-sm border rounded px-2 py-1 bg-white transition-all duration-200 focus:scale-105"
                >
                  <option value="all">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="processing">Processing</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              {/* Location Filter */}
              <div className="space-y-2 pt-2 border-t border-gray-200">
                <h4 className="text-sm font-medium flex items-center">
                  <MapPin className="h-4 w-4 text-gray-500 mr-2" />
                  Locations
                </h4>
                <select 
                  value={locationFilter} 
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full text-sm border rounded px-2 py-1 bg-white transition-all duration-200 focus:scale-105"
                >
                  <option value="all">All Locations</option>
                  {uniqueLocations.map((location, index) => (
                    <option key={index} value={location}>
                      {location}
                    </option>
                  ))}
                </select>
              </div>

              {/* Test Mode Filter */}
              <div className="space-y-2 pt-2 border-t border-gray-200">
                <h4 className="text-sm font-medium flex items-center">
                  <Sparkles className="h-4 w-4 text-gray-500 mr-2" />
                  Mode
                </h4>
                <select 
                  value={testModeFilter} 
                  onChange={(e) => setTestModeFilter(e.target.value)}
                  className="w-full text-sm border rounded px-2 py-1 bg-white transition-all duration-200 focus:scale-105"
                >
                  <option value="all">All Searches</option>
                  <option value="real">Real Searches</option>
                  <option value="test">Test Mode Only</option>
                </select>
              </div>

              {/* Summary Stats */}
              <div className="space-y-2 pt-2 border-t border-gray-200">
                <h4 className="text-sm font-medium flex items-center">
                  <Users className="h-4 w-4 text-gray-500 mr-2" />
                  Summary
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Searches:</span>
                    <span className="font-medium">{searches.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Showing:</span>
                    <span className="font-medium">{filteredSearches.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Completed:</span>
                    <span className="font-medium text-green-600">
                      {searches.filter(s => (s.statusInfo?.status || s.status) === 'completed').length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Credit Usage Summary */}
              {creditBalance && (
                <div className="space-y-2 pt-2 border-t border-gray-200">
                  <h4 className="text-sm font-medium flex items-center">
                    <Sparkles className="h-4 w-4 text-gray-500 mr-2" />
                    Credit Usage
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Current Balance:</span>
                      <span className="font-medium text-blue-600">{creditBalance.balance.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Spent:</span>
                      <span className="font-medium text-red-600">{creditBalance.total_spent.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Earned:</span>
                      <span className="font-medium text-green-600">{creditBalance.total_earned.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Session Total:</span>
                      <span className="font-medium">
                        {filteredSearches.reduce((sum, search) => sum + search.credits_cost, 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Search Results */}
        <div className="w-full lg:w-3/4 xl:w-4/5">
          
          <div className="space-y-4">
            {filteredSearches.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h2 className="text-xl font-semibold mb-2 text-gray-600">
                    {searches.length === 0 ? 'No Search History' : 'No Matching Searches'}
                  </h2>
                  <p className="text-gray-500 mb-6">
                    {searches.length === 0 
                      ? "You haven't created any lead searches yet." 
                      : "Try adjusting your filters or search terms."
                    }
                  </p>
                  {searches.length === 0 && (
                    <Link href="/leads/search">
                      <Button className="bg-blue-600 hover:bg-blue-700">
                        <Search className="h-4 w-4 mr-2" />
                        Create Your First Search
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ) : (
              filteredSearches.map((search, index) => (
                <Card 
                  key={search.id} 
                  className="shadow-sm border hover:shadow-lg transition-all duration-200 bg-white hover:bg-gray-50/30 card-lift animate-fadeIn"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardContent className="py-4 px-3 sm:px-5">
                    {/* Search Header */}
                    <div className="space-y-3">
                      {/* Top Row - Meta Info and Status */}
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <Calendar className="h-4 w-4 text-gray-400 flex-shrink-0" />
                            <span className="text-xs text-gray-500 truncate">{formatDate(search.created_at)}</span>
                          </div>
                          {/* Action Buttons - Mobile Responsive */}
                          <div className="flex flex-wrap gap-1.5 flex-shrink-0">
                            {/* Preview button - only visible when completed with results */}
                            {search.statusInfo?.status === 'completed' && parseInt(search.statusInfo?.results_count?.toString() || '0') > 0 && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => toggleSearchExpansion(search.id, e)}
                                className="flex items-center justify-center min-w-[32px] h-8 p-0 sm:gap-1 sm:px-2"
                                title={expandedSearch === search.id ? 'Hide Preview' : 'Preview Results'}
                              >
                                <Eye className="h-4 w-4" />
                                <span className="hidden sm:inline text-xs ml-1">Preview</span>
                              </Button>
                            )}
                            
                            {/* Export button - always visible but disabled until search is completed with results */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => openExportDialog(search.id, search.human_query, e)}
                              disabled={exporting[search.id] || search.statusInfo?.status !== 'completed' || parseInt(search.statusInfo?.results_count?.toString() || '0') === 0}
                              className="flex items-center gap-1 disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap px-2 min-w-[48px]"
                              title={`Export ${search.statusInfo?.status === 'completed' ? `(${search.statusInfo?.results_count || 0} results)` : 'results'}`}
                            >
                              {exporting[search.id] ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Download className="h-4 w-4" />
                              )}
                              <span className="text-xs font-medium">
                                {search.statusInfo?.status === 'completed' ? `${search.statusInfo?.results_count || 0}` : '0'}
                              </span>
                            </Button>

                            {/* Clone Search button */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => cloneSearch(search, e)}
                              className="flex items-center justify-center min-w-[32px] h-8 p-0 sm:gap-1 sm:px-2"
                              title="Clone Search"
                            >
                              <Copy className="h-4 w-4" />
                              <span className="hidden sm:inline text-xs ml-1">Clone</span>
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(search.statusInfo?.status || search.status)}
                            <span className="text-xs font-medium">{getStatusText(search.statusInfo?.status || search.status)}</span>
                            {search.statusInfo?.progress_percentage !== undefined && search.statusInfo.status === 'processing' && (
                              <span className="text-xs text-blue-600 font-medium">({search.statusInfo.progress_percentage}%)</span>
                            )}
                          </div>
                          {search.is_test_mode && (
                            <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs">
                              ✨ Test Mode
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      {/* Main Content Row */}
                      <div className="space-y-2">
                        <div className="font-semibold text-gray-900 text-base sm:text-lg break-words">
                          "{search.human_query}"
                        </div>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-blue-500 flex-shrink-0" />
                            <span className="font-medium truncate">{search.location}</span>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-green-500 flex-shrink-0" />
                              <span className="whitespace-nowrap">{search.requested_count} requested</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-800 whitespace-nowrap">{search.statusInfo?.results_count || search.results_count} results</span>
                            </div>
                            {search.valid_emails_count && parseInt(search.valid_emails_count) > 0 && (
                              <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-pink-500 flex-shrink-0" />
                                <span className="font-semibold text-pink-600 whitespace-nowrap">
                                  {search.valid_emails_count} emails
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                          <div className="flex items-center gap-3 text-sm">
                            <div className="flex items-center gap-1">
                              <Sparkles className="h-3.5 w-3.5 text-red-500" />
                              <span className="font-medium text-red-600">
                                {search.credits_cost.toLocaleString()}
                              </span>
                              <span className="text-gray-500 text-xs">credits</span>
                            </div>
                            {search.balanceAfter !== undefined && (
                              <div className="flex items-center gap-1 text-blue-600">
                                <span className="text-xs text-gray-400">•</span>
                                <span className="font-medium">
                                  {search.balanceAfter.toLocaleString()}
                                </span>
                                <span className="text-gray-500 text-xs">remaining</span>
                              </div>
                            )}
                          </div>

                        </div>

                        {/* Processed Filters */}
                        {renderProcessedFilters(search.processed_filters).length > 0 && (
                          <div className="space-y-2">
                            <button
                              onClick={(e) => toggleFiltersVisibility(search.id, e)}
                              className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors"
                            >
                              <Filter className="h-3 w-3" />
                              {visibleFilters[search.id] ? 'Hide' : 'Show'} Applied Filters ({renderProcessedFilters(search.processed_filters).length})
                              <ChevronDown className={`h-3 w-3 transition-transform ${visibleFilters[search.id] ? 'rotate-180' : ''}`} />
                            </button>
                            {visibleFilters[search.id] && (
                              <div className="flex flex-wrap gap-2">
                                {renderProcessedFilters(search.processed_filters).map((filter, i) => (
                                  <Badge key={i} className="bg-blue-50 text-blue-600 hover:bg-blue-100 py-1 pl-2 pr-1 whitespace-nowrap flex items-center gap-1">
                                    {filter.icon}
                                    <span className="font-medium">{filter.key}:</span>
                                    <span>{filter.value}</span>
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                      </div>

                      {/* Debug ID - Bottom of card */}
                      <div className="pt-2 border-t border-gray-100">
                        <span className="text-[10px] text-gray-400 font-mono">Search ID: {search.id}</span>
                      </div>
                    </div>

                    {/* Expanded Results */}
                    {expandedSearch === search.id && (
                      <div className="mt-6 border-t border-gray-100 pt-6">
                        {loadingResults[search.id] ? (
                          <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                            <span className="ml-2 text-gray-600">Loading results...</span>
                          </div>
                        ) : searchResults[search.id] ? (
                          <div className="space-y-6">
                            <div className="flex items-center justify-between">
                              <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                                <Eye className="h-5 w-5 text-blue-600" />
                                Quick Preview
                                <Badge variant="outline" className="ml-2">
                                  {searchResults[search.id].count} total
                                </Badge>
                              </h4>
                              <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                                Showing first {Math.min(searchResults[search.id].results.length, 5)} results
                              </span>
                            </div>
                            
                            <div className="overflow-x-auto border rounded-lg">
                              <table className="w-full text-sm min-w-[600px]">
                                <thead className="bg-gray-50 border-b">
                                  <tr>
                                    <th className="text-left p-2 sm:p-4 font-semibold text-gray-700 min-w-[120px]">Company</th>
                                    <th className="text-left p-2 sm:p-4 font-semibold text-gray-700 min-w-[100px]">Location</th>
                                    <th className="text-left p-2 sm:p-4 font-semibold text-gray-700 min-w-[90px]">Phone</th>
                                    <th className="text-left p-2 sm:p-4 font-semibold text-gray-700 min-w-[100px]">Email</th>
                                    <th className="text-left p-2 sm:p-4 font-semibold text-gray-700 min-w-[90px]">Website</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {searchResults[search.id].results.slice(0, 5).map((result, index) => (
                                    <tr key={result.id} className="hover:bg-gray-50 transition-colors">
                                      <td className="p-2 sm:p-4 truncate overflow-hidden max-w-0">{result.company || result.business_name || '-'}</td>
                                      <td className="p-2 sm:p-4 truncate overflow-hidden max-w-0">{result.location || result.address || '-'}</td>
                                      <td className="p-2 sm:p-4 truncate overflow-hidden max-w-0">{result.phone || '-'}</td>
                                      <td className="p-2 sm:p-4 truncate overflow-hidden max-w-0">{result.email || '-'}</td>
                                      <td className="p-2 sm:p-4 truncate overflow-hidden max-w-0">{result.url || result.website || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            
                            <div className="text-center border-t border-gray-100 pt-6">
                              <p className="text-sm text-gray-500 mb-4">
                                Preview showing {Math.min(searchResults[search.id].results.length, 5)} of {searchResults[search.id].count} results.
                              </p>
                              <p className="text-sm text-gray-400">
                                Use the Export button above to download all results as CSV.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                            <Search className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                            <p>No results found for this search.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Export Settings Dialog */}
      <ExportSettingsDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        onExport={handleExportWithSettings}
        loading={pendingExportSearch ? exporting[pendingExportSearch.id] : false}
        searchId={pendingExportSearch?.id}
      />
    </div>
  );
}
