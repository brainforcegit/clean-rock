"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import { formatDistanceToNow } from 'date-fns';
import { fetchOneTimePurchases } from "@/lib/server-actions/citations";
import { OneTimePurchase } from "@/app/(protected-views)/boosts/types";
import { BoostModal } from "@/components/ui/BoostModal";
import { createCheckoutSession } from "@/lib/server-actions/checkout";
import { isSuperBoostProduct } from "../types";

export default function LocalBoostHistory() {
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<OneTimePurchase[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState<boolean>(false);
  const [selectedBusiness, setSelectedBusiness] = useState<string | null>(null);
  
  const fetchPurchases = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Fetching one-time purchases');
      const data = await fetchOneTimePurchases();
      console.log('Local Boost History data:', data);
      
      if (Array.isArray(data)) {
        setPurchases(data);
      } else if (data && 'results' in data && Array.isArray(data.results)) {
        setPurchases(data.results);
      } else {
        console.warn('Unexpected data format:', data);
        setPurchases([]);
      }
    } catch (err) {
      console.error('Error fetching Local Boost History:', err);
      if (err instanceof Error) {
        console.error('Error message:', err.message);
        console.error('Error stack:', err.stack);
      }
      setError(err instanceof Error ? err : new Error('Failed to fetch Local Boost History'));
      
      if (!(err instanceof Error && err.message.includes('500'))) {
        toast({
          title: "Error loading boost history",
          description: err instanceof Error ? err.message : 'An unknown error occurred',
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    fetchPurchases();
  }, []);
  
  const formatAmount = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return formatDistanceToNow(date, { addSuffix: true });
  };
  
  const getStatusBadge = (status: string) => {
    console.log('Status value:', status);
    
    if (status === 'Service complete') {
      return (
        <Badge variant="outline" className="bg-green-50 text-green-600 hover:bg-green-50 hover:text-green-600">
          {status}
        </Badge>
      );
    } else if (status.toLowerCase() === 'processing' || status.toLowerCase() === 'in progress') {
      return (
        <Badge variant="outline" className="bg-yellow-50 text-yellow-600 hover:bg-yellow-50 hover:text-yellow-600">
          {status}
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline" className="bg-gray-100 text-gray-800">
          {status || 'Unknown'}
        </Badge>
      );
    }
  };
  
  const handleSuperBoostClick = (businessUuid: string) => {
    setSelectedBusiness(businessUuid);
    setIsBoostModalOpen(true);
  };
  
  const handleCheckout = async (details: { purchase_type: "localboost" | "superboost" }) => {
    if (!selectedBusiness) return;
    
    try {
      if (details.purchase_type === "localboost") {
        try {
          const { tryActivateFreeLocalBoost } = await import('@/lib/server-actions/citations');
          const result = await tryActivateFreeLocalBoost(selectedBusiness);
          
          if (result.success && result.activated) {
            console.log(`Free LocalBoost activated successfully.`);
            return;
          }
        } catch (error) {
          console.error('Error checking free LocalBoost eligibility:', error);
        }
      }
      
      console.log(`Initiating checkout for business: ${selectedBusiness}`);
      const response = await createCheckoutSession({
        businessId: selectedBusiness,
        purchaseType: details.purchase_type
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
        title: "Checkout Failed",
        description: err.message || 'Failed to initiate checkout. Please try again.',
        variant: "destructive"
      });
    } finally {
      setIsBoostModalOpen(false);
    }
  };
  
  return (
    <div className="mt-8 mb-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0A0A0A]">Boost History</h2>
          <p className="text-[#757575]">View your boost service status and history.</p>
        </div>
      </div>
      
      {/* Purchase List */}
      <Card className="border border-gray-100 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>View</TableHead>
                  <TableHead>Activate more links</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array(5).fill(0).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell className="py-4">
                        <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <div className="text-center">
                        <p>Unable to load boost history at this time.</p>
                        <p className="text-sm text-gray-500">Please try again later.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : purchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No boost history found
                    </TableCell>
                  </TableRow>
                ) : (
                  purchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">
                        {purchase.formatted_product_name}
                      </TableCell>
                      <TableCell>{getStatusBadge(purchase.display_status || '')}</TableCell>
                      <TableCell>{formatDate(purchase.created_at)}</TableCell>
                      <TableCell>
                        {purchase.business_uuid ? (
                          <a 
                            href={`/citations/business/${purchase.business_uuid}`}
                            className="text-blue-600 hover:underline"
                          >
                            View Business
                          </a>
                        ) : (
                          'N/A'
                        )}
                      </TableCell>
                      <TableCell>
                        {purchase.business_uuid && 
                         !isSuperBoostProduct(purchase.product_name || '') && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-blue-600 border-blue-600 hover:bg-blue-50"
                            onClick={() => handleSuperBoostClick(purchase.business_uuid!)}
                          >
                            Try SuperBoost
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Boost Modal */}
      <BoostModal
        isOpen={isBoostModalOpen}
        onClose={() => setIsBoostModalOpen(false)}
        onConfirm={handleCheckout}
        showLocalBoostTab={false}
      />
    </div>
  );
}
