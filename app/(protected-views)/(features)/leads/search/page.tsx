"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
  Eye,
  Plus,
  Users,
  ChevronDown,
  AlertCircle,
  Mail
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';
import { useLeadSearch } from './hooks/useLeadSearch';
import { SearchFilters } from './components/SearchFilters';
import { SearchResults } from './components/SearchResults';
import { SubscriptionBanner } from '@/components/ui/subscription-banner';
import { useAnalytics } from '@/hooks/use-analytics';

export default function NewSearchPage() {
  const router = useRouter();
  const analytics = useAnalytics();
  const {
    // Form state
    location,
    setLocation,
    country,
    setCountry,
    clearCountryManually,
    industries,
    setIndustries,
    phoneRequired,
    setPhoneRequired,
    emailRequired,
    setEmailRequired,
    quantity,
    setQuantity,
    testMode,
    setTestMode,
    countryWideSearch,
    setCountryWideSearch,

    // Search execution
    handleCreateSearch,
    isCreatingSearch,
    searchError,

    // Demo leads
    demoLeads,
    isLoadingLeads,
    totalDemoResults,

    // Pagination
    currentPage,
    totalPages,
    goToNextPage,
    goToPreviousPage,
    setPage,

    // Credit info
    creditBalance,
    loadingCredits,
    showCreditAlert,
    estimatedCredits,

    // Available filters
    availableIndustries,
    availableCountries,
    loadingFilters,
    loadingCountries,

    // UI state
    showFilters,
    setShowFilters,
    contactInfoExpanded,
    setContactInfoExpanded
  } = useLeadSearch();

  const hasInsufficientCredits = showCreditAlert && !testMode;

  useEffect(() => {
    if (showCreditAlert && creditBalance) {
      analytics.track('credit_insufficient_alert_viewed', {
        credits_needed: estimatedCredits,
        credits_available: creditBalance.balance || 0,
        credits_shortage: estimatedCredits - (creditBalance.balance || 0)
      });
    }
  }, [analytics, showCreditAlert, creditBalance, estimatedCredits]);

  const handleCreditDropdownOpen = () => {
    analytics.track('credit_balance_dropdown_opened', {
      credits_available: creditBalance?.balance || 0,
      has_credits: (creditBalance?.balance || 0) > 0
    });
  };

  const handleBuyMoreCreditsClick = () => {
    analytics.track('credit_buy_more_clicked', {
      from: 'dropdown',
      credits_available: creditBalance?.balance || 0
    });
  };

  return (
    <>
      <SubscriptionBanner message="Need more leads? Get free lead credits with Growth plans!" tab="growth"/>
      <div className="p-3 sm:p-4 md:p-6">
        {/* Header */}
        <div className="space-y-4 mb-6">

          {/* Title and Actions Row */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Lead Search</h1>
              <p className="text-gray-600 mt-1 text-sm sm:text-base">Configure your search parameters and preview results</p>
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

              <DropdownMenu onOpenChange={(open) => open && handleCreditDropdownOpen()}>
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
                  <DropdownMenuItem onClick={handleBuyMoreCreditsClick}>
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

        {/* Credit Alert Banner */}
        {showCreditAlert && (
          <div className="mb-6">
            <Alert variant="default" className="bg-amber-50 border-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <AlertTitle className="text-amber-800 text-sm sm:text-base">Not enough credits</AlertTitle>
                <AlertDescription className="text-amber-700">
                  <p className="mb-2 text-sm break-words">
                    You need {estimatedCredits.toLocaleString()} credits for this search, but you only have {(creditBalance?.balance || 0).toLocaleString()} credits available.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-amber-300 text-amber-700 hover:bg-amber-100 text-xs sm:text-sm"
                      onClick={() => {
                        analytics.track('credit_alert_test_mode_clicked', {
                          credits_needed: estimatedCredits,
                          credits_available: creditBalance?.balance || 0
                        });
                        setTestMode(true);
                      }}
                    >
                      Try with Test Mode
                    </Button>
                    <Button
                      size="sm"
                      variant="default"
                      className="text-xs sm:text-sm"
                      onClick={() => {
                        analytics.track('credit_alert_buy_more_clicked', {
                          credits_needed: estimatedCredits,
                          credits_available: creditBalance?.balance || 0,
                          credits_shortage: estimatedCredits - (creditBalance?.balance || 0)
                        });
                        window.location.href = "/upgrade?tab=leads";
                      }}
                    >
                      Add More Credits
                    </Button>
                  </div>
                </AlertDescription>
              </div>
            </Alert>
          </div>
        )}

        {/* Main content with responsive layout */}
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-[calc(100vh-16rem)]">
          {/* Filters Section - Always visible on mobile, sidebar on desktop */}
          <div className="w-full lg:w-1/4 lg:min-w-[300px]">
            <SearchFilters
              location={location}
              setLocation={setLocation}
              country={country}
              setCountry={setCountry}
              clearCountryManually={clearCountryManually}
              industries={industries}
              setIndustries={setIndustries}
              phoneRequired={phoneRequired}
              setPhoneRequired={setPhoneRequired}
              emailRequired={emailRequired}
              setEmailRequired={setEmailRequired}
              quantity={quantity}
              setQuantity={setQuantity}
              testMode={testMode}
              setTestMode={setTestMode}
              countryWideSearch={countryWideSearch}
              setCountryWideSearch={setCountryWideSearch}
              availableIndustries={availableIndustries}
              availableCountries={availableCountries}
              loadingFilters={loadingFilters}
              loadingCountries={loadingCountries}
              estimatedCredits={estimatedCredits}
              isCreatingSearch={isCreatingSearch}
              hasInsufficientCredits={hasInsufficientCredits}
              searchError={searchError}
              onCreateSearch={handleCreateSearch}
              contactInfoExpanded={contactInfoExpanded}
              setContactInfoExpanded={setContactInfoExpanded}
            />
          </div>

          {/* Results Section - Hidden on mobile, visible on desktop */}
          <div className="hidden lg:block lg:w-3/4 xl:w-2/3 flex-1 min-h-0">
            <SearchResults
              leads={demoLeads}
              isLoading={isLoadingLeads}
              currentPage={currentPage}
              totalPages={totalPages}
              totalDemoResults={totalDemoResults}
              onPageChange={setPage}
              onPreviousPage={goToPreviousPage}
              onNextPage={goToNextPage}
              estimatedCredits={estimatedCredits}
              hasInsufficientCredits={hasInsufficientCredits}
              testMode={testMode}
              isCreatingSearch={isCreatingSearch}
            />
          </div>
        </div>
      </div>
    </>
  );
}
