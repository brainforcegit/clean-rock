/**
 * Dynamic Pricing Service - Handles fetching pricing plans from Django BE API
 */

export interface PricingPlan {
  price_id: string;
  url: string; // Stripe checkout URL
  price_nickname: string;
  amount: number; // Price in cents
  currency: string;
  interval: 'month' | 'year';
  product_id: string;
  product_name: 'STARTER' | 'MID' | 'ENTERPRISE';
}

export interface CurrentPlan {
  price_id: string;
  price_nickname: string;
  amount: number;
  currency: string;
  interval: string;
  status: string;
}

export interface V2SubscriptionResponse {
  current_plan: CurrentPlan;
  plan_change_url: string | null;
  checkout_urls: PricingPlan[];
}

export interface ProcessedPlan {
  productName: string; // Dynamic product name from BE
  displayName: string;
  description: string;
  features: string[];
  monthly: {
    amount: number;
    priceId: string;
    checkoutUrl: string;
    currency: string;
  } | null;
  yearly: {
    amount: number;
    priceId: string;
    checkoutUrl: string;
    currency: string;
    savings?: string | null;
  } | null;
  isPopular: boolean;
}

class DynamicPricingService {
  private baseUrl: string;
  private authToken: string | null = null;

  constructor() {
    // Use the same environment variable as AuthContext for consistency
    this.baseUrl = process.env.NEXT_PUBLIC_BUILDFAST_API_URL || (
      process.env.NODE_ENV === 'production'
        ? 'https://buildfastlabs.com'  // Production BuildFast server
        : 'http://localhost:8000'      // Local development
    );
  }

  /**
   * Set JWT authentication token
   */
  setAuthToken(token: string) {
    this.authToken = token;
  }

  /**
   * Get authentication headers
   */
  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    return headers;
  }

  /**
   * Fetch raw pricing data from Django BE
   */
  async fetchRawPricingData(): Promise<V2SubscriptionResponse> {
    const response = await fetch(`${this.baseUrl}/articles/api/v2/subscriptions/status/`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch subscription status: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  }

  /**
   * Get hardcoded feature mapping for each plan
   */
  private getFeatures(productName: string): string[] {
    const features: Record<string, string[]> = {
      'STARTER': [
        '10,000 RankTracker credits',
        '1 business profile',
        'Unlimited citations',
        'All AI search platforms',
        'Weekly reporting',
        'Email support'
      ],
      'MID': [
        '50,000 ALL credits',
        'Unlimited business profiles',
        'Unlimited citations',
        'All AI search platforms',
        'Daily reporting',
        'Priority support',
        'Advanced analytics'
      ],
      'ENTERPRISE': [
        '200,000 ALL credits',
        'Unlimited business profiles',
        'Unlimited citations',
        '5 free LocalBoost campaigns',
        'All AI search platforms',
        'Real-time reporting',
        'Dedicated support',
        'Advanced analytics',
        'White-label reporting'
      ]
    };

    return features[productName] || [
      'Dynamic features based on your plan',
      'Contact support for full feature list'
    ];
  }

  /**
   * Get display name for each plan - using BE names with proper capitalization
   */
  private getDisplayName(productName: string): string {
    const displayNames: Record<string, string> = {
      'STARTER': 'Starter',
      'MID': 'Mid',
      'ENTERPRISE': 'Enterprise'
    };

    // For known plans, use display name; for unknown, capitalize first letter
    return displayNames[productName] || productName.charAt(0).toUpperCase() + productName.slice(1).toLowerCase();
  }

  /**
   * Get description for each plan
   */
  private getDescription(productName: string): string {
    const descriptions: Record<string, string> = {
      'STARTER': 'Perfect for getting started with AI rankings',
      'MID': 'Ideal for growing agencies and businesses',
      'ENTERPRISE': 'For large agencies and enterprises'
    };

    return descriptions[productName] || 'Advanced AI ranking tracking plan';
  }

  /**
   * Calculate savings percentage for yearly plans
   */
  private calculateSavings(monthlyAmount: number, yearlyAmount: number): string | null {
    if (!monthlyAmount || !yearlyAmount) return null;

    const monthlyTotal = monthlyAmount * 12;
    const savings = monthlyTotal - yearlyAmount;
    const savingsPercent = Math.round((savings / monthlyTotal) * 100);

    if (savingsPercent > 0) {
      return `Save ${savingsPercent}%`;
    }

    return null;
  }

  /**
   * Determine if a plan should be marked as popular
   */
  private shouldMarkAsPopular(productName: string, currentPlanStatus: string): boolean {
    // Simple logic: mark the next tier up as popular
    if (currentPlanStatus === 'FREE' && productName === 'STARTER') return true;
    if (currentPlanStatus === 'STARTER' && productName === 'MID') return true;
    if (currentPlanStatus === 'MID' && productName === 'ENTERPRISE') return true;

    return false;
  }

  /**
   * Process raw pricing data into organized plans
   */
  async getProcessedPlans(): Promise<ProcessedPlan[]> {
    const rawData = await this.fetchRawPricingData();

    // Group plans by product name
    const plansByProduct: Record<string, PricingPlan[]> = {};

    rawData.checkout_urls.forEach(plan => {
      if (!plansByProduct[plan.product_name]) {
        plansByProduct[plan.product_name] = [];
      }
      plansByProduct[plan.product_name].push(plan);
    });

    // Process each product into structured format
    const processedPlans: ProcessedPlan[] = [];

    Object.entries(plansByProduct).forEach(([productName, plans]) => {
      // Process ANY product name returned by BE - no hardcoded filtering
      const monthlyPlan = plans.find(p => p.interval === 'month');
      const yearlyPlan = plans.find(p => p.interval === 'year');

      const processedPlan: ProcessedPlan = {
        productName: productName, // Use whatever BE returns
        displayName: this.getDisplayName(productName), // Simple capitalization
        description: this.getDescription(productName), // Generic or BE-specific
        features: this.getFeatures(productName), // Fallback to generic features
        monthly: monthlyPlan ? {
          amount: monthlyPlan.amount,
          priceId: monthlyPlan.price_id,
          checkoutUrl: monthlyPlan.url,
          currency: monthlyPlan.currency
        } : null,
        yearly: yearlyPlan ? {
          amount: yearlyPlan.amount,
          priceId: yearlyPlan.price_id,
          checkoutUrl: yearlyPlan.url,
          currency: yearlyPlan.currency,
          savings: this.calculateSavings(monthlyPlan?.amount || 0, yearlyPlan.amount)
        } : null,
        isPopular: this.shouldMarkAsPopular(productName, rawData.current_plan.status)
      };

      processedPlans.push(processedPlan);
    });

    // Sort plans by amount (lowest to highest)
    return processedPlans.sort((a, b) => {
      const aAmount = a.monthly?.amount || a.yearly?.amount || 0;
      const bAmount = b.monthly?.amount || b.yearly?.amount || 0;
      return aAmount - bAmount;
    });
  }

  /**
   * Format price for display
   */
  formatPrice(amount: number, currency: string = 'usd'): string {
    const dollars = amount / 100;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(dollars);
  }

  /**
   * Process checkout by redirecting to Stripe checkout URL
   */
  async processCheckout(checkoutUrl: string): Promise<void> {
    // Redirect to Stripe checkout
    window.location.href = checkoutUrl;
  }

      /**
       * Get plan display name - using BE names directly for simplicity
       */
      getPlanDisplayName(productName: string): string {
        // Use BE names directly with proper formatting
        const nameMapping: Record<string, string> = {
          'STARTER': 'Starter',
          'MID': 'Mid',
          'ENTERPRISE': 'Enterprise',
        };

        return nameMapping[productName] || productName;
      }
}

// Export singleton instance
export const dynamicPricingService = new DynamicPricingService();
