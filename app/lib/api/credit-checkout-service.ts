export interface CreditCheckoutParams {
  priceId: string;
  couponId?: string;
}

export interface CreditCheckoutResponse {
  url: string;
  id: string;
}

class CreditCheckoutService {
  private getBaseUrl(): string {
    return process.env.NEXT_PUBLIC_BUILDFAST_API_URL || "https://buildfastlabs.com";
  }

  private getAuthToken(): string {
    if (typeof window === "undefined") {
      throw new Error("Checkout requires a browser environment");
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      throw new Error("Authentication required");
    }

    return token;
  }

  async createCheckoutSession(params: CreditCheckoutParams): Promise<CreditCheckoutResponse> {
    const token = this.getAuthToken();
    const baseUrl = this.getBaseUrl();

    const endpoint = new URL('/subscriptions/stripe/api/create-checkout-session/', baseUrl).toString();

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        priceId: params.priceId,
        price_id: params.priceId,
        mode: "payment",
        ...(params.couponId
          ? { couponId: params.couponId, coupon_id: params.couponId }
          : {}),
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


