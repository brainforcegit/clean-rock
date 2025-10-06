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
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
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
  const [selectedCreditPack, setSelectedCreditPack] = useState(1); // Index of selected pack (Growth Pack by default)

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
            <span className="text-muted-foreground text-xs sm:text-sm">{featureText}</span>
            <Badge variant="secondary" className="bg-muted text-muted-foreground text-xs px-2 py-0.5">
              Soon
            </Badge>
          </div>
        </div>
      );
    }

    // Check if feature is "Reddit Boost"
    if (feature === 'Reddit Boost') {
      const redditSubFeatures = [
        'Find high-ranking Reddit SERP threads for your niche & keywords',
        'Post comments via our Premium / Standard Network',
        'Discover relevant posts in realtime with sub-reddit monitoring',
        'Reddit Autopilot to autocomment and boost visibility',
        'Upvote Boost to increase visibility'
      ];

      return (
        <div className="flex flex-col justify-start items-start gap-y-2 w-full">
          <div className="flex flex-row justify-start items-center gap-x-2 w-full">
            <CheckIcon className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[#FF4500]" />
            <p className="flex-1 text-[#FF4500] text-xs sm:text-sm font-medium">{feature}</p>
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
      {/* Discount Banner */}
      <DiscountBanner />

      {/* Main content container */}
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
        {/* Header */}
        <div className="mb-4 text-center flex flex-col justify-center items-center max-w-4xl mx-auto relative">
          <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mt-0 mt-10 text-foreground">Choose Your Plan</h1>

          <p className="text-muted-foreground text-xs sm:text-sm mb-6 md:mb-8 text-center w-full sm:w-3/4 px-4">
            <span className="text-foreground font-normal"><span className="font-medium underline">Included in all plans:</span> Unlimited projects, LLM Rank Tracking, Competitor tracking, Signals (Reddit monitoring), Discover (Reddit research), AI Reddit comment generation</span>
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
          className="flex flex-col sm:flex-row gap-4 sm:gap-4 w-full max-w-6xl mx-auto mt-8 sm:mt-16 items-stretch"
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

                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                      {dynamicPricingService.formatPrice(
                        interval === 'annual' ? Math.round((currentPlanData.amount || 0) / 12) : currentPlanData.amount,
                        currentPlanData.currency
                      )}
                      <span className="text-muted-foreground text-xs sm:text-sm">/mo</span>
                    </h1>
                    {interval === 'annual' && (
                      <p className="text-muted-foreground text-xs sm:text-sm -mt-1">Billed yearly</p>
                    )}
                    {interval === 'annual' && plan.yearly?.savings && (
                      <Badge variant="outline" className="test-mode text-xs mt-1">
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

        {/* One-Time Credit Packs Section */}
        <div className="mt-12 sm:mt-16 max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">Need Flexibility?</h2>
            <p className="text-muted-foreground text-sm sm:text-base mb-2">One-time credit packs for when you need extra power without commitment</p>
            <div className="bg-muted/50 rounded-lg p-3 max-w-2xl mx-auto">
              <p className="text-xs sm:text-sm text-muted-foreground">
                <span className="font-medium text-foreground">💡 Pro tip:</span> Subscriptions are 2-5x cheaper per credit. Choose packs only if you need flexibility.
              </p>
            </div>
          </div>

          {/* Credit Packs */}
          <div className="max-w-4xl mx-auto">
            {/* Tab Navigation */}
            <div className="flex justify-center mb-8">
              <div className="inline-flex items-center gap-1 bg-muted/50 rounded-lg p-1">
                {['Mini', 'Growth', 'Agency', 'Enterprise'].map((name, index) => (
                  <Button
                    key={name}
                    variant={selectedCreditPack === index ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setSelectedCreditPack(index)}
                    className={`px-4 py-2 text-sm font-medium transition-all duration-200 ${
                      selectedCreditPack === index
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "hover:bg-muted"
                    }`}
                  >
                    {name}
                    {index === 1 && (
                      <Badge
                        variant={selectedCreditPack === 1 ? "default" : "secondary"}
                        className={`ml-2 text-xs ${
                          selectedCreditPack === 1 ? "border-white" : ""
                        }`}
                      >
                        Best Value
                      </Badge>
                    )}
                  </Button>
                ))}
              </div>
            </div>

            {/* Pack Content */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Mini Pack */}
              <div className={`transition-all duration-300 ${
                selectedCreditPack === 0
                  ? "opacity-100 scale-100"
                  : "opacity-50 scale-95"
              }`}>
                <Card className={`h-full transition-all duration-300 ${
                  selectedCreditPack === 0
                    ? "ring-2 ring-primary shadow-lg"
                    : "hover:shadow-md"
                }`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-bold">Mini Pack</CardTitle>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">$97</span>
                        <span className="text-sm text-muted-foreground">once</span>
                      </div>
                      <p className="text-muted-foreground font-medium">1,000 credits</p>
                      <p className="text-xs text-muted-foreground">$0.097 per credit</p>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Pay once, use anytime</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Credits never expire</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">All features included</span>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      variant={selectedCreditPack === 0 ? "default" : "outline"}
                    >
                      Purchase
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Growth Pack */}
              <div className={`transition-all duration-300 ${
                selectedCreditPack === 1
                  ? "opacity-100 scale-100"
                  : "opacity-50 scale-95"
              }`}>
                <Card className={`h-full transition-all duration-300 ${
                  selectedCreditPack === 1
                    ? "ring-2 ring-primary shadow-lg"
                    : "hover:shadow-md"
                }`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-bold">Growth Pack</CardTitle>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">$397</span>
                        <span className="text-sm text-muted-foreground">once</span>
                      </div>
                      <p className="text-muted-foreground font-medium">5,000 credits</p>
                      <p className="text-xs text-muted-foreground">$0.079 per credit</p>
                      <Badge variant="secondary" className="text-xs w-fit">
                        Save 18% vs Mini Pack
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Pay once, use anytime</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Credits never expire</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">All features included</span>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      variant={selectedCreditPack === 1 ? "default" : "outline"}
                    >
                      Purchase
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Agency Pack */}
              <div className={`transition-all duration-300 ${
                selectedCreditPack === 2
                  ? "opacity-100 scale-100"
                  : "opacity-50 scale-95"
              }`}>
                <Card className={`h-full transition-all duration-300 ${
                  selectedCreditPack === 2
                    ? "ring-2 ring-primary shadow-lg"
                    : "hover:shadow-md"
                }`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-bold">Agency Pack</CardTitle>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">$997</span>
                        <span className="text-sm text-muted-foreground">once</span>
                      </div>
                      <p className="text-muted-foreground font-medium">15,000 credits</p>
                      <p className="text-xs text-muted-foreground">$0.066 per credit</p>
                      <Badge variant="secondary" className="text-xs w-fit">
                        Save 32% vs Mini Pack
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Pay once, use anytime</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Credits never expire</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">All features included</span>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      variant={selectedCreditPack === 2 ? "default" : "outline"}
                    >
                      Purchase
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Enterprise Pack */}
              <div className={`transition-all duration-300 ${
                selectedCreditPack === 3
                  ? "opacity-100 scale-100"
                  : "opacity-50 scale-95"
              }`}>
                <Card className={`h-full transition-all duration-300 ${
                  selectedCreditPack === 3
                    ? "ring-2 ring-primary shadow-lg"
                    : "hover:shadow-md"
                }`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-bold">Enterprise Pack</CardTitle>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">$3,997</span>
                        <span className="text-sm text-muted-foreground">once</span>
                      </div>
                      <p className="text-muted-foreground font-medium">80,000 credits</p>
                      <p className="text-xs text-muted-foreground">$0.049 per credit</p>
                      <Badge variant="secondary" className="text-xs w-fit">
                        Save 49% vs Mini Pack
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Pay once, use anytime</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Credits never expire</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">All features included</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckIcon className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="text-xs">Priority support</span>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      variant={selectedCreditPack === 3 ? "default" : "outline"}
                    >
                      Purchase
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          <div className="text-center mt-8">
            <p className="text-xs sm:text-sm text-muted-foreground">
              All purchases are final. Credits are added to your account immediately and never expire.
            </p>
          </div>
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
