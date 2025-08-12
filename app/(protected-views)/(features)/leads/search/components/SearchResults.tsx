import React from 'react';
import { Loader2 } from 'lucide-react';
import LeadsTable from '../../preview/components/table';

// Type that the table expects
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

interface SearchResultsProps {
  leads: Lead[];
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  totalDemoResults: number;
  onPageChange: (page: number) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  estimatedCredits: number;
  hasInsufficientCredits: boolean;
  testMode: boolean;
  isCreatingSearch: boolean;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  leads,
  isLoading,
  currentPage,
  totalPages,
  totalDemoResults,
  onPageChange,
  onPreviousPage,
  onNextPage,
  estimatedCredits,
  hasInsufficientCredits,
  testMode,
  isCreatingSearch,
}) => {
  const itemsPerPage = 10;
  const totalResults = leads.length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-white rounded-lg border shadow-sm">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <span className="ml-2 text-gray-600 mt-2 block">Loading demo leads...</span>
        </div>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="flex items-center justify-center h-full bg-white rounded-lg border shadow-sm">
        <div className="text-center">
          <p className="text-gray-600 text-lg">No leads to preview</p>
          <p className="text-gray-500 text-sm mt-2">
            Enter a location in the filters to see demo leads
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full relative">
      <LeadsTable
        leads={leads}
        currentPage={currentPage}
        totalResults={totalResults}
        itemsPerPage={itemsPerPage}
        totalPages={totalPages}
        estimatedCredits={estimatedCredits}
        estimatedTotalResults={totalDemoResults}
        isLoading={isLoading}
        isCreatingSearch={isCreatingSearch}
        hasInsufficientCredits={hasInsufficientCredits}
        testMode={testMode}
        onPageChange={onPageChange}
        onPreviousPage={onPreviousPage}
        onNextPage={onNextPage}
      />
      <div className="absolute inset-y-0 right-0 left-1/2 bg-white/20 flex items-center justify-center z-10 pointer-events-none">
        <div className="bg-white/85 rounded-lg p-6 shadow-lg border border-gray-200 max-w-xs mx-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-sm font-medium text-gray-900">Start Your Search</h3>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Set filters on the left to unlock contact details.
          </p>

        </div>
      </div>
    </div>
  );
};
