"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import { CheckIcon, Loader2, Sparkles } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { toast } from "sonner";
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { dynamicPricingService, ProcessedPlan } from '../../services/dynamicPricingService';
import { useCreditCheckout } from '../../../logic/billing/useCreditCheckout';

type CreditPack = {
  id: string;
  tabLabel: string;
  name: string;
  testPriceId: string;
  livePriceId: string;
  priceUsd: number;
  credits: number;
  pricePerCreditDisplay: string;
  cardBadge?: string;
  tabBadge?: string;
  features: string[];
};

// Runtime type with computed priceId
type CreditPackWithPrice = CreditPack & {
  priceId: string;
};

// Environment-aware helper to detect Stripe test mode
// Uses NEXT_PUBLIC_STRIPE_MODE env var (defaults to 'test' if not set)
const isTestMode = (): boolean => {
  return process.env.NEXT_PUBLIC_STRIPE_MODE !== 'live';
};

// Normalize plan names for case-insensitive comparison
// Handles: "Starter", "STARTER", "starter", "STARTer" -> "starter"
const normalizePlanName = (planName: string | undefined): string => {
  if (!planName) return '';
  return planName.toLowerCase().trim();
};

const CREDIT_PACKS_CONFIG: CreditPack[] = [
  {
    id: "mini",
    tabLabel: "Mini",
    name: "Mini Pack",
    testPriceId: "price_1SND2RCnRCapNtIYMGZOsLMU",
    livePriceId: "price_1SFCLWCnRCapNtIYqokkzbZk",
    priceUsd: 97,
    credits: 1000,
    pricePerCreditDisplay: "$0.097 per credit",
    features: [
      "Pay once, use anytime",
      "Credits never expire",
      "All features included",
    ],
  },
  {
    id: "growth",
    tabLabel: "Growth",
    name: "Growth Pack",
    testPriceId: "price_1SND2UCnRCapNtIYTq8BX3TM",
    livePriceId: "price_1SFCMLCnRCapNtIYaIdMYYOk",
    priceUsd: 397,
    credits: 5000,
    pricePerCreditDisplay: "$0.079 per credit",
    cardBadge: "Save 18% vs Mini Pack",
    tabBadge: "Best Value",
    features: [
      "Pay once, use anytime",
      "Credits never expire",
      "All features included",
    ],
  },
  {
    id: "agency",
    tabLabel: "Agency",
    name: "Agency Pack",
    testPriceId: "price_1SND2XCnRCapNtIYwF2VCqbO",
    livePriceId: "price_1SFCMoCnRCapNtIYiwDDWGV5",
    priceUsd: 997,
    credits: 15000,
    pricePerCreditDisplay: "$0.066 per credit",
    cardBadge: "Save 32% vs Mini Pack",
    features: [
      "Pay once, use anytime",
      "Credits never expire",
      "All features included",
    ],
  },
  {
    id: "enterprise",
    tabLabel: "Enterprise",
    name: "Enterprise Pack",
    testPriceId: "price_1SND2ZCnRCapNtIYnSQD24sN",
    livePriceId: "price_1SFCNQCnRCapNtIYpumSKfqJ",
    priceUsd: 3997,
    credits: 80000,
    pricePerCreditDisplay: "$0.049 per credit",
    cardBadge: "Save 49% vs Mini Pack",
    features: [
      "Pay once, use anytime",
      "Credits never expire",
      "All features included",
      "Priority support",
    ],
  },
];

// Get credit packs with environment-aware price IDs
const CREDIT_PACKS: CreditPackWithPrice[] = CREDIT_PACKS_CONFIG.map(pack => ({
  ...pack,
  priceId: isTestMode() ? pack.testPriceId : pack.livePriceId,
}));

// Dynamic plans are loaded from Convex Stripe API

export default function BillingPage() {
  const convexUser = useCurrentConvexUser();
  const [interval, setIntervalState] = useState<'monthly' | 'annual' | 'credits'>('annual');
  const [plans, setPlans] = useState<ProcessedPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscribingPlan, setSubscribingPlan] = useState<string | null>(null);

  const { createSession: createCreditCheckoutSession, loadingPriceId } = useCreditCheckout();

  const creditPacks = useMemo(() => CREDIT_PACKS, []);

  const formatUsd = useCallback(
    (value: number) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value),
    []
  );

  const formatCredits = useCallback(
    (value: number) => new Intl.NumberFormat("en-US").format(value),
    []
  );

  const handleCreditPackPurchase = useCallback(
    async (pack: CreditPackWithPrice) => {
      try {
        if (!convexUser?.email) {
          toast.error('User email not found. Please log in again.');
          return;
        }
        const checkoutUrl = await createCreditCheckoutSession({
          priceId: pack.priceId,
          email: convexUser.email,
        });
        window.open(checkoutUrl, "_blank", "noopener");
        toast.success(`${pack.name} checkout opened in a new tab.`);
      } catch (purchaseError) {
        const message =
          purchaseError instanceof Error
            ? purchaseError.message
            : "Failed to initiate checkout. Please try again.";
        toast.error(message);
      }
    },
    [createCreditCheckoutSession, convexUser?.email]
  );

  // Mutation to update user subscription tier  
  const updateUserSubscriptionTier = useMutation(api.users.updateUserSubscriptionTier);

  // Load dynamic pricing data from Convex with caching
  useEffect(() => {
    const loadPricingData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Wait for convexUser to be available
        if (!convexUser || !convexUser.email) {
          console.warn('User not loaded yet, waiting...');
          return;
        }

        // Check cache first (valid for 5 minutes)
        const cacheKey = 'billing-pricing-data';
        const cacheTimestamp = 'billing-pricing-timestamp';
        const cachedData = localStorage.getItem(cacheKey);
        const cachedTime = localStorage.getItem(cacheTimestamp);

        if (cachedData && cachedTime) {
          const timeDiff = Date.now() - parseInt(cachedTime);
          if (timeDiff < 5 * 60 * 1000) { // 5 minutes
            setPlans(JSON.parse(cachedData));
            setLoading(false);
            return;
          }
        }

        // Set user email for Convex requests
        dynamicPricingService.setUserEmail(convexUser.email);

        const processedPlans = await dynamicPricingService.getProcessedPlans();
        setPlans(processedPlans);

        // Cache the data
        localStorage.setItem(cacheKey, JSON.stringify(processedPlans));
        localStorage.setItem(cacheTimestamp, Date.now().toString());
      } catch (err) {
        console.error('Failed to load pricing data:', err);
        setError('Failed to load pricing plans. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    // Wait a bit to ensure user is available
    const timeoutId = setTimeout(loadPricingData, 500);
    return () => clearTimeout(timeoutId);
  }, [convexUser]);


  const handleSubscribe = async (plan: ProcessedPlan, intervalType: 'monthly' | 'annual') => {
    try {
      const planData = intervalType === 'annual' ? plan.yearly : plan.monthly;

      if (!planData) {
        toast.error('Selected plan is not available for this interval.');
        return;
      }

      const planKey = `${plan.productName}-${intervalType}`;
      setSubscribingPlan(planKey);

      // Create checkout session via Convex
      const deploymentUrl = process.env.NEXT_PUBLIC_CONVEX_URL || 'https://brave-chinchilla-40.convex.cloud';
      // Convert .convex.cloud to .convex.site for HTTP actions
      const convexUrl = deploymentUrl.replace('.convex.cloud', '.convex.site');
      const email = convexUser?.email;

      if (!email) {
        toast.error('User email not found. Please log in again.');
        setSubscribingPlan(null);
        return;
      }

      const response = await fetch(`${convexUrl}/stripe/createCheckoutSession`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId: planData.priceId,
          mode: 'subscription',
          email,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create checkout session');
      }

      const { url } = await response.json();

      // Open Stripe checkout in new tab
      window.open(url, '_blank');
      toast.success('Checkout opened in a new tab.');

      // Reset loading state after a short delay
      setTimeout(() => setSubscribingPlan(null), 2000);
    } catch (error: any) {
      console.error('Subscription error:', error);
      toast.error(error.message || 'Failed to initiate checkout. Please try again.');
      setSubscribingPlan(null);
    }
  };

  // Function to check if user should see Reddit features
  const shouldShowRedditFeatures = () => {
    if (!convexUser?.email) return true;
    const email = convexUser.email.toLowerCase();
    return !email.includes('reddit') && !email.includes('stripe');
  };

  // Function to render feature with potential "soon" badge
  const renderFeature = (feature: string, planName: string) => {
    // Check if feature starts with 🔜 (soon indicator)
    if (feature.startsWith('🔜 ')) {
      const featureText = feature.replace('🔜 ', '');
      return (
        <div className="flex flex-row justify-start items-center gap-x-2 w-full">
          <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
          <div className="flex-1 flex items-center gap-2">
            <span className="text-muted-foreground text-xs sm:text-sm">{featureText}</span>
            <Badge variant="secondary" className="bg-muted text-muted-foreground text-xs px-2 py-0.5">
              Soon
            </Badge>
          </div>
        </div>
      );
    }

    // Check if feature is "Social Boost (Reddit)" and if user should see it
    if (feature === 'Social Boost (Reddit)') {
      // Hide Reddit features for users with reddit or stripe in their email
      if (!shouldShowRedditFeatures()) {
        return null;
      }
      // Determine which sub-features to show based on plan
      const isScaleOrEnterprise = planName === 'Scale' || planName === 'Enterprise';

      const basicFeatures = [
        'Discover & monitor Reddit threads (SERP + Signals)',
        'AI-generated comments + publishing',
      ];

      const advancedFeatures = [
        'Everything in Starter/Growth',
        'Autopilot mode + Upvote Boost',
        'Advanced analytics (comment rank tracking, removal alerts)',
        'Report Generation & CSV Export',
      ];

      const redditSubFeatures = isScaleOrEnterprise
        ? advancedFeatures
        : basicFeatures;

      return (
        <div className="flex flex-col justify-start items-start gap-y-2 w-full">
          <div className="flex flex-row justify-start items-center gap-x-2 w-full">
            <CheckIcon className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[#FF4500]" />
            <p className="flex-1 text-[#FF4500] text-xs sm:text-sm font-medium">
              {feature} {isScaleOrEnterprise ? '(Full Access)' : '(Basic)'}
            </p>
          </div>
          <div className="ml-6 flex flex-col justify-start items-start gap-y-1.5 w-full pr-2">
            {redditSubFeatures.map((subFeature, index) => (
              <div key={index} className="flex flex-row justify-start items-start gap-x-2 w-full">
                <div className="w-1.5 h-1.5 rounded-full bg-[#FF8717] mt-1.5 flex-shrink-0"></div>
                <p className="flex-1 text-muted-foreground text-xs pr-1">{subFeature}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Regular feature
    return (
      <div className="flex flex-row justify-start items-start gap-x-2 w-full">
        <CheckIcon className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-primary" />
        <p className="flex-1 text-foreground text-xs sm:text-sm">{feature}</p>
      </div>
    );
  };

  if (!convexUser || loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        <div className="text-center mb-8">
          <Skeleton className="h-8 w-64 mx-auto mb-4" />
          <Skeleton className="h-4 w-96 mx-auto" />
        </div>
        <div className="flex gap-6 flex-nowrap overflow-x-auto no-scrollbar py-1">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-destructive mb-2">Error Loading Plans</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button 
            onClick={() => window.location.reload()} 
            variant="outline" 
            className="mt-4"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Discount banner now rendered globally in root layout */}

      {/* Main content container */}
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
        {/* Header */}
        <div className="mb-4 text-center flex flex-col justify-center items-center max-w-4xl mx-auto relative">
          <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mt-0 mt-10 text-foreground">Choose Your Plan</h1>

          <div className="flex items-center gap-2 mb-6 md:mb-8">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF8717]" />
            <p className="text-[#FF8717] text-sm sm:text-base font-medium">
              Lifetime pricing secured - your rates are locked forever
            </p>
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF8717]" />
          </div>

          {/* Monthly/Yearly/Credits Toggle */}
          <div className="flex justify-center mb-6">
            <div className="flex gap-2 bg-muted rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIntervalState('monthly')}
                className={`transition-all duration-200 ${interval === 'monthly'
                    ? 'bg-primary text-primary-foreground hover:text-primary-foreground shadow-sm hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }`}
              >
                Monthly
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIntervalState('annual')}
                className={`transition-all duration-200 relative ${interval === 'annual'
                    ? 'bg-primary hover:text-primary-foreground text-primary-foreground shadow-sm hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }`}
              >
                Yearly
                <Badge variant="outline" className="ml-2 text-xs">
                  2 Months Free
                </Badge>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIntervalState('credits')}
                className={`transition-all duration-200 ${interval === 'credits'
                    ? 'bg-primary text-primary-foreground hover:text-primary-foreground shadow-sm hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }`}
              >
                One-Time Credits
              </Button>
            </div>
          </div>
        </div>

        {/* Credits Tab Pro Tip */}
        {interval === 'credits' && (
          <div className="text-center mb-8">
            <div className="bg-muted/50 rounded-lg p-3 max-w-2xl mx-auto">
              <p className="text-xs sm:text-sm text-muted-foreground">
                <span className="font-medium text-foreground">💡 Pro tip:</span> Subscriptions are 2-5x cheaper per credit. Choose packs only if you need flexibility.
              </p>
            </div>
          </div>
        )}

        {/* Pricing Plans */}
        <div
          className="flex flex-col sm:flex-row gap-4 sm:gap-4 w-full max-w-6xl mx-auto mt-8 sm:mt-16 items-stretch"
          id="pricing-section"
          data-pricing
        >
          {interval === 'credits' ? (
            // Credit Packs
            creditPacks.map((pack, index) => {
              const isLoadingPack = loadingPriceId === pack.priceId;
              const shouldBePopular = pack.tabBadge === "Best Value";

              return (
                <div
                  key={pack.id}
                  className={`relative z-0 w-full flex-1 min-w-0 flex flex-col justify-start items-center gap-y-2 ${
                    shouldBePopular
                      ? "neon-animated-border bg-gradient-to-br from-card via-card/95 to-primary/5 shadow-2xl"
                      : "border border-border/60 shadow-lg bg-gradient-to-br from-card/80 to-muted/20 hover:border-border hover:shadow-xl"
                  } rounded-xl sm:min-h-[450px] mb-4 sm:mb-0 backdrop-blur-sm transition-all duration-200 ease-out sm:hover:scale-[1.015] sm:hover:-translate-y-1`}
                >
                  {shouldBePopular && (
                    <div className="rounded-t-md rounded-bl-0 -mt-6 w-36 sm:w-48 left-1/2 -translate-x-1/2 absolute bg-primary/10 dark:bg-primary/90 text-primary dark:text-primary-foreground border border-primary/60 border-b-0 tracking-normal flex justify-center items-center text-xs font-medium py-1 px-2 z-10">
                      {pack.tabBadge}
                    </div>
                  )}

                  <div className="flex flex-col justify-start items-start gap-y-2 w-full p-4 sm:p-6 flex-1">
                    <div className="w-full space-y-2 sm:min-h-36">
                      <p className="font-semibold text-base sm:text-lg leading-tight text-foreground">{pack.name}</p>

                      <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                        {formatUsd(pack.priceUsd)}
                        <span className="text-muted-foreground text-xs sm:text-sm">/once</span>
                      </h1>
                      {pack.cardBadge && (
                        <Badge variant="outline" className="text-xs mt-1">
                          {pack.cardBadge}
                        </Badge>
                      )}
                      <div className="mt-2">
                        <p className="text-muted-foreground text-xs sm:text-sm">
                          {formatCredits(pack.credits)} credits
                        </p>
                        <p className="text-muted-foreground text-xs mt-1">
                          {pack.pricePerCreditDisplay}
                        </p>
                      </div>

                      <p className="text-foreground font-medium text-xs sm:text-sm leading-snug">
                        One-time purchase with credits that never expire
                      </p>
                    </div>

                    <div className="mt-auto w-full">
                      <Button
                        onClick={() => handleCreditPackPurchase(pack)}
                        disabled={isLoadingPack}
                        variant="default"
                        className="w-full mt-2 py-2 sm:py-3 shadow-md"
                      >
                        {isLoadingPack ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Opening checkout...
                          </>
                        ) : (
                          "Purchase"
                        )}
                      </Button>
                    </div>

                    <div className="flex flex-row justify-start items-start gap-x-2 mt-4 flex-1">
                      <div className="text-foreground font-medium text-xs sm:text-sm leading-snug flex flex-col justify-start items-start gap-y-2 w-full">
                        {pack.features.map((feature, featureIndex) => (
                          <div key={featureIndex} className="flex items-center gap-2">
                            <CheckIcon className="h-4 w-4 text-green-500 shrink-0" />
                            <span className="text-sm text-muted-foreground">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            // Subscription Plans
            plans.map((plan) => {
            const currentPlanData = interval === 'annual' ? plan.yearly : plan.monthly;
              // Check if this is the user's current plan based on tier and interval
              // Use normalized comparison to handle case variations
            const isCurrentPlan = normalizePlanName(convexUser.subscriptionTier) === normalizePlanName(plan.productName) &&
                                 convexUser.subscriptionInterval === interval &&
                                 convexUser.subscriptionStatus === "active";
              const intervalType = interval === 'annual' ? 'yearly' : 'monthly';
            const planKey = `${plan.productName}-${interval}`;
            const isLoading = subscribingPlan === planKey;
            
            // Smart upsell logic: find next higher-priced plan to mark as popular
            const getUserCurrentPlanPrice = () => {
              if (!convexUser.subscriptionTier) return 0;
              const userCurrentPlan = plans.find(p => normalizePlanName(p.productName) === normalizePlanName(convexUser.subscriptionTier));
              if (!userCurrentPlan) return 0;
              const userCurrentInterval = convexUser.subscriptionInterval === 'annual' ? userCurrentPlan.yearly : userCurrentPlan.monthly;
              return userCurrentInterval?.amount || 0;
            };
            
            const userCurrentPrice = getUserCurrentPlanPrice();
            const currentPlanPrice = currentPlanData?.amount || 0;
            
            // Find the next tier up: lowest price that's higher than current user's plan
            const getNextTierUp = () => {
              const availablePlans = plans.filter(p => {
                const planData = interval === 'annual' ? p.yearly : p.monthly;
                return planData && planData.amount > userCurrentPrice;
              }).sort((a, b) => {
                const aPrice = (interval === 'annual' ? a.yearly : a.monthly)?.amount || 0;
                const bPrice = (interval === 'annual' ? b.yearly : b.monthly)?.amount || 0;
                return aPrice - bPrice;
              });
              return availablePlans[0]; // Return the cheapest plan that's more expensive than current
            };
            
            const nextTierUp = getNextTierUp();
            let shouldBePopular = nextTierUp && nextTierUp.productName === plan.productName;
            
            // Fallback: if no user plan or no next tier, mark middle plan as popular
            if (!shouldBePopular && !convexUser.subscriptionTier) {
              const sortedPlans = [...plans].sort((a, b) => {
                const aPrice = (interval === 'annual' ? a.yearly : a.monthly)?.amount || 0;
                const bPrice = (interval === 'annual' ? b.yearly : b.monthly)?.amount || 0;
                return aPrice - bPrice;
              });
              const middleIndex = Math.floor(sortedPlans.length / 2);
              shouldBePopular = sortedPlans[middleIndex]?.productName === plan.productName;
            }
            
            if (!currentPlanData) return null; // Skip plans without data for current interval

            // Promo: 30% off first 3 months for free tier users on both monthly and yearly plans
            const isPromoEligible = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";
            const showPromo = isPromoEligible;
            const originalAmount = currentPlanData.amount || 0;
            const discountedAmount = Math.round(originalAmount * 0.7);
            const promoMonths = 3;

            return (
              <div
                key={`${plan.productName}-${interval}`}
                className={`relative z-0 w-full flex-1 min-w-0 flex flex-col justify-start items-center gap-y-2 ${isCurrentPlan
                    ? "border-2 border-primary bg-gradient-to-br from-primary/5 to-primary/10 shadow-lg opacity-80"
                    : shouldBePopular
                      ? "neon-animated-border bg-gradient-to-br from-card via-card/95 to-primary/5 shadow-2xl"
                      : "border border-border/60 shadow-lg bg-gradient-to-br from-card/80 to-muted/20 hover:border-border hover:shadow-xl"
                  } rounded-xl sm:min-h-[450px] mb-4 sm:mb-0 backdrop-blur-sm transition-all duration-200 ease-out ${!isCurrentPlan ? 'sm:hover:scale-[1.015] sm:hover:-translate-y-1' : ''}`}
              >

                {isCurrentPlan && (
                  <div className="rounded-t-md rounded-bl-0 -mt-6 w-36 sm:w-48 left-1/2 -translate-x-1/2 absolute bg-primary text-primary-foreground border border-primary border-b-0 tracking-normal flex justify-center items-center text-xs font-medium py-1 px-2">
                    Current Plan
                  </div>
                )}

                {shouldBePopular && !isCurrentPlan && (
                  <div className="rounded-t-md rounded-bl-0 -mt-6 w-36 sm:w-48 left-1/2 -translate-x-1/2 absolute bg-primary/10 dark:bg-primary/90 text-primary dark:text-primary-foreground border border-primary/60 border-b-0 tracking-normal flex justify-center items-center text-xs font-medium py-1 px-2 z-10">
                    Most Popular
                  </div>
                )}

                <div className="flex flex-col justify-start items-start gap-y-2 w-full p-4 sm:p-6 flex-1">

                  <div className="w-full space-y-2 sm:min-h-36">
                    <p className="font-semibold text-base sm:text-lg leading-tight text-foreground">{plan.displayName}</p>

                    <div className="flex items-baseline gap-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                        {showPromo
                          ? dynamicPricingService.formatPrice(
                              interval === 'annual' ? Math.round(discountedAmount / 12) : discountedAmount,
                              currentPlanData.currency
                            )
                          : dynamicPricingService.formatPrice(
                              interval === 'annual' ? Math.round((originalAmount) / 12) : originalAmount,
                              currentPlanData.currency
                            )}
                      </h1>
                      <span className="text-muted-foreground text-xs sm:text-sm">/mo</span>
                    </div>
                    {showPromo && (
                      <div className="mt-1">
                        <span className="line-through text-muted-foreground/70 text-sm">
                          {dynamicPricingService.formatPrice(
                            interval === 'annual' ? Math.round(originalAmount / 12) : originalAmount,
                            currentPlanData.currency
                          )}
                        </span>
                      </div>
                    )}
                    {showPromo && (
                      <>
                        <Badge variant="outline" className="text-xs mt-1">
                          30% off first 3 months
                        </Badge>
                        <p className="text-muted-foreground text-xs sm:text-sm -mt-1">
                          Then {dynamicPricingService.formatPrice(
                            interval === 'annual' ? Math.round(originalAmount / 12) : originalAmount,
                            currentPlanData.currency
                          )}/mo after that
                        </p>
                      </>
                    )}
                    {interval === 'annual' && !showPromo && (
                      <p className="text-muted-foreground text-xs sm:text-sm -mt-1">Billed yearly</p>
                    )}
                    {interval === 'annual' && plan.yearly?.savings && !showPromo && (
                      <Badge variant="outline" className="text-xs mt-1">
                        {plan.yearly.savings}
                      </Badge>
                    )}

                    <p className="text-foreground font-medium text-xs sm:text-sm leading-snug">{plan.description}</p>
                  </div>

                  <div className="mt-auto w-full">
                    <Button
                      onClick={() => {
                        if (!isCurrentPlan && !isLoading) {
                          handleSubscribe(plan, interval);
                        }
                      }}
                      disabled={isCurrentPlan || isLoading}
                      variant={isCurrentPlan ? "outline" : "default"}
                      className="w-full mt-2 py-2 sm:py-3 shadow-md"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Opening checkout...
                        </>
                      ) : isCurrentPlan ? (
                        "Current Plan"
                      ) : (
                        "Subscribe"
                      )}
                    </Button>
                  </div>

                  <div className="flex flex-row justify-start items-start gap-x-2 mt-4 flex-1">
                    <div className="text-foreground font-medium text-xs sm:text-sm leading-snug flex flex-col justify-start items-start gap-y-2 w-full">
                      {(() => {
                        // Get current plan index
                        const currentPlanIndex = plans.findIndex(p => p.productName === plan.productName);

                        // Get features from backend
                        let features = [...(currentPlanData?.features || [])];

                        // Add Social Boost (Reddit) to all plans only if user should see Reddit features
                        if (shouldShowRedditFeatures()) {
                          features.push('Social Boost (Reddit)');
                        }

                        // For non-first plans, add "Everything in [Previous Tier]" prefix
                        if (currentPlanIndex > 0) {
                          const previousPlan = plans[currentPlanIndex - 1];
                          features = [`Everything in ${previousPlan.displayName}`, ...features];
                        }

                        return features.map((feature, featureIndex) => (
                          <div key={featureIndex}>
                            {renderFeature(feature, plan.displayName)}
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>


        {/* Support Section */}
        <div className="mt-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-muted/20 to-background py-8 rounded-lg">
          <div className="max-w-3xl mx-auto text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-primary/10 p-2 rounded-full">
                <span role="img" aria-label="heart" className="text-2xl sm:text-3xl">❤️</span>
              </div>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">Support the mission</h2>
            <p className="text-base sm:text-lg text-foreground mb-4">We're a small team focused on AI search ranking optimization.</p>

            <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-4">Help fund future features:</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 text-left">
              <div className="bg-card/50 p-3 sm:p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-sm sm:text-base font-medium text-foreground">Advanced Analytics</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Deep AI ranking insights and trends</p>
              </div>

              <div className="bg-card/50 p-3 sm:p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-sm sm:text-base font-medium text-foreground">More AI Platforms</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Track emerging AI search engines</p>
              </div>

              <div className="bg-card/50 p-3 sm:p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-sm sm:text-base font-medium text-foreground">White-label Reports</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Custom branded client reporting</p>
              </div>

              <div className="bg-card/50 p-3 sm:p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-sm sm:text-base font-medium text-foreground">API Access</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Integrate with your existing tools</p>
              </div>

              <div className="bg-card/50 p-3 sm:p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-sm sm:text-base font-medium text-foreground">Competitor Analysis</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Track competitor AI rankings</p>
              </div>

              <div className="bg-card/50 p-3 sm:p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-sm sm:text-base font-medium text-foreground">Alerts & Monitoring</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Real-time ranking change notifications</p>
              </div>
            </div>

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">Your support helps us build the future of AI search tracking</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
