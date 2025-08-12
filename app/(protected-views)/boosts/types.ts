/**
 * Types for the OneTimePurchase model
 */

export interface OneTimePurchase {
  id: number;
  product_name: string;
  formatted_product_name: string;
  amount_cents: number;
  stripe_session_id: string;
  stripe_payment_intent: string;
  meta: {
    business_uuid?: string;
    [key: string]: any;
  };
  status: string;
  display_status?: string;
  created_at: string;
  updated_at: string;
  business_uuid?: string | null;
}

export interface PaginatedOneTimePurchases {
  count: number;
  next: string | null;
  previous: string | null;
  results: OneTimePurchase[];
}

export type OneTimePurchaseStatus = 'complete' | 'processing' | 'failed' | 'refunded';
