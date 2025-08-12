import { useState, useEffect } from 'react';
import { toast } from '@/components/hooks/use-toast';
import { LeadsService } from '@/lib/api/generated';
import type { LeadCreditCheckoutRequest } from '@/lib/api/generated';

// Type for credit package based on LeadsService.listCreditPackages return type
type CreditPackage = {
  price_id?: string;
  amount?: number;
  credits?: number;
  display_name?: string;
  currency?: string;
};

interface UseOneTimeLeadCreditsReturn {
  packages: CreditPackage[];
  isLoading: boolean;
  error: string | null;
  handlePurchase: (packageData: CreditPackage) => Promise<void>;
}

export function useOneTimeLeadCredits(): UseOneTimeLeadCreditsReturn {
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch credit packages on mount
  useEffect(() => {
    const fetchPackages = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        const response = await LeadsService.listCreditPackages();
        
        if (response.packages && response.packages.length > 0) {
          setPackages(response.packages);
        } else {
          // Fallback to static packages if API doesn't return any
          setPackages([
            { 
              price_id: 'fallback_1000',
              credits: 1000, 
              amount: 85, 
              display_name: '1,000 Lead Credits',
              currency: 'usd'
            },
            { 
              price_id: 'fallback_2500',
              credits: 2500, 
              amount: 175, 
              display_name: '2,500 Lead Credits',
              currency: 'usd'
            },
            { 
              price_id: 'fallback_5000',
              credits: 5000, 
              amount: 350, 
              display_name: '5,000 Lead Credits',
              currency: 'usd'
            },
            { 
              price_id: 'fallback_10000',
              credits: 10000, 
              amount: 700, 
              display_name: '10,000 Lead Credits',
              currency: 'usd'
            },
            { 
              price_id: 'fallback_25000',
              credits: 25000, 
              amount: 1750, 
              display_name: '25,000 Lead Credits',
              currency: 'usd'
            }
          ]);
        }
      } catch (err) {
        console.error('Error fetching credit packages:', err);
        setError('Failed to load credit packages');
        
        // Set fallback packages on error
        setPackages([
          { 
            price_id: 'fallback_1000',
            credits: 1000, 
            amount: 85, 
            display_name: '1,000 Lead Credits',
            currency: 'usd'
          },
          { 
            price_id: 'fallback_2500',
            credits: 2500, 
            amount: 175, 
            display_name: '2,500 Lead Credits',
            currency: 'usd'
          },
          { 
            price_id: 'fallback_5000',
            credits: 5000, 
            amount: 350, 
            display_name: '5,000 Lead Credits',
            currency: 'usd'
          },
          { 
            price_id: 'fallback_10000',
            credits: 10000, 
            amount: 700, 
            display_name: '10,000 Lead Credits',
            currency: 'usd'
          },
          { 
            price_id: 'fallback_25000',
            credits: 25000, 
            amount: 1750, 
            display_name: '25,000 Lead Credits',
            currency: 'usd'
          }
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPackages();
  }, []);

  const handlePurchase = async (packageData: CreditPackage) => {
    if (!packageData.price_id) {
      toast({
        title: "Error",
        description: "Invalid package selected. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {

      const checkoutRequest: LeadCreditCheckoutRequest = {
        price_id: packageData.price_id,
      };

      const checkoutResponse = await LeadsService.createLeadCreditCheckoutSession(checkoutRequest);
      
      console.log('Checkout response:', checkoutResponse);
      
      // Check if the response has a URL field (like the Checkout model)
      // The API might return different structure than the type suggests
      const checkoutUrl = (checkoutResponse as any).url || (checkoutResponse as any).checkout_url;
      
      if (checkoutUrl) {
        
        // Redirect to the checkout URL
        window.open(checkoutUrl, '_blank');
      } else {
        // Fallback: Log the response and show user-friendly message
        console.warn('No checkout URL found in response:', checkoutResponse);
        toast({
          title: "Checkout session created",
          description: "Please check the console for checkout details or contact support.",
          variant: "destructive",
        });
      }
      
    } catch (err) {
      console.error('Error creating checkout session:', err);
      toast({
        title: "Error",
        description: "Failed to create checkout session. Please try again.",
        variant: "destructive",
      });
    }
  };

  return {
    packages,
    isLoading,
    error,
    handlePurchase,
  };
} 