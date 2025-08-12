"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  User,
  Briefcase,
  MapPin,
  Phone,
  Mail,
  LinkIcon,
  FileText,
  Search,
} from 'lucide-react';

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

interface LeadsTableProps {
  leads: Lead[];
  currentPage: number;
  totalResults: number;
  itemsPerPage: number;
  totalPages: number;
  estimatedCredits: number | null;
  estimatedTotalResults?: number;
  isLoading?: boolean;
  isCreatingSearch?: boolean;
  hasInsufficientCredits?: boolean;
  testMode?: boolean;
  onPageChange: (page: number) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

const LeadsTable: React.FC<LeadsTableProps> = ({
  leads,
  currentPage,
  totalResults,
  itemsPerPage,
  totalPages,
  estimatedCredits,
  estimatedTotalResults,
  isLoading = false,
  isCreatingSearch = false,
  hasInsufficientCredits = false,
  testMode = false,
  onPageChange,
  onPreviousPage,
  onNextPage,
}) => {
  return (
    <Card className="overflow-hidden border shadow-md h-full flex flex-col">
      {/* Premium Content Banner - Fixed at top */}
      {/* <div className="bg-white p-4 border-b flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Search className="h-5 w-5 text-blue-600" />
          <div>
            <h3 className="font-semibold">Premium Content Available</h3>
            <p className="text-sm text-gray-600">
              Unlock to access verified contact information
              {estimatedTotalResults && estimatedTotalResults > totalResults && (
                <span className="font-medium text-blue-600">
                  {' '}({estimatedTotalResults.toLocaleString()} total results estimated)
                </span>
              )}
            </p>
          </div>
        </div>
        <div>
          <Button 
            className={`text-white flex flex-col items-center ${
              testMode 
                ? 'bg-gradient-to-b from-orange-400 to-orange-500' 
                : 'bg-blue-600 hover:bg-blue-700'
            } ${hasInsufficientCredits && !testMode ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={isLoading || isCreatingSearch || (hasInsufficientCredits && !testMode)}
          >
            <span>{testMode ? 'Create Test Search' : 'Unlock Leads'}</span>
            {estimatedCredits !== null && (
              <div className={`mt-1 px-3 py-0.5 rounded-full font-bold text-xs shadow-inner ${
                testMode 
                  ? 'bg-orange-100 text-orange-800' 
                  : 'bg-yellow-300 text-yellow-900'
              }`}>
                {testMode ? 'Free' : `${estimatedCredits} Credits`}
              </div>
            )}
          </Button>
        </div>
      </div> */}

      {/* Scrollable Table Container - Full height */}
      <div className="overflow-y-auto overflow-x-auto flex-1">
        {/* Table Header - Sticky within scroll container */}
        <div className="bg-gray-50 sticky top-0 z-10 border-b w-full">
          <div className="min-w-[900px] grid grid-cols-9 gap-3 py-3.5 px-6 text-gray-600 text-xs font-medium">
            <div className="flex items-center gap-2 col-span-1">
              <User className="h-3.5 w-3.5" />
              <span>Full name</span>
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <Briefcase className="h-3.5 w-3.5" />
              <span>Company</span>
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <User className="h-3.5 w-3.5" />
              <span>Job Title</span>
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <MapPin className="h-3.5 w-3.5" />
              <span>Location</span>
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <Phone className="h-3.5 w-3.5" />
              <span>Phone</span>
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <LinkIcon className="h-3.5 w-3.5" />
              <span>URL</span>
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <Mail className="h-3.5 w-3.5" />
              <span>Email</span>
            </div>
            <div className="flex items-center gap-2 col-span-2">
              <FileText className="h-3.5 w-3.5" />
              <span>Description</span>
            </div>
          </div>
        </div>

        {/* Table Rows */}
        <div className="min-w-[900px]">
          {leads.map((lead, index) => (
            <div
              key={index}
              className={`grid grid-cols-9 gap-3 py-4 px-6 border-b hover:bg-gray-50 transition-colors ${
                index % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'
              }`}
            >
              <div className="text-sm font-medium truncate overflow-hidden col-span-1">{lead.name}</div>
              <div className="text-sm col-span-1 overflow-hidden">
                <span className="truncate block">{lead.company}</span>
              </div>
              <div className="text-sm truncate overflow-hidden col-span-1">{lead.title}</div>
              <div className="text-sm truncate overflow-hidden col-span-1">{lead.location}</div>
              <div className="text-sm truncate overflow-hidden col-span-1 blur-sm select-none pointer-events-none">{lead.phone}</div>
              <div className="text-sm text-blue-600 truncate overflow-hidden col-span-1 blur-sm select-none pointer-events-none">
                {lead.url}
              </div>
              <div className="text-sm truncate overflow-hidden col-span-1 blur-sm select-none pointer-events-none">{lead.email}</div>
              <div className="text-sm col-span-2 overflow-hidden blur-sm select-none pointer-events-none">
                <span className="line-clamp-2 text-gray-600">{lead.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pagination Controls */}
      {totalPages > 0 && (
        <div className="bg-white border-t p-4 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            <div>
              Showing{' '}
              <span className="font-medium">
                {totalResults > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}-{Math.min(currentPage * itemsPerPage, totalResults)}
              </span>{' '}
              of <span className="font-medium">{totalResults}</span> preview results
            </div>
            {estimatedTotalResults && estimatedTotalResults > totalResults && (
              <div className="text-xs text-gray-500 mt-1">
                Estimated {estimatedTotalResults.toLocaleString()} total results available when unlocked
              </div>
            )}
          </div>
          
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={currentPage === 1 || isLoading}
                onClick={onPreviousPage}
              >
                Previous
              </Button>
              
              {/* Dynamic pagination logic */}
              {(() => {
                const pages = [];
                const maxVisiblePages = 3;
                
                if (totalPages <= maxVisiblePages) {
                  // Show all pages if total pages is less than or equal to max visible
                  for (let i = 1; i <= totalPages; i++) {
                    pages.push(
                      <Button
                        key={`preview-page-${i}`}
                        variant={currentPage === i ? 'default' : 'outline'}
                        size="sm"
                        className={`h-8 w-8 p-0 text-xs ${
                          currentPage === i 
                            ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                            : 'hover:bg-gray-50'
                        }`}
                        disabled={isLoading}
                        onClick={() => onPageChange(i)}
                      >
                        {i}
                      </Button>
                    );
                  }
                } else {
                  // Sliding window logic for many pages
                  let startPage = Math.max(1, currentPage - 1);
                  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
                  
                  // Adjust start page if we're near the end
                  if (endPage - startPage < maxVisiblePages - 1) {
                    startPage = Math.max(1, endPage - maxVisiblePages + 1);
                  }
                  
                  // Show first page if not in range
                  if (startPage > 1) {
                    pages.push(
                      <Button
                        key="preview-page-1"
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 text-xs hover:bg-gray-50"
                        disabled={isLoading}
                        onClick={() => onPageChange(1)}
                      >
                        1
                      </Button>
                    );
                    
                    // Add ellipsis if there's a gap
                    if (startPage > 2) {
                      pages.push(
                        <span key="ellipsis-start" className="text-gray-400 text-xs px-1">
                          ...
                        </span>
                      );
                    }
                  }
                  
                  // Show pages in current window
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <Button
                        key={`preview-page-${i}`}
                        variant={currentPage === i ? 'default' : 'outline'}
                        size="sm"
                        className={`h-8 w-8 p-0 text-xs ${
                          currentPage === i 
                            ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                            : 'hover:bg-gray-50'
                        }`}
                        disabled={isLoading}
                        onClick={() => onPageChange(i)}
                      >
                        {i}
                      </Button>
                    );
                  }
                  
                  // Show last page if not in range
                  if (endPage < totalPages) {
                    // Add ellipsis if there's a gap
                    if (endPage < totalPages - 1) {
                      pages.push(
                        <span key="ellipsis-end" className="text-gray-400 text-xs px-1">
                          ...
                        </span>
                      );
                    }
                    
                    pages.push(
                      <Button
                        key={`preview-page-${totalPages}`}
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 text-xs hover:bg-gray-50"
                        disabled={isLoading}
                        onClick={() => onPageChange(totalPages)}
                      >
                        {totalPages}
                      </Button>
                    );
                  }
                }
                
                return pages;
              })()}
              
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={currentPage === totalPages || isLoading || totalPages === 0}
                onClick={onNextPage}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

export default LeadsTable; 