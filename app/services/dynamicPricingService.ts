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
  product_name: string; // Dynamic from backend
  display_name: string; // Dynamic from backend
  description: string; // Dynamic from backend  
  features: string[]; // Dynamic from backend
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
  displayName: string; // Dynamic from BE
  description: string; // Dynamic from BE
  monthly: {
    amount: number;
    priceId: string;
    checkoutUrl: string;
    currency: string;
    features: string[]; // Monthly-specific features
  } | null;
  yearly: {
    amount: number;
    priceId: string;
    checkoutUrl: string;
    currency: string;
    savings?: string | null;
    features: string[]; // Yearly-specific features
  } | null;
  isPopular: boolean;
}

class DynamicPricingService {
  private convexUrl: string;
  private userEmail: string | null = null;

  constructor() {
    const deploymentUrl = process.env.NEXT_PUBLIC_CONVEX_URL || 'https://brave-chinchilla-40.convex.cloud';
    // Convert .convex.cloud to .convex.site for HTTP actions
    this.convexUrl = deploymentUrl.replace('.convex.cloud', '.convex.site');
  }

  /**
   * Set JWT authentication token (kept for compatibility, but not used with Convex)
   */
  setAuthToken(token: string) {
    // No-op: Convex doesn't use JWT tokens
  }

  /**
   * Set user email for pricing requests
   */
  setUserEmail(email: string) {
    this.userEmail = email;
  }

  /**
   * Fetch raw pricing data from Convex
   */
  async fetchRawPricingData(): Promise<V2SubscriptionResponse> {
    const email = this.userEmail;

    if (!email) {
      throw new Error("User email not set. Call setUserEmail first.");
    }

    // Call Convex HTTP action
    const response = await fetch(`${this.convexUrl}/stripe/plans`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch subscription status: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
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
    // V2 plan names are title case: Starter, Growth, Scale, Enterprise
    if (currentPlanStatus === 'FREE' && productName === 'Starter') return true;
    if (currentPlanStatus === 'Starter' && productName === 'Growth') return true;
    if (currentPlanStatus === 'Growth' && productName === 'Scale') return true;
    if (currentPlanStatus === 'Scale' && productName === 'Enterprise') return true;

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

    Object.entries(plansByProduct).forEach(([_, plans]) => {
      // Process ANY product name returned by BE - no hardcoded filtering
      const monthlyPlan = plans.find(p => p.interval === 'month');
      const yearlyPlan = plans.find(p => p.interval === 'year');

      // Use the first plan to get the backend-provided data (monthly or yearly, doesn't matter)
      const planWithData = monthlyPlan || yearlyPlan;
      if (!planWithData) return; // Skip if no plans found

      const processedPlan: ProcessedPlan = {
        productName: planWithData.product_name, // From BE
        displayName: planWithData.display_name, // From BE  
        description: planWithData.description, // From BE
        monthly: monthlyPlan ? {
          amount: monthlyPlan.amount,
          priceId: monthlyPlan.price_id,
          checkoutUrl: monthlyPlan.url,
          currency: monthlyPlan.currency,
          features: monthlyPlan.features // Monthly-specific features
        } : null,
        yearly: yearlyPlan ? {
          amount: yearlyPlan.amount,
          priceId: yearlyPlan.price_id,
          checkoutUrl: yearlyPlan.url,
          currency: yearlyPlan.currency,
          savings: this.calculateSavings(monthlyPlan?.amount || 0, yearlyPlan.amount),
          features: yearlyPlan.features // Yearly-specific features
        } : null,
        isPopular: this.shouldMarkAsPopular(planWithData.product_name, rawData.current_plan.status)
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

}

// Export singleton instance
export const dynamicPricingService = new DynamicPricingService();
