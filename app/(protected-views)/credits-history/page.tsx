"use client";

import { useState, useEffect } from "react";
import { ApiService } from "@/lib/api/generated";
import { CreditLog } from "@/lib/api/generated";
import { Pagination } from "@/components/ui/pagination";
import { Card, CardContent } from "@/components/ui/card";
import { Coins, ArrowUpRight, ArrowDownRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import Link from "next/link";
import { getApiErrorMessage } from "@/lib/api";

const ITEMS_PER_PAGE = 10;

export default function CreditsHistoryPage() {
  const { toast } = useToast();
  const [creditLogs, setCreditLogs] = useState<CreditLog[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCreditLogs();
  }, [currentPage]);

  const fetchCreditLogs = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await ApiService.apiCreditLogsList(
        "-timestamp", // Order by most recent first
        currentPage,
        ITEMS_PER_PAGE
      );
      
      setCreditLogs(response.results || []);
      setTotalCount(response.count || 0);
    } catch (error) {
      console.error("Error fetching credit logs:", error);
      const errorMessage = getApiErrorMessage(error);
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="container py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="gap-1">
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Coins className="h-6 w-6 text-blue-500" />
            Credits History
          </h1>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : error ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-medium text-red-600">Error loading credit history</h3>
            <p className="text-gray-500 mt-2">
              {error}
            </p>
            <Button 
              onClick={fetchCreditLogs} 
              variant="outline" 
              className="mt-4"
            >
              Try Again
            </Button>
          </div>
        ) : creditLogs.length > 0 ? (
          <>
            <div className="grid gap-3">
              {creditLogs.map((log) => (
                <Card key={log.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {log.change > 0 ? (
                          <div className="bg-green-100 p-2 rounded-full">
                            <ArrowUpRight className="h-5 w-5 text-green-600" />
                          </div>
                        ) : (
                          <div className="bg-red-100 p-2 rounded-full">
                            <ArrowDownRight className="h-5 w-5 text-red-600" />
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-lg">
                            {log.change > 0 ? "+" : ""}{log.change} credits
                          </div>
                          <div className="text-sm text-gray-500">
                            {log.reason || "Credit adjustment"}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          Balance: {log.balance_after}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatDate(log.timestamp)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {totalPages > 1 && (
              <div className="flex justify-center mt-6">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  hasNextPage={currentPage < totalPages}
                  hasPreviousPage={currentPage > 1}
                />
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <Coins className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No credit history found</h3>
            <p className="text-gray-500 mt-2">
              Your credit transactions will appear here when you start using the platform.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
