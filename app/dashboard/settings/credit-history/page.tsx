"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useCurrentConvexUser } from "../../../hooks/useCurrentConvexUser";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  Receipt,
  TrendingDown,
  TrendingUp,
  ChevronLeft,
  Filter,
  X
} from "lucide-react";
import Link from "next/link";

export default function CreditHistoryPage() {
  const convexUser = useCurrentConvexUser();
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<string | undefined>();
  const [operationFilter, setOperationFilter] = useState<string | undefined>();
  const [cursor, setCursor] = useState<number | undefined>();

  // Fetch credit history
  const history = useQuery(
    api.creditLedger.getCreditHistory,
    convexUser?._id
      ? {
          userId: convexUser._id,
          transactionType: transactionTypeFilter as any,
          operation: operationFilter,
          cursor,
        }
      : "skip"
  );

  // Fetch available operation types for filter
  const operationTypes = useQuery(
    api.creditLedger.getOperationTypes,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  // Fetch summary statistics
  const summary = useQuery(
    api.creditLedger.getCreditSummary,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  if (!convexUser) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Please log in to view your credit history.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleLoadMore = () => {
    if (history?.nextCursor) {
      setCursor(history.nextCursor);
    }
  };

  const clearFilters = () => {
    setTransactionTypeFilter(undefined);
    setOperationFilter(undefined);
    setCursor(undefined);
  };

  const hasActiveFilters = transactionTypeFilter || operationFilter;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link href="/dashboard/settings">
              <Button variant="ghost" size="sm" className="gap-1 -ml-2">
                <ChevronLeft className="h-4 w-4" />
                Back to Settings
              </Button>
            </Link>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Receipt className="h-7 w-7 md:h-8 md:w-8" />
            Credit History
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            View your complete credit transaction history
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Charged</CardDescription>
              <CardTitle className="text-2xl flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-red-500" />
                {summary.totalCharges.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Credits consumed across all operations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Refunded</CardDescription>
              <CardTitle className="text-2xl flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-500" />
                {summary.totalRefunds.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Credits refunded from failed operations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Net Usage</CardDescription>
              <CardTitle className="text-2xl">
                {summary.netUsage.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Total charges minus refunds
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              <CardTitle className="text-lg">Filters</CardTitle>
            </div>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="gap-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-1.5 block">
              Transaction Type
            </label>
            <Select
              value={transactionTypeFilter}
              onValueChange={(value) => {
                setTransactionTypeFilter(value === "all" ? undefined : value);
                setCursor(undefined);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="charge">Charges</SelectItem>
                <SelectItem value="refund">Refunds</SelectItem>
                <SelectItem value="purchase">Purchases</SelectItem>
                <SelectItem value="subscription_renewal">Renewals</SelectItem>
                <SelectItem value="bonus">Bonuses</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-1.5 block">
              Operation
            </label>
            <Select
              value={operationFilter}
              onValueChange={(value) => {
                setOperationFilter(value === "all" ? undefined : value);
                setCursor(undefined);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All operations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All operations</SelectItem>
                {operationTypes?.map((op) => (
                  <SelectItem key={op} value={op}>
                    {op.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Transaction History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>
            {history?.transactions.length || 0} transactions shown
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!history ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading transactions...
            </div>
          ) : history.transactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No transactions found
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Balance After</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.transactions.map((transaction) => (
                      <TableRow key={transaction._id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(transaction.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </TableCell>
                        <TableCell>
                          <div className="max-w-md">
                            <p className="font-medium">{transaction.description}</p>
                            {transaction.operation && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {transaction.operation.replace(/_/g, " ")}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              transaction.transactionType === "charge"
                                ? "destructive"
                                : transaction.transactionType === "refund"
                                ? "secondary"
                                : "default"
                            }
                          >
                            {transaction.transactionType}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          <span
                            className={
                              transaction.amount < 0
                                ? "text-red-600 dark:text-red-400"
                                : "text-green-600 dark:text-green-400"
                            }
                          >
                            {transaction.amount > 0 ? "+" : ""}
                            {transaction.amount.toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground">
                          {transaction.balanceAfter.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Load More Button */}
              {history.hasMore && (
                <div className="mt-4 text-center">
                  <Button
                    variant="outline"
                    onClick={handleLoadMore}
                    disabled={!history.hasMore}
                  >
                    Load More
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Top Operations Card */}
      {summary && summary.topOperations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Top Operations</CardTitle>
            <CardDescription>
              Your most credit-intensive operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.topOperations.map((op, index) => (
                <div
                  key={op.operation}
                  className="flex items-center justify-between p-3 rounded-lg border"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-medium">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">
                        {op.operation.replace(/_/g, " ")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {op.count} transaction{op.count !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-medium">
                      {op.total.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground">credits</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
