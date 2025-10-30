// Invoice service for fetching and managing invoices from Convex/Stripe
// Migrated from Django backend to Convex-native Stripe API

export interface Invoice {
  id: string;
  number: string;
  date: number;
  due_date: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  status: string;
  pdf_url: string;
  hosted_url: string;
  description?: string;
  period_start?: number;
  period_end?: number;
}

export interface InvoiceListResponse {
  invoices: Invoice[];
  has_more: boolean;
  total: number;
  next_cursor?: string;
}

export interface InvoiceDetail extends Invoice {
  line_items: Array<{
    description: string;
    amount: number;
    quantity: number;
    currency: string;
  }>;
}

export class InvoiceService {
  /**
   * Get Convex HTTP actions URL
   */
  static getConvexUrl(): string {
    const deploymentUrl = process.env.NEXT_PUBLIC_CONVEX_URL || 'https://proper-chicken-113.convex.cloud';
    // Convert .convex.cloud to .convex.site for HTTP actions
    return deploymentUrl.replace('.convex.cloud', '.convex.site');
  }

  /**
   * Get user email from context (passed from components)
   */
  static getUserEmail(): string | null {
    // This will be passed from the component that uses this service
    return null;
  }

  /**
   * List all invoices for the authenticated user
   */
  static async listInvoices(
    email: string,
    params?: {
      limit?: number;
      starting_after?: string;
    }
  ): Promise<InvoiceListResponse> {
    const convexUrl = this.getConvexUrl();

    const queryParams = new URLSearchParams();
    queryParams.append('email', email);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.starting_after) queryParams.append('starting_after', params.starting_after);

    const url = `${convexUrl}/stripe/listInvoices?${queryParams.toString()}`;

    console.log('[InvoiceService] Fetching invoices from:', url);
    console.log('[InvoiceService] Email:', email);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('[InvoiceService] Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }));
        console.error('[InvoiceService] Error response:', errorData);
        throw new Error(errorData.error || `Failed to fetch invoices: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('[InvoiceService] Success! Received', data.invoices?.length, 'invoices');
      return data;
    } catch (error) {
      console.error('[InvoiceService] Fetch failed:', error);
      console.error('[InvoiceService] Error details:', {
        message: error instanceof Error ? error.message : String(error),
        name: error instanceof Error ? error.name : 'Unknown',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  /**
   * Get details for a specific invoice
   * Note: Currently returns same data as list. Could be enhanced to fetch line items from Stripe.
   */
  static async getInvoice(email: string, invoiceId: string): Promise<InvoiceDetail> {
    // For now, fetch from list and filter
    const response = await this.listInvoices(email, { limit: 100 });
    const invoice = response.invoices.find(inv => inv.id === invoiceId);

    if (!invoice) {
      throw new Error(`Invoice ${invoiceId} not found`);
    }

    // Return with empty line_items for now (could enhance with Stripe API call)
    return {
      ...invoice,
      line_items: [],
    };
  }

  /**
   * Download a specific invoice PDF
   * Opens the hosted invoice URL from Stripe
   */
  static async downloadInvoice(invoiceId: string, pdfUrl: string): Promise<void> {
    // Stripe provides direct PDF URLs, just open in new tab
    if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    } else {
      throw new Error('PDF URL not available for this invoice');
    }
  }

  /**
   * Download all invoices
   * Note: This opens each invoice PDF in Stripe's hosted page
   * For bulk download, would need server-side ZIP generation
   */
  static async downloadAllInvoices(invoices: Invoice[]): Promise<void> {
    // Open hosted invoice URLs for each invoice
    for (const invoice of invoices) {
      if (invoice.hosted_url) {
        window.open(invoice.hosted_url, '_blank');
        // Add delay to avoid popup blockers
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }
}