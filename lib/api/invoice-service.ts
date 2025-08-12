// TODO: Remove this file once invoice endpoints are generated in SubscriptionsService
// This is a temporary implementation until the backend endpoints are available in the generated API

import { CancelablePromise } from "./generated/core/CancelablePromise";
import { OpenAPI } from "./client-config";
import { request as __request } from "./generated/core/request";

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
   * Get auth token from OpenAPI config
   */
  static async getAuthToken(): Promise<string> {
    // Get token from OpenAPI config or auth context
    if (typeof OpenAPI.TOKEN === 'function') {
      return await OpenAPI.TOKEN({} as any);
    }
    return OpenAPI.TOKEN as string || '';
  }
  /**
   * List all invoices for the authenticated user
   */
  static listInvoices(params?: {
    limit?: number;
    starting_after?: string;
  }): CancelablePromise<InvoiceListResponse> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.starting_after) queryParams.append('starting_after', params.starting_after);
    
    return __request(OpenAPI, {
      method: 'GET',
      url: `/subscriptions/api/invoices/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
    });
  }

  /**
   * Get details for a specific invoice
   */
  static getInvoice(invoiceId: string): CancelablePromise<InvoiceDetail> {
    return __request(OpenAPI, {
      method: 'GET',
      url: `/subscriptions/api/invoices/${invoiceId}/`,
    });
  }

  /**
   * Download a specific invoice PDF
   */
  static async downloadInvoice(invoiceId: string): Promise<Blob> {
    const token = await this.getAuthToken();
    const baseUrl = OpenAPI.BASE || '';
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
    const baseUrl = OpenAPI.BASE || '';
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