"use client";

import React, { useState, useEffect } from "react";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import {
  CheckIcon,
  Copy,
  Check,
  Loader2
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { toast } from "sonner";
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useDjangoUserId } from '../../store/djangoUserIdStore';
import { dynamicPricingService, ProcessedPlan } from '../../services/dynamicPricingService';
import { DiscountBanner } from '../../components/DiscountBanner';

// Dynamic plans will be loaded from Django BE API

export default function BillingPage() {
  const convexUser = useCurrentConvexUser();
  const { djangoUserId } = useDjangoUserId();
  const [interval, setIntervalState] = useState<'monthly' | 'annual'>('annual');
  const [plans, setPlans] = useState<ProcessedPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [manageLoading, setManageLoading] = useState(false);
  const [subscribingPlan, setSubscribingPlan] = useState<string | null>(null);

  // Mutation to update user subscription tier  
  const updateUserSubscriptionTier = useMutation(api.users.updateUserSubscriptionTier);

  // Load dynamic pricing data from Django BE
  useEffect(() => {
    const loadPricingData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Set auth token - only check the specific key used by AuthContext
        const token = localStorage.getItem('authToken');

        if (!token) {
          console.warn('No auth token found. User might not be logged in.');
          setError('Authentication required. Please log in again.');
          return;
        }
        
        dynamicPricingService.setAuthToken(token);
        
        const processedPlans = await dynamicPricingService.getProcessedPlans();
        setPlans(processedPlans);
      } catch (err) {
        console.error('Failed to load pricing data:', err);
        setError('Failed to load pricing plans. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    // Wait a bit to ensure user and auth token are available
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

      // Open Stripe checkout in new tab instead of redirecting
      window.open(planData.checkoutUrl, '_blank');
      
      // Reset loading state after a short delay (since we're opening in new tab)
      setTimeout(() => setSubscribingPlan(null), 2000);
    } catch (error: any) {
      console.error('Subscription error:', error);
      toast.error('Failed to initiate checkout. Please try again.');
      setSubscribingPlan(null);
    }
  };

  // Function to render feature with potential "soon" badge
  const renderFeature = (feature: string) => {
    // Check if feature starts with 🔜 (soon indicator) 
    if (feature.startsWith('🔜 ')) {
      const featureText = feature.replace('🔜 ', '');
      return (
        <div className="flex flex-row justify-start items-center gap-x-2 w-full">
          <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
          <div className="flex-1 flex items-center gap-2">
            <span className="text-muted-foreground">{featureText}</span>
            <Badge variant="secondary" className="bg-muted text-muted-foreground text-xs px-2 py-0.5">
              Soon
            </Badge>
          </div>
        </div>
      );
    }

    // Regular feature
    return (
      <div className="flex flex-row justify-start items-start gap-x-2 w-full">
        <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
        <p className="flex-1 text-foreground">{feature}</p>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
      {/* Discount Banner */}
      <DiscountBanner />

      {/* Main content container */}
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
        {/* Header */}
        <div className="mb-4 text-center flex flex-col justify-center items-center max-w-4xl mx-auto relative">
          <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mt-0 mt-10 text-foreground">Choose Your Plan</h1>

          <p className="text-muted-foreground text-sm md:text-base mb-6 md:mb-8 text-center">
            <span className="text-foreground font-bold">Track AI rankings or money back · 90-day guarantee</span>
          </p>

          {/* Monthly/Yearly Toggle */}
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
            </div>
          </div>
        </div>

        {/* Pricing Plans */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto mt-16"
          id="pricing-section"
          data-pricing
        >
          {plans.map((plan) => {
            const currentPlanData = interval === 'annual' ? plan.yearly : plan.monthly;
              // Check if this is the user's current plan based on tier and interval
            const isCurrentPlan = convexUser.subscriptionTier === plan.productName && 
                                 convexUser.subscriptionInterval === interval &&
                                 convexUser.subscriptionStatus === "active";
              const intervalType = interval === 'annual' ? 'yearly' : 'monthly';
            const planKey = `${plan.productName}-${interval}`;
            const isLoading = subscribingPlan === planKey;
            
            // Smart upsell logic: find next higher-priced plan to mark as popular
            const getUserCurrentPlanPrice = () => {
              if (!convexUser.subscriptionTier) return 0;
              const userCurrentPlan = plans.find(p => p.productName === convexUser.subscriptionTier);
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

            return (
              <div
                key={`${plan.productName}-${interval}`}
                className={`relative z-0 w-full flex flex-col justify-start items-center gap-y-2 ${isCurrentPlan
                    ? "border-2 border-primary bg-gradient-to-br from-primary/5 to-primary/10 shadow-lg opacity-80"
                    : shouldBePopular
                      ? "neon-animated-border bg-gradient-to-br from-card via-card/95 to-primary/5 shadow-2xl"
                      : "border border-border/60 shadow-lg bg-gradient-to-br from-card/80 to-muted/20 hover:border-border hover:shadow-xl"
                  } rounded-xl sm:min-h-[550px] mb-4 sm:mb-0 backdrop-blur-sm transition-all duration-200 ease-out ${!isCurrentPlan ? 'hover:scale-[1.015] hover:-translate-y-1' : ''}`}
              >

                {isCurrentPlan && (
                  <div className="rounded-t-md rounded-bl-0 -mt-6 w-48 left-1/2 -translate-x-1/2 absolute bg-primary text-primary-foreground border border-primary border-b-0 tracking-normal flex justify-center items-center text-xs font-medium py-1">
                    Current Plan
                  </div>
                )}

                {shouldBePopular && !isCurrentPlan && (
                  <div className="rounded-t-md rounded-bl-0 -mt-6 w-48 left-1/2 -translate-x-1/2 absolute bg-primary/10 dark:bg-primary/90 text-primary dark:text-primary-foreground border border-primary/60 border-b-0 tracking-normal flex justify-center items-center text-xs font-medium py-1 z-10">
                    Most Popular
                  </div>
                )}

                <div className="flex flex-col justify-start items-start gap-y-2 w-full p-6 flex-1">

                  <div className="w-full space-y-2 min-h-36">
                    <p className="font-bold text-lg sm:text-xl leading-tight text-foreground">{plan.displayName}</p>

                    <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
                      {dynamicPricingService.formatPrice(currentPlanData.amount, currentPlanData.currency)}
                      <span className="text-muted-foreground text-base sm:text-lg">/{interval === 'monthly' ? 'mo' : 'yr'}</span>
                    </h1>
                    {interval === 'annual' && plan.yearly?.savings && (
                      <Badge variant="outline" className="test-mode text-xs mt-1">
                        {plan.yearly.savings}
                      </Badge>
                    )}

                    <p className="text-foreground font-medium text-sm leading-snug">{plan.description}</p>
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

                  <div className="flex flex-row justify-start items-start gap-x-2 mt-6 flex-1">
                    <div className="text-foreground font-medium text-sm leading-snug flex flex-col justify-start items-start gap-y-2 w-full">
                      {currentPlanData?.features?.map((feature, featureIndex) => (
                        <div key={featureIndex}>
                          {renderFeature(feature)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Manage Subscription Component - Only show for paid users */}
        {convexUser.subscriptionTier && convexUser.subscriptionTier !== "free" && convexUser.subscriptionStatus === "active" && (
          <div className="my-8 sm:my-16 text-center px-4">
            <div className="p-4 sm:p-6 bg-gradient-to-t from-primary/10 via-secondary/15 to-primary/10 border border-secondary/40 rounded-lg w-full max-w-2xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
                <div className="shrink-0">
                  <img
                    src="/jacky.png"
                    alt="Jacky"
                    className="size-16 sm:size-20 rounded-full object-cover border-2 border-background shadow-md"
                  />
                </div>
                <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 text-center sm:text-left">
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1">
                      Need to Change Your Plan?
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Add more credits or change your plan anytime
                    </p>
                  </div>
                  <Button
                    onClick={async () => {
                      try {
                        setManageLoading(true);
                        // Get the plan change URL from the current subscription data
                        const rawData = await dynamicPricingService.fetchRawPricingData();
                        if (rawData.plan_change_url) {
                          window.open(rawData.plan_change_url, '_blank');
                        } else {
                          toast.error('Unable to access subscription management. Please contact support.');
                        }
                      } catch (error) {
                        console.error('Failed to open subscription management:', error);
                        toast.error('Failed to open subscription management. Please try again.');
                      } finally {
                        setManageLoading(false);
                      }
                    }}
                    disabled={manageLoading}
                    className="px-4 py-2 text-sm font-medium whitespace-nowrap w-full sm:w-auto"
                  >
                    {manageLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      'Manage Subscription'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Billing Management Link */}
        <div className="text-center mt-8 mb-4">
          <p className="text-sm text-muted-foreground">
            Need to manage your subscription? <a
              href="https://billing.stripe.com/p/login/4gM5kC32Rbjv4mP96C28800"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80 underline"
            >
              Access billing portal
            </a>
          </p>
        </div>

        {/* Support Section */}
        <div className="mt-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-muted/20 to-background py-8 rounded-lg">
          <div className="max-w-3xl mx-auto text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-primary/10 p-2 rounded-full">
                <span role="img" aria-label="heart" className="text-3xl">❤️</span>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Support the mission</h2>
            <p className="text-lg text-foreground mb-4">We're a small team focused on AI search ranking optimization.</p>

            <h3 className="text-xl font-semibold text-foreground mb-4">Help fund future features:</h3>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-left">
              <div className="bg-card/50 p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-base font-medium text-foreground">Advanced Analytics</h4>
                <p className="text-sm text-muted-foreground">Deep AI ranking insights and trends</p>
              </div>

              <div className="bg-card/50 p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-base font-medium text-foreground">More AI Platforms</h4>
                <p className="text-sm text-muted-foreground">Track emerging AI search engines</p>
              </div>

              <div className="bg-card/50 p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-base font-medium text-foreground">White-label Reports</h4>
                <p className="text-sm text-muted-foreground">Custom branded client reporting</p>
              </div>

              <div className="bg-card/50 p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-base font-medium text-foreground">API Access</h4>
                <p className="text-sm text-muted-foreground">Integrate with your existing tools</p>
              </div>

              <div className="bg-card/50 p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-base font-medium text-foreground">Competitor Analysis</h4>
                <p className="text-sm text-muted-foreground">Track competitor AI rankings</p>
              </div>

              <div className="bg-card/50 p-4 rounded-lg shadow-sm border border-border backdrop-blur-sm">
                <h4 className="text-base font-medium text-foreground">Alerts & Monitoring</h4>
                <p className="text-sm text-muted-foreground">Real-time ranking change notifications</p>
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
