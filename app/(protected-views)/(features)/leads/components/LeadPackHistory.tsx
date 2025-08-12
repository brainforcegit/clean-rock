"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import { formatDistanceToNow } from 'date-fns';
import { Receipt, Package, ShoppingCart } from "lucide-react";
import { fetchOneTimePurchases } from "@/lib/server-actions/citations";
import { OneTimePurchase } from "@/app/(protected-views)/boosts/types";
import Link from "next/link";

export default function LeadPackHistory() {
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<OneTimePurchase[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const leadPackServices = [
    'custom-leads',
    'Commercial Cleaning Companies',
    'HVAC Companies',
    'Plumbing Companies',
    'Electrical Companies',
    'Roofing Companies',
    'Landscaping Companies',
    'Auto Repair Shops',
    'Dental Practices',
    'Law Firms',
    'Real Estate Agents',
    'Insurance Agencies',
    'Accounting Firms',
    'Medical Practices',
    'Veterinary Clinics',
    'Home Security Companies',
    'Sign Companies',
    'Junk Removal',
    'Car Detailing',
    'Auto Body / Collision Repair',
    'Transmission Shops',
    'Towing Companies',
    'Windshield / Auto Glass Repair',
    'Senior Home Care Services',
    'Solar Panel Installers',
    'Custom Home Builders',
    'Wedding Venues',
    'Funeral Homes',
    'Martial Arts / Niche Gyms'
  ];

  const isLeadPackPurchase = (purchase: OneTimePurchase): boolean => {
    const productName = purchase.product_name?.toLowerCase() || '';
    const formattedName = purchase.formatted_product_name?.toLowerCase() || '';
    
    return leadPackServices.some(service => 
      productName.includes(service.toLowerCase()) || 
      formattedName.includes(service.toLowerCase())
    ) || productName.includes('lead') || formattedName.includes('lead');
  };

  const fetchPurchases = async (params?: any): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await fetchOneTimePurchases(params);
      console.log('Lead pack purchases data:', data);
      
      const purchasesData = 'results' in data ? data.results : data;
      const allPurchases = Array.isArray(purchasesData) ? purchasesData : [];
      
      const leadPackPurchases = allPurchases.filter(isLeadPackPurchase);
      setPurchases(leadPackPurchases);
    } catch (err) {
      console.error('Error fetching lead pack purchases:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch lead pack purchases'));
      toast({
        title: "Error loading purchases",
        description: err instanceof Error ? err.message : 'An unknown error occurred',
        variant: "destructive",
      });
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

  const getStatusBadge = (status: string, displayStatus?: string) => {
    const statusText = displayStatus || status;
    switch (status.toLowerCase()) {
      case 'complete':
        return <Badge className="bg-green-100 text-green-800">Service Complete</Badge>;
      case 'processing':
        return <Badge className="bg-blue-100 text-blue-800">Processing</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800">Failed</Badge>;
      case 'refunded':
        return <Badge className="bg-amber-100 text-amber-800">Refunded</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">{statusText}</Badge>;
    }
  };

  const getServiceName = (purchase: OneTimePurchase): string => {
    const productName = purchase.formatted_product_name || purchase.product_name || '';
    
    const matchingService = leadPackServices.find(service => 
      productName.toLowerCase().includes(service.toLowerCase())
    );
    
    return matchingService || productName;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      <Card className="border border-gray-100 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Order ID</TableHead>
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
                        <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-28 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : purchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <p className="text-gray-500">No lead pack purchases found</p>
                        <div className="flex gap-4">
                          <Button asChild>
                            <Link href="/leads/packs" className="flex items-center gap-2">
                              <Package className="h-4 w-4" />
                              Browse Lead Packs
                            </Link>
                          </Button>
                          <Button asChild variant="outline">
                            <Link href="/leads/custom" className="flex items-center gap-2">
                              <ShoppingCart className="h-4 w-4" />
                              Custom Lead Pack
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  purchases.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">
                        {getServiceName(purchase)}
                      </TableCell>
                      <TableCell>{formatDate(purchase.created_at)}</TableCell>
                      <TableCell>{formatAmount(purchase.amount_cents)}</TableCell>
                      <TableCell>{getStatusBadge(purchase.status, purchase.display_status)}</TableCell>
                      <TableCell className="font-mono text-xs">{purchase.id}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
