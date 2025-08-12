'use client'

import { useEffect, useMemo } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useAnalytics } from '@/hooks/use-analytics'
import { Check, ChevronRight, CheckCircle, Sparkles, Calendar, ArrowRight, Play } from 'lucide-react'
import Link from 'next/link'
import { Button } from "@/components/ui/button"
import { Confetti } from "@/components/ui/confetti"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { usePricingTable } from '@/hooks/use-pricing'
import { SafeUser } from "@/types/user"
import { cn } from "@/lib/utils"
import axios from 'axios'
import { CheckoutUrl, CurrentSubscriptionResponse, GmbService, OpenAPI, SubscriptionPlan, SubscriptionsService, LeadsService, LeadCredit } from '@/lib/api'
import { useSubscriptionStore } from './store/subscriptionStore'
import PricingCard from './components/pricingCard'
import planFeaturesData from './plan-features.json'
import FeatureComparisonTable from './components/FeatureComparisonTable'
import RankTrackerFeatureTable from './components/RankTrackerFeatureTable'
import ROICalculator from './components/ROICalculator'
import useSubscriptionLogic from './logic/subscriptionLogic'
import { useToast } from "@/components/hooks/use-toast"
import { AcademyOfferCard } from "@/components/ui/academy-offer-banner"
import Image from "next/image"
import Script from "next/script"
import { CouponTicker } from "@/components/ui/coupon-ticker"
import OneTimeCreditsSlider from './components/OneTimeCreditsSlider'
import WelcomeContent from './components/WelcomeContent'
import { cf } from "@/lib/cf"
import { usePostHog } from '@/hooks/use-posthog'
import { isEligibleForNewPricing } from '@/lib/pricing-eligibility'

export default function NewUpgradePage() {

  const { user } = useAuth();
  const analytics = useAnalytics();

  const searchParams = useSearchParams();
  const router = useRouter();
  const tabParam = searchParams.get("tab");
  const showOneTimePurchase = searchParams.get('one-time-purchase') !== null;
  const sessionId = searchParams.get("session_id");
  const { toast } = useToast();
  const { isFeatureEnabled } = usePostHog(user?.id, user?.email);
  
  // Get all state from store
  const { 
    isLoadingPlans, 
    plansData, 
    interval: storeInterval, 
    typeToggle, 
    setTypeToggle, 
    leadCredits,
    interval,
    setInterval
  } = useSubscriptionStore();


  // Check if user should see the Leads tab
  // Removed restrictions - Leads tab now available to all users
  const showLeadsTab = true;
  
  // Check if single pricing plan should be shown (based on user signup date)
  const isSinglePricingPlan = isEligibleForNewPricing(user?.created_at || user?.date_joined);
  
  useSubscriptionLogic(isSinglePricingPlan);
  
  // Track upgrade page view
  useEffect(() => {
    const activeTab = tabParam || 'rank_tracker';
    
    analytics.events.upgradePageViewed(activeTab, {
      billing_interval: interval,
      is_premium: user?.is_premium || false,
      current_plan: user?.subscription?.plan || 'free',
      has_session_id: !!sessionId,
      is_one_time_purchase: showOneTimePurchase,
    });
    
    // Track successful purchase if session_id is present
    if (sessionId) {
      analytics.events.checkoutCompleted(sessionId, {
        return_tab: activeTab,
      });
    }
  }, [tabParam, interval, sessionId, showOneTimePurchase, analytics, user]);


  const handlePurchaseCredits = async (packageType: string) => {
    try {
      console.log('Initiating purchase for package:', packageType);
      
      toast({
        title: "Purchase Feature Coming Soon",
        description: `${packageType} package purchase will be available soon. Contact support for manual credit addition.`,
      });
    } catch (error) {
      console.error('Error initiating purchase:', error);
      toast({
        title: "Error",
        description: "Failed to initiate purchase. Please try again.",
        variant: "destructive",
      });
    }
  };



  const oneTimePurchasePricing = [
    { credits: 1000, price: 85, discount: "15% off" },
    { credits: 2500, price: 175, discount: "30% off", popular: true },
    { credits: 5000, price: 350, discount: "30% off" },
    { credits: 10000, price: 700, discount: "30% off" },
    { credits: 25000, price: 1750, discount: "30% off" }
  ];

  // Features map for citations plans based on product names
  const citationsFeaturesMap: Record<string, string[]> = {
    "Growth - Starter": [
      "1 Location : Create 450+ citations for only one location",
      "One-click directory submissions",
      "Simple citation management dashboard",
      "Bulk edit/delete citations"
    ],
    "Growth - Professional": [
      "Unlimited Locations : Create 450+ citations for unlimited locations",
      "One-click directory submissions", 
      "Simple citation management dashboard",
      "Bulk edit/delete citations",
      "5,000 lead credits on signup",
      "0 free Local Boosts on LocalRank - Pro",
      "Unlimited Local ContentBoost",
      "Google Business Profile (GBP) AI Autopilot",
      "Review Booster - Farm 5 star reviews on autopilot",
      "VIP Support",
      "1H Private Onboarding",
      "🔜 Limited Organic CTR Campaigns",
      "🔜 LocalAgent: AI email agent"
    ],
    "Growth - Enterprise": [
      "Unlimited Locations : Create 450+ citations for unlimited locations",
      "One-click directory submissions",
      "Simple citation management dashboard", 
      "Bulk edit/delete citations",
      "50,000 lead credits on signup",
      "Unlimited Local Boosts (literally unlimited boosts for all your businesses)",
      "Unlimited Local ContentBoost",
      "Google Business Profile (GBP) AI Autopilot",
      "Review Booster - Farm 5 star reviews on autopilot",
      "VIP Support",
      "1H Private Onboarding",
      "🔜 Unlimited Organic CTR Campaigns",
      "🔜 LocalAgent: AI email agent"
    ],
    // Keep legacy mappings for backward compatibility
    "Citations - Local Plan": [
      "1 Location : Create 450+ citations for only one location",
      "One-click directory submissions",
      "Simple citation management dashboard",
      "Bulk edit/delete citations"
    ],
    "Citations - Unlimited Plan": [
      "Unlimited Locations : Create 450+ citations for unlimited locations",
      "One-click directory submissions", 
      "Simple citation management dashboard",
      "Bulk edit/delete citations",
      "5,000 lead credits on signup",
      "0 free Local Boosts on LocalRank - Pro",
      "Unlimited Local ContentBoost",
      "Google Business Profile (GBP) AI Autopilot",
      "Review Booster - Farm 5 star reviews on autopilot",
      "VIP Support",
      "1H Private Onboarding",
      "🔜 Limited Organic CTR Campaigns",
      "🔜 LocalAgent: AI email agent"
    ],
    "Citations - Enterprise Plan": [
      "Unlimited Locations : Create 450+ citations for unlimited locations",
      "One-click directory submissions",
      "Simple citation management dashboard", 
      "Bulk edit/delete citations",
      "50,000 lead credits on signup",
      "Unlimited Local Boosts (literally unlimited boosts for all your businesses)",
      "Unlimited Local ContentBoost",
      "Google Business Profile (GBP) AI Autopilot",
      "Review Booster - Farm 5 star reviews on autopilot",
      "VIP Support",
      "1H Private Onboarding",
      "🔜 Unlimited Organic CTR Campaigns",
      "🔜 LocalAgent: AI email agent"
    ]
  };

  // Features map for rank tracker plans (placeholder for now)
  const ranktrackerFeaturesMap: Record<string, string[]> = {
    "Starter (RANK TRACKER)": [
      "10,000 Monthly Credits (No rollover)",
      "Unlimited Keyword Tracking"
    ],
    "Business (RANK TRACKER)": [
      "50,000 (Unused credits rollover monthly)", 
      "Unlimited Keyword Tracking",
      "Unlimited Map Scans (within credit limits)",
      "Scheduled Automated Scans",
      "Interactive Dynamic Share URLs",
      "VIP Support",
      "1H Private Onboarding"
    ],
    "Baller (RANK TRACKER)": [
      "150,000 (Unused credits rollover monthly)",
      "Unlimited Keyword Tracking", 
      "Unlimited Map Scans (within credit limits)",
      "Scheduled Automated Scans",
      "White Label Reporting",
      "Bulk Keyword Search",
      "Service Area Business Scans",
      "VIP Support",
      "1H Private Onboarding"
    ]
  };

  // Function to get RankTracker features based on flexible product name matching
  const getRankTrackerFeatures = (productName: string): string[] => {
    // Check for exact matches first
    if (ranktrackerFeaturesMap[productName]) {
      return ranktrackerFeaturesMap[productName];
    }
    
    // Check for partial matches
    const lowerProductName = productName.toLowerCase();
    
    if (lowerProductName.includes('starter')) {
      return ranktrackerFeaturesMap["Starter (RANK TRACKER)"];
    } else if (lowerProductName.includes('business')) {
      return ranktrackerFeaturesMap["Business (RANK TRACKER)"];
    } else if (lowerProductName.includes('baller')) {
      return ranktrackerFeaturesMap["Baller (RANK TRACKER)"];
    }
    
    // Default features if no match found
    return ["Keyword tracking", "Ranking reports", "Basic features"];
  };

  // Features map for leads plans
  const leadsFeaturesMap: Record<string, string[]> = {
    "LocalLeads - Professional": [
      "2,500 leads per month (12,500 credits)",
      "Basic lead search & filtering",
      "Export leads to CSV",
      "Email support"
    ],
    "LocalLeads - Scale": [
      "8,500 leads per month (42,500 credits)",
      "Advanced lead search & filtering",
      "Export leads to CSV",
      "Lead enrichment data",
      "Priority email support"
    ],
    "LocalLeads - Enterprise": [
      "38,000 leads per month (190,000 credits) + CUSTOM scraping",
      "Advanced lead search & filtering",
      "Export leads to CSV",
      "Lead enrichment data",
      "Dedicated account manager",
      "Custom integrations",
      "White-label reporting"
    ]
  };

  // If session_id is present, show thank you content
  if (sessionId) {
    return (
      <div className="w-full bg-gradient-to-b from-gray-50 to-white min-h-screen">
        {sessionId && <Confetti />}
        
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-16 w-16 text-green-500" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Thank You for Your Purchase!</h1>
            <p className="text-lg text-gray-600">
              Welcome to LocalRank! Let's get you started on dominating local search.
            </p>
          </div>

          <WelcomeContent />

          <div className="mt-8 text-center">
            <Button 
              onClick={() => {
                // Remove session_id from URL and stay on the same page
                const newUrl = new URL(window.location.href);
                newUrl.searchParams.delete('session_id');
                window.history.replaceState({}, '', newUrl.toString());
                window.location.reload();
              }}
              variant="link"
              className="text-blue-600 hover:text-blue-700"
            >
              Back to upgrade options
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-gradient-to-b from-gray-50 to-white min-h-screen">
      {/* Coupon Ticker */}
      <CouponTicker />
      
      <div className="py-6 px-4 lg:px-8">

      <div className="mb-4 text-center flex flex-col justify-center items-center max-w-4xl mx-auto relative">
        <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mt-0 mt-10 text-blue-600">Choose Your Plan</h1>
        
        
        <p className="text-gray-600 text-sm md:text-base mb-6 md:mb-8 text-center">
          <span className="text-amber-500 font-bold">Rank higher or money back · 90-day guarantee</span>
        </p>
        
        {/* Link to benefits page - positioned in top right - only show for premium growth or ranktracker plans */}
        {(plansData?.citations?.current_plan !== 'FREE' || plansData?.ranktracker?.current_plan !== 'FREE') && (
          <Link 
            href="/benefits" 
            className="absolute top-0 right-0 text-sm text-gray-500 hover:text-blue-600 transition-colors underline"
            onClick={() => {
              analytics.track('benefits_link_clicked', {
                source: 'upgrade_page',
                active_tab: typeToggle,
              });
            }}
          >
            View benefits
          </Link>
        )}
        
      </div>

      {/* Type Toggle - Hide when single-pricing-plan feature flag is enabled */}
      {!isSinglePricingPlan && (
        <div className="flex justify-center mb-8">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => {
                setTypeToggle('growth');
                analytics.events.pricingTabToggled('growth', typeToggle);
              }}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-all duration-200 flex flex-row justify-center items-center gap-x-2",
                typeToggle === 'growth'
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              )}
            >
              <span>Growth</span>
              {/* <span className='text-xs text-gray-500 bg-gray-200 px-3 rounded-full'>
                {plansData?.citations?.current_plan || null}
              </span> */}
            </button>
            <button
              onClick={() => {
                setTypeToggle('ranktracker');
                analytics.events.pricingTabToggled('ranktracker', typeToggle);
              }}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-all duration-200 flex flex-row justify-center items-center gap-x-2",
                typeToggle === 'ranktracker'
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              )}
            >
              <span>Rank Tracker</span>
              {/* <span className='text-xs text-gray-500 bg-gray-200 px-3 rounded-full'>
                {plansData?.ranktracker?.current_plan || null}
              </span> */}
            </button>
            {showLeadsTab && (
              <button
                onClick={() => {
                  setTypeToggle('leads');
                  analytics.events.pricingTabToggled('leads', typeToggle);
                }}
                className={cn(
                  "px-6 py-3 text-sm font-medium border-b-2 transition-all duration-200 flex flex-row justify-center items-center gap-x-2",
                  typeToggle === 'leads'
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                )}
              >
                <span>Leads (one-time)</span>
              </button>
            )}
            {showOneTimePurchase && (
              <button
                onClick={() => {
                  setTypeToggle('one-time-purchase');
                  analytics.events.pricingTabToggled('one-time-purchase', typeToggle);
                }}
                className={cn(
                  "px-6 py-3 text-sm font-medium border-b-2 transition-all duration-200 flex flex-row justify-center items-center gap-x-2",
                  typeToggle === 'one-time-purchase'
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                )}
              >
                <span>One-Time Purchase</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interval Toggle - Hide for one-time purchase and leads */}
      {typeToggle !== 'one-time-purchase' && typeToggle !== 'leads' && (
        <div className="flex justify-center mb-4">
          <div className="flex gap-2 p-1 bg-muted rounded-lg">
            <Button
              variant={interval === 'monthly' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => {
                setInterval('monthly');
                analytics.events.pricingIntervalToggled('monthly', interval, {
                  active_tab: typeToggle,
                });
              }}
              className="transition-all duration-200"
            >
              Monthly
            </Button>
            <Button
              variant={interval === 'annual' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => {
                setInterval('annual');
                analytics.events.pricingIntervalToggled('annual', interval, {
                  active_tab: typeToggle,
                  discount: typeToggle === 'ranktracker' ? '2 months free' : '6 months free',
                });
              }}
              className="transition-all duration-200 relative"
            >
              Yearly
              {/* <Badge variant="secondary" className="ml-2 bg-orange-500 text-white hover:bg-orange-600 text-xs">
              {typeToggle === 'ranktracker' ? '2 Months Free' : '6 Months Free'}
              </Badge> */}
            </Button>
          </div>
        </div>
      )}

      {typeToggle === 'leads' ? (
        <>
          {/* One-Time Lead Credits Slider */}
          <div className="mt-16 mb-8">
            <OneTimeCreditsSlider />
          </div>
        </>
      ) : typeToggle === 'one-time-purchase' ? (
        <div className="space-y-8">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="mb-4">
              <Image
                src={cf("/images/coins.png")}
                alt="LocalRank Credits"
                width={120}
                height={120}
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">LocalRank Local SEO Credits</h2>
              <p className="text-lg text-gray-600">
                Buy more credits to use on rank scans
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {oneTimePurchasePricing.map((plan, index) => (
              <Card key={index} className={`relative border ${plan.popular ? 'border-blue-500 shadow-lg' : 'border-gray-200'}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-blue-500 text-white px-3 py-1">Most Popular</Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-4">
                  <CardTitle className="text-2xl font-bold">
                    {plan.credits.toLocaleString()} Credits
                  </CardTitle>
                  <div className="space-y-2">
                    <div className="text-3xl font-bold text-gray-900">
                      ${plan.price}
                    </div>
                    <Badge variant="secondary" className="text-green-600 bg-green-50">
                      {plan.discount}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Unlimited Keyword Tracking</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Local SEO Optimization</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Citation Management</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Google Business Profile Optimization</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Local Map Pack Rankings</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>24/7 Customer Support</span>
                    </li>
                  </ul>
                  <Button 
                    className={`w-full ${plan.popular ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-900 hover:bg-gray-800'} text-white`}
                    onClick={() => {
                      analytics.track('one_time_credits_clicked', {
                        credits: plan.credits,
                        price: plan.price,
                        discount: plan.discount,
                        is_popular: plan.popular,
                      });
                      
                      toast({
                        title: "Coming Soon",
                        description: "One-time purchase functionality will be available soon.",
                      });
                    }}
                  >
                    Purchase Credits
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <>
        <div 
          className={cn(
            'grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-6 w-full max-w-none mt-16',
            isSinglePricingPlan ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          )} 
          id="pricing-section" 
          data-pricing>
          {isLoadingPlans ? (
            <div className="col-span-full flex min-h-[400px] items-center justify-center w-full">
              <div className="text-center">
                <div className="mb-4 size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto"></div>
                <p className="text-gray-600 text-sm">Loading pricing information...</p>
              </div>
            </div>
          ) : (
            (() => {
              // Use 'any' type since v2 response has different structure than v1
              const plansDataAny = plansData as any;
              
              // Use v2 API structure when feature flag is enabled, otherwise use v1
              console.log("🔥 DEBUG: plansData:", plansData);
              console.log("🔥 DEBUG: isSinglePricingPlan:", isSinglePricingPlan);
              console.log("🔥 DEBUG: typeToggle:", typeToggle);
              
              const plansSource = isSinglePricingPlan 
                ? plansDataAny?.v2_growth 
                : plansDataAny?.[typeToggle === 'growth' ? 'citations' : 'ranktracker'];
              
              console.log("🔥 DEBUG: plansSource:", plansSource);
              const sortedPlans = plansSource?.checkout_urls
                ?.filter((p: any) => p.interval === (interval === 'annual' ? 'year' : 'month'))
                ?.sort((a: any, b: any) => a.amount - b.amount) || [];

              // Get user's current plan price_id – minimal version-aware
              const currentPlanPriceId: string | undefined = isSinglePricingPlan
                ? plansSource?.current_plan?.price_id // v2
                : plansSource?.price_id;              // v1

              // Check if user has an active subscription to any available plan
              const hasActiveSubscription = sortedPlans.some((plan: any) => plan.price_id === currentPlanPriceId);

              // Find current plan index in sorted array
              const currentPlanIndex = sortedPlans.findIndex((plan: any) => plan.price_id === currentPlanPriceId);
              
              // Determine which plan should be marked as popular
              let popularPlanIndex: number;
              if (hasActiveSubscription && currentPlanIndex >= 0) {
                // For existing subscribers: highlight the next tier up (upsell)
                popularPlanIndex = currentPlanIndex + 1;
              } else if (isSinglePricingPlan) {
                // For v2 pricing: highlight LocalGrowth - PRO if it exists
                const proPlanIndex = sortedPlans.findIndex((plan: any) => 
                  plan.product_name === 'LocalGrowth - PRO'
                );
                popularPlanIndex = proPlanIndex >= 0 ? proPlanIndex : Math.floor(sortedPlans.length / 2);
              } else {
                // For non-subscribers: highlight the middle tier as recommended
                popularPlanIndex = Math.floor(sortedPlans.length / 2);
              }
              
              const plans = sortedPlans.map((plan: CheckoutUrl, index: number) => {
                const isCurrentPlan = plan.price_id === currentPlanPriceId;
                const isPopular = index === popularPlanIndex;
                
                // Get features based on product type and name
                let planFeatures: string[];
                if (isSinglePricingPlan) {
                  // V2 unified plans use features from JSON
                  const v2FeaturesMap: Record<string, string[]> = planFeaturesData.citations;
                  planFeatures = v2FeaturesMap[plan.product_name] || planFeaturesData.default;
                } else if (typeToggle === 'growth') {
                  planFeatures = citationsFeaturesMap[plan.product_name] || ["Citation management", "Directory submissions", "Dashboard access"];
                } else {
                  planFeatures = getRankTrackerFeatures(plan.product_name);
                }
                
                return (
                  <PricingCard 
                    isCurrentPlan={isCurrentPlan}
                    isPopular={isPopular}
                    key={index} 
                    {...plan} 
                    features={planFeatures}
                    onCheckout={(planName, price) => {
                      analytics.events.checkoutInitiated(planName, typeToggle, price, {
                        billing_interval: interval,
                        is_popular: isPopular,
                        is_upsell: hasActiveSubscription && currentPlanIndex >= 0,
                        current_plan: plansSource?.current_plan || 'free',
                      });
                    }}
                  />
                );
              });
              
              // Add Enterprise card as 4th card for Growth tab - Commented out as requested
              /* if (typeToggle === 'growth') {
                plans.push(
                  <div key="enterprise" className="card-lift relative z-0 border-2 border-gray-300 shadow-lg rounded-lg bg-gradient-to-b from-gray-50 to-white p-6 flex flex-col">
                    <div className="flex-1">
                      <p className="font-bold mb-2 text-xl leading-tight text-gray-900">Enterprise</p>
                      <p className="text-gray-600 font-medium text-sm leading-snug mb-4">
                        For organizations that need tailored solutions
                      </p>
                      
                      // Social Proof Section
                      <div className="mb-6 p-3 bg-blue-50 rounded-lg">
                        <p className="text-xs text-blue-900 font-semibold mb-2">Trusted by 50+ agencies</p>
                        <div className="flex items-center gap-2 text-xs text-blue-700">
                          <span className="font-medium">Including:</span>
                          <span>SEO Agencies</span>
                          <span>•</span>
                          <span>Marketing Firms</span>
                        </div>
                      </div>
                      
                      <div className="mb-6">
                        <p className="font-semibold text-gray-900 mb-3">All in Professional, plus:</p>
                        <div className="text-gray-800 font-medium text-sm leading-snug space-y-2">
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>Unlimited citations</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>Unlimited rank tracking</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>Custom integrations</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>White-label reporting</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>API access</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>Priority support</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>Dedicated account manager</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" />
                            <span>Custom SLA</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      onClick={() => {
                        analytics.track('enterprise_demo_clicked', {
                          source: 'upgrade_page',
                          tab: 'growth'
                        });
                        window.open('https://calendly.com/buildfastnow/custom-strategy-session-localrank', '_blank');
                      }}
                      className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white mt-auto"
                    >
                      Book a demo
                    </Button>
                  </div>
                );
              } */
              
              return plans;
            })()
          )}
        </div>
        </>
      )}

      {/* Credits Footnote - Only show for RankTracker tab */}
      {typeToggle === 'ranktracker' && (
        <div className="text-center my-4">
          <p className="text-sm text-gray-600">
            *1 pin = 5 credits. Unused credit allotment expires at the end of each billing cycle, except for Business and Baller plans.
          </p>
        </div>
      )}

      {/* Custom Solutions Link - Only show for Growth and RankTracker tabs */}
      {(typeToggle === 'growth' || typeToggle === 'ranktracker') && (
        <div className="text-center mt-8 mb-4">
          <p className="text-sm text-gray-500">
            Need a custom solution? <a 
              href="https://calendly.com/buildfastnow/custom-strategy-session-localrank" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 underline"
              onClick={() => {
                analytics.track('custom_solution_link_clicked', {
                  source: 'upgrade_page',
                  tab: typeToggle
                });
              }}
            >
              Book a call
            </a>
          </p>
        </div>
      )}

      {/* Plan Change Component - Below Pricing Table */}
      <div className="my-8 text-center">
        <div className="p-6 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg inline-block w-full max-w-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <div className="shrink-0 mx-auto sm:mx-0">
              <img
                src={cf("/images/jacky.jpg")}
                alt="Jackie"
                className="size-20 rounded-full object-cover border-2 border-white shadow-md"
              />
            </div>
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-semibold text-blue-900 mb-1">
                  {typeToggle === "ranktracker" ? "Need More Credits for Scans?" : 
                   typeToggle === "leads" ? "Need More Lead Credits?" : "Want to cancel your plan?"}
                </h3>
                <p className="text-sm text-blue-700">
                  {typeToggle === "ranktracker" ? "Add more credits or change your plan anytime" : 
                   typeToggle === "leads" ? "Upgrade your leads plan or change anytime" : "You can cancel or manage your plan anytime"}
                </p>
              </div>
              <Button
                onClick={() => {
                  try {
                    window.open(`https://billing.stripe.com/p/login/eVa02j5reaL2c6caEE?prefilled_email=${encodeURIComponent(user?.email || '')}`, '_blank');
                  } catch (error) {
                    console.error('Error opening Stripe portal:', error);
                    toast({
                      title: "Error",
                      description: "Failed to open subscription management. Please try again.",
                      variant: "destructive",
                    });
                  }
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium whitespace-nowrap mx-auto sm:mx-0"
              >
                Manage Subscription
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Comparison Table - Only show for Growth tab */}
      {typeToggle === 'growth' && (
        <div className="my-8 py-8">
          <FeatureComparisonTable />
        </div>
      )}

      {/* Rank Tracker Feature Table - Only show for RankTracker tab */}
      {typeToggle === 'ranktracker' && (
        <div className="my-8 py-8">
          <RankTrackerFeatureTable />
        </div>
      )}

      {/* Academy Offer Card - Show after feature tables, before ROI Calculator */}
      {(typeToggle === 'growth' || typeToggle === 'ranktracker') && (
        <div className="my-8">
          <AcademyOfferCard />
        </div>
      )}

      {/* ROI Calculator - Show after feature tables for Growth and RankTracker tabs */}
      {(typeToggle === 'growth' || typeToggle === 'ranktracker') && (
        <ROICalculator typeToggle={typeToggle} />
      )}

      {/* Support/Features Section */}
      <div id="benefits" className="mt-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-white py-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-red-50 p-2 rounded-full">
              <span role="img" aria-label="heart" className="text-3xl">❤️</span>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Support the mission</h2>
          <p className="text-lg text-amber-700 mb-4">We're a small team of 2 of SEO bois, completely self-funded.</p>
          
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Help fund future features:</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-left">
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Social SEO Tools</h4>
              <p className="text-sm text-gray-600">Social media integration for local visibility</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Multi-Language</h4>
              <p className="text-sm text-gray-600">Multi-language local SEO optimization</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">AI Insights</h4>
              <p className="text-sm text-gray-600">Smart SEO recommendations</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Analytics</h4>
              <p className="text-sm text-gray-600">Deep performance insights</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Reviews</h4>
              <p className="text-sm text-gray-600">Review monitoring & management</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Reports</h4>
              <p className="text-sm text-gray-600">Custom branded reports</p>
            </div>
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">Your support helps us maintain and improve the #1 Local SEO platform</p>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="my-16 border-t border-gray-200"></div>

      {/* Video Section */}
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-8">Here's what people are saying:</h2>
        <div className="mb-4 flex justify-center">
          <div className="flex gap-1">
            {[...Array(5)].map((_, i) => (
              <svg key={i} className="size-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
        </div>
        <div className="w-full">
          <div className="senja-embed" data-id="dec8fe52-8c8c-4abc-b313-609f0223cf8d" data-mode="shadow" data-lazyload="false" style={{ display: 'block', width: '100%' }}></div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="max-w-4xl mx-auto px-4 pb-16 mt-16">
        <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">Missing a feature you need?</h3>
            <p className="text-gray-600">
              Just let us know! Drop a message in the chat (bottom right) and we'll likely add it if it helps you rank better or make more money. We're always adding new features based on what our users ask for.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">How do I get started with rank tracking?</h3>
            <p className="text-gray-600">
              Choose a premium plan above that fits your needs - the more locations and keywords you want to track, the bigger plan you'll need. Once you subscribe, you'll get immediate access to start tracking your rankings.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">How do I get started with citations?</h3>
            <p className="text-gray-600">
              Head over to the "Citations" tab above and pick a plan. This tool automatically creates and manages your business listings across the web - it's the easiest way to boost your local SEO without the headache of doing it manually.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">How do I get started with leads?</h3>
            <p className="text-gray-600">
              Choose a leads plan above that fits your business needs. The leads tool helps you find and connect with potential clients in your area automatically, making it easier to grow your local business.
            </p>
          </div>
        </div>
      </div>
      
      {/* Social Proof Section */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            <span className="text-orange-600">500+ paid users</span> are crushing on Local SEO
          </h2>
          <p className="text-lg text-gray-600 mb-12">
            More than 100 reviews on Google, Trustpilot, and G2
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            {/* Google */}
            <div className="flex flex-col items-center">
              <div className="mb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-4xl font-bold text-blue-500">G</span>
                  <span className="text-4xl font-bold text-red-500">o</span>
                  <span className="text-4xl font-bold text-yellow-500">o</span>
                  <span className="text-4xl font-bold text-blue-500">g</span>
                  <span className="text-4xl font-bold text-green-500">l</span>
                  <span className="text-4xl font-bold text-red-500">e</span>
                </div>
              </div>
              <div className="flex items-center">
                <span className="text-2xl font-bold text-gray-900 mr-2">4.9</span>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                    </svg>
                  ))}
                </div>
              </div>
            </div>

            {/* Trustpilot */}
            <div className="flex flex-col items-center">
              <div className="mb-4">
                <div className="text-2xl font-bold text-green-600">Trustpilot</div>
              </div>
              <div className="flex items-center">
                <span className="text-2xl font-bold text-gray-900 mr-2">4.8</span>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-5 h-5 text-green-500 fill-current" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                    </svg>
                  ))}
                </div>
              </div>
            </div>

            {/* G2 */}
            <div className="flex flex-col items-center">
              <div className="mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-2xl">G2</span>
                </div>
              </div>
              <div className="flex items-center">
                <span className="text-2xl font-bold text-gray-900 mr-2">4.9</span>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                    </svg>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Testimonials Section */}
      <div className="py-16 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              See What Our Customers Are Saying
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Real stories from businesses that have transformed their local rankings with LocalRank
            </p>
          </div>
          
          {/* Senja Video Testimonials Widget */}
          <div className="max-w-6xl mx-auto">
            <div className="senja-embed" data-id="cfa6ca8c-b40a-457c-a352-7c3d6bacdf26" data-mode="shadow" data-lazyload="false" style={{ display: 'block', width: '100%' }}></div>
          </div>
        </div>
      </div>


      {/* Back to Top Button */}
      <div className="py-8 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
            Back to Top
          </button>
        </div>
      </div>

      {/* Senja Widget Scripts */}
      <Script 
        src="https://widget.senja.io/widget/dec8fe52-8c8c-4abc-b313-609f0223cf8d/platform.js" 
        type="text/javascript" 
        strategy="lazyOnload"
      />
      <Script 
        src="https://widget.senja.io/widget/cfa6ca8c-b40a-457c-a352-7c3d6bacdf26/platform.js" 
        type="text/javascript" 
        async
      />
      </div>
    </div>
  )
}
