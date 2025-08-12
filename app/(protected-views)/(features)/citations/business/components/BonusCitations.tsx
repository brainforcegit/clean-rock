"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExternalLink, Zap, Download } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchBonusCitations, fetchOneTimePurchases } from '@/lib/server-actions/citations';
import { createCheckoutSession } from '@/lib/server-actions/checkout';
import Link from "next/link";
import { useToast } from "@/components/hooks/use-toast";
import { Pagination } from "@/components/ui/pagination";

interface BonusCitationsProps {
  businessId: string;
  businessName?: string;
  onBoostClick?: () => void;
  isTestMode?: boolean;
}

const ITEMS_PER_PAGE = 10;

interface Citation {
  id: string;
  url: string;
  created_at: string;
  boost_type?: string; // Can be "LOCALBOOST", "SUPERBOOST", "localboost", or "superboost"
}

const BonusCitations: React.FC<BonusCitationsProps> = ({ businessId, businessName = "your business", onBoostClick, isTestMode = false }) => {
  const [allCitations, setAllCitations] = useState<Citation[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isPurchased, setIsPurchased] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCheckingPurchase, setIsCheckingPurchase] = useState<boolean>(true);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<"localboost" | "superboost">("localboost");
  const [hasSuperBoost, setHasSuperBoost] = useState<boolean>(false);
  const { toast } = useToast();

  useEffect(() => {
    const checkPurchasedBoost = async () => {
      try {
        setIsCheckingPurchase(true);
        const purchases = await fetchOneTimePurchases();
        const purchasesData = Array.isArray(purchases) ? purchases : 
                            (purchases && 'results' in purchases) ? purchases.results : [];
        
        const localBoostPurchase = purchasesData.find((purchase: any) => 
            purchase.business_uuid === businessId && 
            purchase.formatted_product_name.toLowerCase().includes('localboost') &&
            !purchase.formatted_product_name.toLowerCase().includes('superboost')
        );
        
        const superBoostPurchase = purchasesData.find((purchase: any) => 
            purchase.business_uuid === businessId && 
            purchase.formatted_product_name.toLowerCase().includes('superboost')
        );
        
        setIsPurchased(!!(localBoostPurchase || superBoostPurchase));
        setHasSuperBoost(!!superBoostPurchase);
      } catch (err) {
        console.error('Error checking purchased boosts:', err);
      } finally {
        setIsCheckingPurchase(false);
      }
    };

    checkPurchasedBoost();
  }, [businessId]);

  const isTabSwitching = React.useRef(false);
  
  const allCitationsRef = React.useRef<{
    citations: Citation[];
    totalCount: number;
    loaded: boolean;
  }>({
    citations: [],
    totalCount: 0,
    loaded: false
  });
  
  useEffect(() => {
    const loadBonusCitations = async () => {
      if (!isPurchased || isCheckingPurchase) return;
      
      if (allCitationsRef.current.loaded) {
        setAllCitations(allCitationsRef.current.citations);
        setTotalCount(allCitationsRef.current.totalCount);
        return;
      }
      
      try {
        setIsLoading(true);
        const data = await fetchBonusCitations({ 
          business_id: businessId,
          page: 1,
          page_size: 1000 // Get all citations at once
        });
        console.log('Bonus citations data:', JSON.stringify(data, null, 2));
        
        if (data.results && data.results.length > 0) {
          console.log('First citation:', JSON.stringify(data.results[0], null, 2));
          
          allCitationsRef.current = {
            citations: data.results,
            totalCount: data.count || 0,
            loaded: true
          };
          
          setAllCitations(data.results);
          setTotalCount(data.count || 0);
        } else {
          allCitationsRef.current = {
            citations: [],
            totalCount: 0,
            loaded: true
          };
          setAllCitations([]);
          setTotalCount(0);
        }
      } catch (err) {
        console.error('Error fetching bonus citations:', err);
        toast({
          title: "Error",
          description: "Failed to load bonus citations. Please try again later.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadBonusCitations();
  }, [businessId, isPurchased, isCheckingPurchase, toast]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const filteredCitations = getFilteredCitations();
      
      const headers = ['Index', 'URL', 'Created'];
      const csvData = [
        headers.join(','),
        ...filteredCitations.map((citation: Citation, index: number) => [
          index + 1,
          citation.url,
          formatDate(citation.created_at)
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${businessName || 'business'}-bonus-citations-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Export Successful",
        description: `Your citations boost data (${allCitations.length} citations) has been exported to CSV`,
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

  const handleCheckout = async () => {
    setIsCheckoutLoading(true);
    try {
      try {
        const { tryActivateFreeLocalBoost } = await import('@/lib/server-actions/citations');
        const result = await tryActivateFreeLocalBoost(businessId);
        
        if (result.success && result.activated) {
          console.log(`Free LocalBoost activated successfully.`);
          setIsPurchased(true);
          return;
        }
      } catch (error) {
        console.error('Error checking free LocalBoost eligibility:', error);
      }
      
      const response = await createCheckoutSession({
        businessId: businessId,
        purchaseType: "localboost" // Default to localboost for bonus citations
      });
      if (response.url) {
        window.open(response.url, '_blank', 'noopener,noreferrer');
      } else {
        throw new Error("Checkout URL not received.");
      }
    } catch (err: any) {
      console.error('Checkout failed:', err);
      toast({
        title: "Checkout Failed",
        description: "Failed to initiate checkout. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  const getFilteredCitations = (): Citation[] => {
    return allCitations.filter((citation: Citation) => {
      if (!citation.boost_type) return true;
      
      const citationBoostType = citation.boost_type.toLowerCase();
      const activeTabLower = activeTab.toLowerCase();
      
      return citationBoostType.includes(activeTabLower);
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };
  
  // Calculate total pages based on filtered citations
  const filteredCitations = getFilteredCitations();
  const filteredCount = filteredCitations.length;
  const totalPages = Math.ceil((filteredCount || 0) / ITEMS_PER_PAGE);

  const getPaginatedCitations = () => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredCitations.slice(startIndex, endIndex);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (isCheckingPurchase) {
    return (
      <Card className="w-full mb-6">
        <CardContent className="p-6">
          <div className="flex justify-center items-center h-20">
            <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
            <span>Loading bonus citations...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full mb-6 ${!isPurchased && !isTestMode ? 'bg-blue-50 overflow-hidden' : ''}`}>
      <div className="border-b px-4 sm:px-6 py-3 bg-gray-50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center">
              <Zap className="h-4 w-4 mr-2 text-amber-500" />
              <h3 className="text-lg font-medium">Citations Boost</h3>
            </div>
            {isPurchased && getFilteredCitations().length > 0 && (
              <div className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                Order successfully delivered
              </div>
            )}
          </div>
          {isPurchased && !isLoading && getFilteredCitations().length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={isExporting}
              className="flex items-center gap-2 mt-2 sm:mt-0"
            >
              {isExporting ? (
                <>
                  <div className="size-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Export
                </>
              )}
            </Button>
          )}
        </div>
      </div>
      {isPurchased && (
        <div className="px-4 sm:px-6 pt-4">
          <Tabs 
            value={activeTab}
            onValueChange={(value) => {
              // Set the flag to indicate we're just switching tabs
              isTabSwitching.current = true;
              setActiveTab(value as "localboost" | "superboost");
              // setCurrentPage(1); // This was causing unnecessary API calls
            }}
            className="w-full"
          >
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="localboost">LocalBoost</TabsTrigger>
              <TabsTrigger value="superboost">SuperBoost</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      )}
      <CardContent className="p-6">
        {isPurchased || isTestMode ? (
          <div>
            {isLoading ? (
              <div className="flex justify-center items-center h-20">
                <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
                <span>Loading bonus citations...</span>
              </div>
            ) : getFilteredCitations().length > 0 ? (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>URL</TableHead>
                      <TableHead>Index</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getPaginatedCitations().map((citation, index) => (
                      <TableRow key={citation.id}>
                        <TableCell>
                          <div className="flex items-center">
                            <Link href={citation.url} target="_blank" rel="noopener noreferrer" className="flex items-center text-blue-600 hover:underline">
                              {citation.url}
                              <ExternalLink className="w-3 h-3 ml-1" />
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-green-600">Submitted for Indexing</span>
                        </TableCell>
                        <TableCell>{formatDate(citation.created_at)}</TableCell>
                        <TableCell></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                {/* Pagination */}
                {getFilteredCitations().length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6">
                    <div className="text-sm text-gray-500 text-center sm:text-left">
                      Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredCount)} of {filteredCount} results
                    </div>
                    <div className="flex justify-center sm:justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          setCurrentPage(p => Math.max(1, p - 1));
                        }}
                        disabled={currentPage === 1}
                        className="w-full sm:w-auto"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          setCurrentPage(p => Math.min(totalPages, p + 1));
                        }}
                        disabled={currentPage === totalPages}
                        className="w-full sm:w-auto"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-10 px-6 border rounded-lg bg-slate-50">
                <div className="mb-4 text-4xl">👨‍🍳</div>
                <h4 className="text-xl font-semibold text-slate-700 mb-2">
                  We're cooking up your citations!
                </h4>
                <p className="text-slate-500 text-sm mb-4">
                  We're working on your LocalBoost citations, they will appear here.
                </p>
                <div className="w-full max-w-[280px] mx-auto mt-4 mb-2">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span className="font-medium">Progress</span>
                    <span className="font-medium">Est. 2-3 days</span>
                  </div>
                  <div className="bg-slate-200 rounded-full h-2 dark:bg-slate-700">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: "33%" }}
                      role="progressbar"
                      aria-valuenow={33}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Citation generation progress"
                    ></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="relative p-6">
            <div className="flex flex-col items-center justify-center">
              <h3 className="text-xl font-bold text-blue-800 mb-3">You're missing out on 300 bonus citations for {businessName}!</h3>
              <p className="text-blue-700 mb-4 text-center max-w-md">
                Boost your business with 300 additional citations to rank higher on Google.
              </p>
              <Button 
                onClick={onBoostClick || handleCheckout} 
                disabled={isCheckoutLoading}
                className="bg-blue-600 text-white hover:bg-blue-700 font-semibold shadow-sm px-8 py-2.5"
              >
                {isCheckoutLoading ? (
                  <>
                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Boost Now
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BonusCitations;
