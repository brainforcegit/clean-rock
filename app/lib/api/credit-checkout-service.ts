export interface CreditCheckoutParams {
  priceId: string;
  email: string; // Add email as required parameter
  couponId?: string;
}

export interface CreditCheckoutResponse {
  url: string;
  id: string;
}

class CreditCheckoutService {
  private getConvexUrl(): string {
    const deploymentUrl = process.env.NEXT_PUBLIC_CONVEX_URL || "https://brave-chinchilla-40.convex.cloud";
    // Convert .convex.cloud to .convex.site for HTTP actions
    return deploymentUrl.replace('.convex.cloud', '.convex.site');
  }

  async createCheckoutSession(params: CreditCheckoutParams): Promise<CreditCheckoutResponse> {
    const convexUrl = this.getConvexUrl();

    // Call Convex HTTP action
    const endpoint = `${convexUrl}/stripe/createCheckoutSession`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        priceId: params.priceId,
        mode: "payment", // One-time payment for credit packs
        email: params.email,
        ...(params.couponId ? { couponId: params.couponId } : {}),
      }),
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || "Failed to create checkout session");
    }

    const data = await response.json();
    if (!data?.url) {
      throw new Error("Missing checkout URL in response");
    }

    return {
      url: data.url,
      id: data.id,
    };
  }
}

export const creditCheckoutService = new CreditCheckoutService();


