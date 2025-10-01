"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../../components/ui/table";
import { Download, FileText, Loader2, Package } from "lucide-react";
import { InvoiceService, type Invoice } from "../../../lib/api/invoice-service";
import { toast } from "sonner";

export function InvoiceList() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | undefined>();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchInvoices();

    // Cleanup timeout on unmount
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const fetchInvoices = async (cursor?: string) => {
    try {
      const response = await InvoiceService.listInvoices({
        limit: 50,
        starting_after: cursor,
      });

      if (cursor) {
        setInvoices(prev => [...prev, ...response.invoices]);
      } else {
        setInvoices(response.invoices);
      }

      setHasMore(response.has_more);
      setNextCursor(response.next_cursor);
    } catch (error) {
      toast.error('Failed to load invoices');
      console.error('Failed to load invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadInvoice = async (invoice: Invoice) => {
    setDownloadingInvoice(invoice.id);
    try {
      // Download invoice with proper authentication
      const blob = await InvoiceService.downloadInvoice(invoice.id);

      // Create download link from blob
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice_${invoice.number || invoice.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Cleanup
      timeoutRef.current = setTimeout(() => {
        window.URL.revokeObjectURL(url);
        setDownloadingInvoice(null);
      }, 100);

      toast.success('Invoice downloaded successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to download invoice');
      setDownloadingInvoice(null);
    }
  };

  const downloadAllInvoices = async () => {
    setDownloadingAll(true);
    try {
      toast.info('Preparing download. This may take a moment...');

      // Download all invoices with proper authentication
      const blob = await InvoiceService.downloadAllInvoices();

      // Create download link from blob
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoices_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Cleanup
      timeoutRef.current = setTimeout(() => {
        window.URL.revokeObjectURL(url);
        setDownloadingAll(false);
      }, 100);

      toast.success('All invoices downloaded successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to download invoices');
      setDownloadingAll(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; label: string }> = {
      paid: { variant: "default", label: "Paid" },
      open: { variant: "secondary", label: "Open" },
      void: { variant: "outline", label: "Void" },
      uncollectible: { variant: "destructive", label: "Uncollectible" },
    };

    const { variant, label } = variants[status] || { variant: "outline", label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg sm:text-xl">Invoice History</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              View and download your past invoices
            </CardDescription>
          </div>
          {invoices.length > 0 && (
            <Button
              onClick={downloadAllInvoices}
              disabled={downloadingAll}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
            >
              {downloadingAll ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Package className="mr-2 h-4 w-4" />
                  Download All
                </>
              )}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[150px]">Invoice</TableHead>
                <TableHead className="min-w-[100px]">Date</TableHead>
                <TableHead className="min-w-[100px]">Amount</TableHead>
                <TableHead className="min-w-[80px]">Status</TableHead>
                <TableHead className="text-right min-w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No invoices found
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <FileText className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
                        <span className="truncate">{invoice.number || invoice.id}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs sm:text-sm">{new Date(invoice.date * 1000).toLocaleDateString()}</TableCell>
                    <TableCell className="text-xs sm:text-sm whitespace-nowrap">{formatAmount(invoice.amount_paid || invoice.amount_due, invoice.currency)}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => downloadInvoice(invoice)}
                        disabled={downloadingInvoice === invoice.id}
                        className="h-8 w-8 p-0"
                      >
                        {downloadingInvoice === invoice.id ? (
                          <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {hasMore && (
          <div className="mt-4 text-center">
            <Button
              onClick={() => fetchInvoices(nextCursor)}
              variant="outline"
              size="sm"
            >
              Load More
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}