// Types for the Citations module

export interface BusinessInNetwork {
  id: number;
  domain: string;
  github_repo?: string;
  cloudflare_project?: string;
  created_at?: string;
}

// Alias for backward compatibility
export type DomainInNetwork = BusinessInNetwork;

export interface SubscriptionStatus {
  plan_type: "FREE" | "CITATIONS_PRO" | "CITATIONS_UNLIMITED" | string;
  plan: "FREE" | "CITATIONS_PRO" | "CITATIONS_UNLIMITED" | string;
  is_active: boolean;
  usage: {
    total_citations: number;
    remaining_citations: number;
    business_citations_used_today: number;
    business_citations_limit_per_day: number;
  };
}

export interface Citation {
  id: string; // UUID format
  business: string | number; // UUID for business or ID if expanded
  location?: string | number; // UUID for location or ID if expanded
  domain?: string | number; // UUID for domain or ID if expanded
  domain_name: string; // Domain name for the citation
  url_path: string;
  domain_url?: string; // Full URL for the citation
  pages_url?: string; // Cloudflare Pages URL
  status: "WAITING" | "PROCESSING" | "PUBLISHED" | "FAILED" | "DEPLOYED" | string;
  test_mode: boolean; // Whether this is a test citation
  retry_count?: number; // Number of retry attempts
  meta?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id?: number;
  uuid?: string;
  business_details?: Record<string, any>;
  status?: string;
  created_at?: string;
}

export interface ActivityLog {
  id: number;
  business: number;
  event_type: string;
  description: string;
  created_at: string;
  metadata?: Record<string, any>;
}

export interface CitationListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Citation[];
}

export interface CitationCreateRequest {
  business: string; // UUID of the business
  test_mode?: boolean;
}

export interface CitationCreateResponse extends Citation {
  // Same as Citation but guaranteed to return all fields
}

// Proper typed enums matching backend OneTimePurchaseProducts
export enum OneTimePurchaseProducts {
  CITATION_INDEXING_PRO = "Citation Indexing Pro",
  CITATION_INDEXING_UNLIMITED = "Citation Indexing Unlimited", 
  CITATION_SUPERBOOST_PRO = "Citation Superboost Pro",
  CITATION_SUPERBOOST_UNLIMITED = "Citation Superboost Unlimited",
  LOCALBOOST_UNLIMITED = "LOCALBOOST_UNLIMITED"
}

// Proper typed statuses matching backend OneTimePurchaseStatus  
export enum OneTimePurchaseStatus {
  PAID = "PAID",
  SERVICE_INCOMPLETE_INDEX_INCOMPLETE = "SERVICE_INCOMPLETE_INDEX_INCOMPLETE",
  SERVICE_COMPLETE_INDEX_INCOMPLETE = "SERVICE_COMPLETE_INDEX_INCOMPLETE", 
  SERVICE_COMPLETE_INDEX_COMPLETE = "SERVICE_COMPLETE_INDEX_COMPLETE"
}

// Helper functions for type-safe checks
export const isLocalBoostProduct = (productName: string): boolean => {
  return productName === OneTimePurchaseProducts.CITATION_INDEXING_PRO ||
         productName === OneTimePurchaseProducts.CITATION_INDEXING_UNLIMITED ||
         productName === OneTimePurchaseProducts.LOCALBOOST_UNLIMITED;
};

export const isSuperBoostProduct = (productName: string): boolean => {
  return productName === OneTimePurchaseProducts.CITATION_SUPERBOOST_PRO ||
         productName === OneTimePurchaseProducts.CITATION_SUPERBOOST_UNLIMITED;
};

/*export interface DeploymentStatus {
  domain: string;
  cloudflare_project?: string;
  citation_id: string;
  deployment_status: "PENDING" | "COMPLETED" | "FAILED";
  url_path: string;
}

export interface DeploymentStatusResponse {
  success: boolean;
  count: number;
  results: DeploymentStatus[];
}*/
