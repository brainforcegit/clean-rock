/**
 * Customer Portal Service
 * Generates Stripe customer portal links via Convex
 */

export interface CustomerPortalResponse {
  url: string;
}

export class CustomerPortalService {
  /**
   * Get Convex HTTP actions URL
   */
  static getConvexUrl(): string {
    const deploymentUrl = process.env.NEXT_PUBLIC_CONVEX_URL || 'https://proper-chicken-113.convex.cloud';
    // Convert .convex.cloud to .convex.site for HTTP actions
    return deploymentUrl.replace('.convex.cloud', '.convex.site');
  }

  /**
   * Create a customer portal session
   * Returns a URL to the Stripe customer portal
   */
  static async createPortalSession(email: string): Promise<CustomerPortalResponse> {
    const convexUrl = this.getConvexUrl();
    const url = `${convexUrl}/stripe/createCustomerPortalSession`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: response.statusText }));
      throw new Error(errorData.error || `Failed to create portal session: ${response.statusText}`);
    }

    return response.json();
  }
}
