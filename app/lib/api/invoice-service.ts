// Invoice service for fetching and managing invoices from Django backend
// Adapted from localrank-new implementation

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
   * Get base URL from environment
   */
  static getBaseUrl(): string {
    return process.env.NEXT_PUBLIC_BUILDFAST_API_URL || 'https://buildfastlabs.com';
  }

  /**
   * Get auth token from localStorage
   */
  static async getAuthToken(): Promise<string> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
    if (!token) {
      throw new Error('Authentication required');
    }
    return token;
  }

  /**
   * List all invoices for the authenticated user
   */
  static async listInvoices(params?: {
    limit?: number;
    starting_after?: string;
  }): Promise<InvoiceListResponse> {
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();

    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.starting_after) queryParams.append('starting_after', params.starting_after);

    const url = `${baseUrl}/subscriptions/api/invoices/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch invoices: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get details for a specific invoice
   */
  static async getInvoice(invoiceId: string): Promise<InvoiceDetail> {
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();
    const url = `${baseUrl}/subscriptions/api/invoices/${invoiceId}/`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch invoice: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Download a specific invoice PDF
   */
  static async downloadInvoice(invoiceId: string): Promise<Blob> {
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();
    const url = `${baseUrl}/subscriptions/api/invoices/${invoiceId}/download/`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to download invoice: ${response.statusText}`);
    }

    return response.blob();
  }

  /**
   * Download all invoices as a ZIP file
   */
  static async downloadAllInvoices(): Promise<Blob> {
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();
    const url = `${baseUrl}/subscriptions/api/invoices/download-all/`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to download invoices: ${response.statusText}`);
    }

    return response.blob();
  }
}