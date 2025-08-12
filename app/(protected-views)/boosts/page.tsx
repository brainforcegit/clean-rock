"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowUpDown, Search, Filter, Calendar, CreditCard, DollarSign, FileText } from "lucide-react";
import { useToast } from "@/components/hooks/use-toast";
import { formatDistanceToNow } from 'date-fns';
import { fetchOneTimePurchases } from "@/lib/server-actions/citations";
import { OneTimePurchase, PaginatedOneTimePurchases } from "./types";

export default function BoostsPage() {
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<OneTimePurchase[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  
  const [filters, setFilters] = useState({
    keyword: '',
    status: 'all',
    sortBy: 'date'
  });
  
  const fetchPurchases = async (params?: any): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await fetchOneTimePurchases(params);
      console.log('One-time purchases data:', data);
      
      const purchasesData = 'results' in data ? data.results : data;
      setPurchases(Array.isArray(purchasesData) ? purchasesData : []);
    } catch (err) {
      console.error('Error fetching one-time purchases:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch one-time purchases'));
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
  
  const updateFilters = (newParams: Partial<typeof filters>) => {
    const updatedFilters = { ...filters, ...newParams };
    setFilters(updatedFilters);
    
    const apiParams: Record<string, string> = {};
    
    if (updatedFilters.keyword) {
      apiParams.keyword = updatedFilters.keyword;
    }
    
    if (updatedFilters.status !== 'all') {
      apiParams.status = updatedFilters.status;
    }
    
    if (updatedFilters.sortBy !== 'date') {
      apiParams.ordering = updatedFilters.sortBy === 'amount' ? 'amount_cents' : 
                          updatedFilters.sortBy === 'name' ? 'product_name' : 'created_at';
    }
    
    fetchPurchases(apiParams);
  };
  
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
    switch (status.toLowerCase()) {
      case 'complete':
        return <Badge className="bg-green-100 text-green-800">Complete</Badge>;
      case 'processing':
        return <Badge className="bg-blue-100 text-blue-800">Processing</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800">Failed</Badge>;
      case 'refunded':
        return <Badge className="bg-amber-100 text-amber-800">Refunded</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">{status}</Badge>;
    }
  };
  
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0A0A0A]">Boosts</h1>
          <p className="text-[#757575]">View your one-time purchase history</p>
        </div>
      </div>
      
      {/* Filters */}
      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Filters</CardTitle>
          <CardDescription>Filter and sort your purchase history</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center relative flex-1">
              <Search className="absolute left-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by product name..."
                className="pl-9"
                value={filters.keyword}
                onChange={(e) => updateFilters({ keyword: e.target.value })}
              />
            </div>
            <Select
              value={filters.status}
              onValueChange={(value) => updateFilters({ status: value })}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <span>{filters.status === 'all' ? 'All Statuses' : filters.status}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="complete">Complete</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filters.sortBy}
              onValueChange={(value) => updateFilters({ sortBy: value })}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <ArrowUpDown className="mr-2 h-4 w-4" />
                <span>Sort By</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date (newest)</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="name">Product Name</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      {/* Purchase List */}
      <Card className="border border-gray-100 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Business</TableHead>
                  <TableHead>Session ID</TableHead>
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
                        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-28 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : purchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No purchases found
                    </TableCell>
                  </TableRow>
                ) : (
                  purchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{purchase.product_name}</TableCell>
                      <TableCell>{formatDate(purchase.created_at)}</TableCell>
                      <TableCell>{formatAmount(purchase.amount_cents)}</TableCell>
                      <TableCell>{getStatusBadge(purchase.status)}</TableCell>
                      <TableCell>{purchase.business_uuid || 'N/A'}</TableCell>
                      <TableCell className="font-mono text-xs">{purchase.stripe_session_id}</TableCell>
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
