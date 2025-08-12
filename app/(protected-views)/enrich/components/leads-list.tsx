"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Search, 
  MoreHorizontal, 
  Mail, 
  RefreshCw, 
  LinkedinIcon,
  TwitterIcon,
  ArrowUpRight,
  ChevronUp,
  ChevronDown,
  Phone,
  Archive,
  FileUp,
  Filter,
  X,
  CheckCircle
} from "lucide-react";
import { mockLeads } from "../data/mock-data";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";

interface LeadsListProps {
  showRecovered?: boolean;
  limit?: number;
}

type SortField = 'name' | 'status' | 'recoveryProbability' | 'potentialValue' | 'signupDate';
type SortDirection = 'asc' | 'desc';

interface FilterChip {
  id: string;
  label: string;
  value: string;
}

const STATUS_COLORS = {
  'Recovered': { dot: '🟢', label: 'Recovered' },
  'Responded': { dot: '🟡', label: 'Responded' },
  'Email Sent': { dot: '🟡', label: 'Email Sent' },
  'Not Contacted': { dot: '🔴', label: 'Not Contacted' },
};

const FILTER_OPTIONS = [
  { id: 'high-value', label: 'High Value (>$2000)', value: 'high-value' },
  { id: 'high-probability', label: 'High Probability (>80%)', value: 'high-probability' },
  { id: 'not-contacted', label: 'Not Contacted', value: 'not-contacted' },
  { id: 'needs-enrichment', label: 'Needs Enrichment', value: 'needs-enrichment' },
];

export function LeadsList({ showRecovered = true, limit }: LeadsListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [sortField, setSortField] = useState<SortField>('recoveryProbability');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [activeFilters, setActiveFilters] = useState<FilterChip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const router = useRouter();
  
  // Filter and sort leads
  const filteredAndSortedLeads = useMemo(() => {
    let filtered = mockLeads.filter(lead => {
      // Search filter
      const matchesSearch = 
        lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.company.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (!matchesSearch) return false;
      
      // Recovery status filter
      if (!showRecovered && lead.status === "Recovered") {
        return false;
      }
      
      // Active filters
      for (const filter of activeFilters) {
        switch (filter.value) {
          case 'high-value':
            if (lead.potentialValue <= 2000) return false;
            break;
          case 'high-probability':
            if (lead.recoveryProbability <= 80) return false;
            break;
          case 'not-contacted':
            if (lead.status !== 'Not Contacted') return false;
            break;
          case 'needs-enrichment':
            if (lead.enriched) return false;
            break;
        }
      }
      
      return true;
    });
    
    // Sort
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortField) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'recoveryProbability':
          aValue = a.recoveryProbability;
          bValue = b.recoveryProbability;
          break;
        case 'potentialValue':
          aValue = a.potentialValue;
          bValue = b.potentialValue;
          break;
        case 'signupDate':
          aValue = new Date(a.signupDate);
          bValue = new Date(b.signupDate);
          break;
        default:
          return 0;
      }
      
      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    
    return limit ? filtered.slice(0, limit) : filtered;
  }, [searchQuery, showRecovered, activeFilters, sortField, sortDirection, limit]);
  
  // Handle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };
  
  // Handle selection
  const toggleSelectLead = (leadId: string) => {
    const newSelected = new Set(selectedLeads);
    if (newSelected.has(leadId)) {
      newSelected.delete(leadId);
    } else {
      newSelected.add(leadId);
    }
    setSelectedLeads(newSelected);
    setShowBulkActions(newSelected.size > 0);
  };
  
  const toggleSelectAll = () => {
    if (selectedLeads.size === filteredAndSortedLeads.length) {
      setSelectedLeads(new Set());
      setShowBulkActions(false);
    } else {
      setSelectedLeads(new Set(filteredAndSortedLeads.map(lead => lead.id)));
      setShowBulkActions(true);
    }
  };
  
  // Handle filters
  const addFilter = (filter: FilterChip) => {
    if (!activeFilters.find(f => f.id === filter.id)) {
      setActiveFilters([...activeFilters, filter]);
    }
  };
  
  const removeFilter = (filterId: string) => {
    setActiveFilters(activeFilters.filter(f => f.id !== filterId));
  };
  
  // Utility functions
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase();
  };
  
  const getProgressBarColor = (probability: number) => {
    if (probability >= 80) return 'bg-green-500'; // brand-green at 100% opacity for ≥80%
    if (probability >= 50) return 'bg-green-500 opacity-70'; // brand-green at 70% opacity for 50-79%
    if (probability >= 20) return 'bg-amber-500'; // brand-amber for 20-49%
    return 'bg-red-500'; // brand-red for <20%
  };
  
  const handleViewLeadDetails = (leadId: string) => {
    router.push(`/enrich/${leadId}`);
  };
  
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? 
      <ChevronUp className="h-3 w-3 ml-1" /> : 
      <ChevronDown className="h-3 w-3 ml-1" />;
  };
  
  // Loading skeleton
  if (isLoading) {
    return (
      <div className="space-y-4">
        {/* Sticky header skeleton */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 pb-4">
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 bg-gray-200 rounded-lg w-80 animate-pulse"></div>
            <div className="h-10 bg-gray-200 rounded-lg w-32 animate-pulse"></div>
          </div>
        </div>
        
        {/* Table skeleton */}
        <div className="space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-200 rounded-lg animate-pulse opacity-60" 
                 style={{ animationDelay: `${i * 100}ms`, animationDuration: '400ms' }}></div>
          ))}
        </div>
      </div>
    );
  }
  
  // Empty state
  if (filteredAndSortedLeads.length === 0 && !isLoading) {
    return (
      <div className="space-y-4">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search leads…"
                className="pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {FILTER_OPTIONS.map((option) => (
                  <DropdownMenuItem key={option.id} onClick={() => addFilter(option)}>
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          {/* Filter chips */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activeFilters.map((filter) => (
                <Badge key={filter.id} variant="secondary" className="pr-1">
                  {filter.label}
                  <button
                    onClick={() => removeFilter(filter.id)}
                    className="ml-1 hover:bg-gray-300 rounded-sm p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
        
        {/* Empty state content */}
        <div className="flex flex-col items-center justify-center py-24 text-center px-4">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <Search className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchQuery || activeFilters.length > 0 ? 'No leads found' : 'No leads yet'}
          </h3>
          <p className="text-gray-500 mb-6 max-w-sm text-sm sm:text-base">
            {searchQuery || activeFilters.length > 0 
              ? 'Try adjusting your search or filters to find what you\'re looking for.'
              : 'Get started by importing your leads or connecting your CRM.'
            }
          </p>
          <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
            <FileUp className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-0">
      {/* Enhanced sticky header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm" style={{ paddingTop: '16px', paddingBottom: '12px' }}>
        {/* Search and actions row */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, email, or company…"
                className="pl-10 pr-4 h-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500 shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="shadow-sm">
                    <Filter className="h-4 w-4 mr-2" />
                    Filter
                    {activeFilters.length > 0 && (
                      <Badge variant="secondary" className="ml-2 h-5 px-1 bg-blue-100 text-blue-700">
                        {activeFilters.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  {FILTER_OPTIONS.map((option) => (
                    <DropdownMenuItem 
                      key={option.id} 
                      onClick={() => addFilter(option)}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span>{option.label}</span>
                        {activeFilters.find(f => f.id === option.id) && (
                          <CheckCircle className="h-4 w-4 text-blue-600" />
                        )}
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {!limit && (
                <Button variant="outline" size="sm" className="shadow-sm hidden sm:flex">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              )}
            </div>
          </div>
        </div>
        
        {/* Filter chips row */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {activeFilters.map((filter) => (
              <Badge key={filter.id} variant="secondary" className="pr-1">
                {filter.label}
                <button
                  onClick={() => removeFilter(filter.id)}
                  className="ml-1 hover:bg-gray-300 rounded-sm p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
        
        {/* Bulk actions bar */}
        {showBulkActions && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <span className="text-sm text-blue-700">
                {selectedLeads.size} lead{selectedLeads.size > 1 ? 's' : ''} selected
              </span>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-2">
                <Button size="sm" variant="outline" className="border-blue-300 text-blue-700 hover:bg-blue-100 text-xs">
                  <Mail className="h-4 w-4 mr-2" />
                  Send follow-up
                </Button>
                <Button size="sm" variant="outline" className="border-blue-300 text-blue-700 hover:bg-blue-100 text-xs">
                  Mark recovered
                </Button>
                <Button size="sm" variant="outline" className="border-blue-300 text-blue-700 hover:bg-blue-100 text-xs">
                  <Archive className="h-4 w-4 mr-2" />
                  Archive
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Mobile card view - Enhanced */}
      <div className="block sm:hidden space-y-3 p-4">
        {filteredAndSortedLeads.map((lead) => (
          <Card key={lead.id} className="hover:shadow-lg transition-all duration-200 border-gray-200 overflow-hidden">
            <CardContent className="p-0">
              {/* Card header with status indicator */}
              <div className={`px-4 py-1 ${lead.status === 'Recovered' ? 'bg-green-50' : lead.status === 'Responded' ? 'bg-yellow-50' : lead.status === 'Email Sent' ? 'bg-blue-50' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1">
                    <span className="text-sm" role="img" aria-label={lead.status}>
                      {STATUS_COLORS[lead.status as keyof typeof STATUS_COLORS]?.dot || '⚪'}
                    </span>
                    <span className="text-xs font-medium text-gray-700">
                      {STATUS_COLORS[lead.status as keyof typeof STATUS_COLORS]?.label || lead.status}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs px-2 py-0">
                    {lead.recoveryProbability}% likely
                  </Badge>
                </div>
              </div>
              
              {/* Main content */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start space-x-3 flex-1">
                    <Checkbox
                      checked={selectedLeads.has(lead.id)}
                      onCheckedChange={() => toggleSelectLead(lead.id)}
                      className="mt-1"
                    />
                    <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-sm font-semibold">
                        {getInitials(lead.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div 
                        className="text-base font-semibold text-gray-900 cursor-pointer hover:text-blue-600 transition-colors"
                        onClick={() => handleViewLeadDetails(lead.id)}
                      >
                        {lead.name}
                      </div>
                      <div className="text-sm text-gray-600 truncate">{lead.email}</div>
                      <div className="text-sm text-gray-500 font-medium mt-1">{lead.company}</div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewLeadDetails(lead.id)}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Mail className="mr-2 h-4 w-4" /> Send Email
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <Archive className="mr-2 h-4 w-4" /> Archive
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              
                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">Potential Value</div>
                    <div className="text-lg font-bold text-gray-900">
                      ${lead.potentialValue.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">Recovery Score</div>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2 relative overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(lead.recoveryProbability)}`}
                          style={{ width: `${lead.recoveryProbability}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold">{lead.recoveryProbability}%</span>
                    </div>
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-3">
                    {lead.linkedin && (
                      <a href={`https://${lead.linkedin}`} target="_blank" rel="noopener noreferrer" 
                         className="text-blue-600 hover:text-blue-800 transition-colors p-1">
                        <LinkedinIcon className="h-5 w-5" />
                      </a>
                    )}
                    {lead.twitter && (
                      <a href={`https://${lead.twitter}`} target="_blank" rel="noopener noreferrer" 
                         className="text-blue-400 hover:text-blue-600 transition-colors p-1">
                        <TwitterIcon className="h-5 w-5" />
                      </a>
                    )}
                    {lead.phone && (
                      <a href={`tel:${lead.phone}`} 
                         className="text-green-600 hover:text-green-800 transition-colors p-1">
                        <Phone className="h-5 w-5" />
                      </a>
                    )}
                  </div>
                  <Button 
                    size="sm" 
                    className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                    onClick={() => handleViewLeadDetails(lead.id)}
                  >
                    View Details
                    <ArrowUpRight className="h-3 w-3 ml-1" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Desktop table view - Enhanced */}
      <div className="hidden sm:block overflow-hidden rounded-lg border border-gray-200 shadow-sm">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="px-6 py-3 text-left">
                <Checkbox
                  checked={selectedLeads.size === filteredAndSortedLeads.length && filteredAndSortedLeads.length > 0}
                  onCheckedChange={toggleSelectAll}
                />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center">
                  Lead
                  {renderSortIcon('name')}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center">
                  Status
                  {renderSortIcon('status')}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('recoveryProbability')}
              >
                <div className="flex items-center">
                  Recovery Probability
                  {renderSortIcon('recoveryProbability')}
                  {sortField === 'recoveryProbability' && <span className="ml-1 text-xs">↓</span>}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('potentialValue')}
              >
                <div className="flex items-center">
                  Value
                  {renderSortIcon('potentialValue')}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Social
              </th>
              <th className="relative px-6 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedLeads.map((lead) => (
              <tr 
                key={lead.id} 
                className="hover:bg-gray-50 transition-all duration-200 hover:shadow-sm group card-lift"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <Checkbox
                    checked={selectedLeads.has(lead.id)}
                    onCheckedChange={() => toggleSelectLead(lead.id)}
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div 
                    className="flex items-center cursor-pointer"
                    onClick={() => handleViewLeadDetails(lead.id)}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-gray-100 text-gray-600 text-sm font-medium">
                        {getInitials(lead.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900 hover:text-blue-600 transition-colors">
                        {lead.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {lead.email}
                      </div>
                      <div className="text-xs text-gray-400">
                        {lead.company}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge 
                    variant="outline" 
                    className={`
                      ${lead.status === 'Recovered' ? 'bg-green-50 text-green-700 border-green-300' : ''}
                      ${lead.status === 'Responded' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' : ''}
                      ${lead.status === 'Email Sent' ? 'bg-blue-50 text-blue-700 border-blue-300' : ''}
                      ${lead.status === 'Not Contacted' ? 'bg-gray-50 text-gray-700 border-gray-300' : ''}
                    `}
                  >
                    <span className="text-sm mr-1" role="img" aria-label={lead.status}>
                      {STATUS_COLORS[lead.status as keyof typeof STATUS_COLORS]?.dot || '⚪'}
                    </span>
                    {STATUS_COLORS[lead.status as keyof typeof STATUS_COLORS]?.label || lead.status}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-22 bg-gray-200 rounded-full h-1 mr-3 relative overflow-hidden" style={{ width: '88px', height: '4px', backgroundColor: '#F0F2F5' }}>
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(lead.recoveryProbability)}`}
                        style={{ width: `${lead.recoveryProbability}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900 min-w-[3rem]">
                      {lead.recoveryProbability}%
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  ${lead.potentialValue.toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center space-x-2">
                    {lead.linkedin && (
                      <a href={`https://${lead.linkedin}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 transition-colors">
                        <LinkedinIcon className="h-4 w-4" />
                      </a>
                    )}
                    {lead.twitter && (
                      <a href={`https://${lead.twitter}`} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-600 transition-colors">
                        <TwitterIcon className="h-4 w-4" />
                      </a>
                    )}
                    {lead.phone && (
                      <a href={`tel:${lead.phone}`} className="text-green-600 hover:text-green-800 transition-colors">
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewLeadDetails(lead.id)}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Mail className="mr-2 h-4 w-4" /> Send Email
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <RefreshCw className="mr-2 h-4 w-4" /> Re-enrich
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <Archive className="mr-2 h-4 w-4" /> Archive
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
} 