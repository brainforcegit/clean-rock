import { useCallback, useRef, useState } from "react";

import {
  CreditCheckoutParams,
  creditCheckoutService,
} from "../../app/lib/api/credit-checkout-service";

interface UseCreditCheckoutResult {
  createSession: (params: CreditCheckoutParams) => Promise<string>;
  loadingPriceId: string | null;
}

export function useCreditCheckout(): UseCreditCheckoutResult {
  const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);
  const resetTimeoutRef = useRef<number | null>(null);

  const createSession = useCallback(async (params: CreditCheckoutParams) => {
    if (resetTimeoutRef.current) {
      window.clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }

    setLoadingPriceId(params.priceId);
    try {
      const response = await creditCheckoutService.createCheckoutSession(params);
      resetTimeoutRef.current = window.setTimeout(() => {
        setLoadingPriceId(null);
      }, 1500);
      return response.url;
    } catch (error) {
      setLoadingPriceId(null);
      resetTimeoutRef.current = null;
      throw error;
    }
  }, []);

  return {
    createSession,
    loadingPriceId,
  };
}
