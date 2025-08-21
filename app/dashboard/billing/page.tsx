"use client";

import React, { useState, useEffect } from "react";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import {
  CheckIcon,
  Sparkles,
  Copy,
  Check
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { toast } from "sonner";
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useDjangoUserId } from '../../store/djangoUserIdStore';

type PlanType = {
  product_name: string;
  amount: number;
  credits: number;
  description: string;
  features: string[];
  isPopular: boolean;
  tier: string;
  savings: string | null;
};

const monthlyPlans: PlanType[] = [
  {
    product_name: "Professional",
    amount: 14700, // $147/month
    credits: 5500,
    description: "Ideal for 1-5 clients",
    features: [
      "5,500 AI ranking credits",
      "Track up to 20 projects",
      "All AI search platforms",
      "Weekly reporting",
      "Priority support",
      "Advanced analytics"
    ],
    isPopular: false, // Will be set dynamically
    tier: 'pro',
    savings: null
  },
  {
    product_name: "Enterprise",
    amount: 194700, // $1947/month
    credits: 69000,
    description: "Ideal for 10+ clients",
    features: [
      "69,000 AI ranking credits",
      "Unlimited projects",
      "All AI search platforms",
      "Daily reporting",
      "Dedicated support",
      "1 press release (manual)",
      "5 upvoted Reddit comments",
      "White-label reporting"
    ],
    isPopular: false, // Will be set dynamically
    tier: 'enterprise',
    savings: null
  }
];

const yearlyPlans: PlanType[] = [
  {
    product_name: "Professional",
    amount: 147000, // $1470/year (2 months free)
    credits: 5500,
    description: "Ideal for 1-5 clients",
    features: [
      "5,500 AI ranking credits",
      "Track up to 20 projects",
      "All AI search platforms",
      "Weekly reporting",
      "Priority support",
      "Advanced analytics"
    ],
    isPopular: false, // Will be set dynamically
    tier: 'pro',
    savings: '2 months free'
  },
  {
    product_name: "Enterprise",
    amount: 1947000, // $19470/year (2 months free)
    credits: 69000,
    description: "Ideal for 10+ clients",
    features: [
      "69,000 AI ranking credits",
      "Unlimited projects",
      "All AI search platforms",
      "Daily reporting",
      "Dedicated support",
      "1 press release (manual)",
      "5 upvoted Reddit comments",
      "White-label reporting"
    ],
    isPopular: false, // Will be set dynamically
    tier: 'enterprise',
    savings: '2 months free'
  }
];

export default function BillingPage() {
  const convexUser = useCurrentConvexUser();
  const { djangoUserId } = useDjangoUserId();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [copied, setCopied] = useState(false);
  const [interval, setIntervalState] = useState<'monthly' | 'annual'>('annual');
  const [isGrantingPlan, setIsGrantingPlan] = useState(false);

  // Mutation to update user subscription tier
  const updateUserSubscriptionTier = useMutation(api.users.updateUserSubscriptionTier);

  // Always default to yearly on page load for better conversion
  // Note: We don't sync with user's current interval because we want to promote yearly plans

  // Function to determine which plans should be "most popular" based on user's current plan
  const getPlansWithUpsell = (basePlans: PlanType[]) => {
    const userTier = convexUser?.subscriptionTier || 'free';
    const userInterval = convexUser?.subscriptionInterval || 'annual';

    return basePlans.map(plan => {
      let isPopular = false;

      if (userTier === 'free') {
        // Free users: Professional plan (both monthly & yearly) should be most popular
        isPopular = plan.tier === 'pro';
      } else if (userTier === 'pro' && userInterval === 'monthly' && interval === 'annual') {
        // Pro monthly users: Professional yearly should be most popular (upsell to yearly)
        isPopular = plan.tier === 'pro';
      } else if (userTier === 'pro' && userInterval === 'annual' && interval === 'annual') {
        // Pro yearly users: Enterprise yearly should be most popular (upsell to next tier)
        isPopular = plan.tier === 'enterprise';
      }

      return { ...plan, isPopular };
    });
  };

  // Computed plans based on interval with dynamic upsell logic
  const basePlans = interval === 'annual' ? yearlyPlans : monthlyPlans;
  const plans = getPlansWithUpsell(basePlans);

  // Countdown timer (similar to LocalRank - resets weekly)
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();

      // Check if we have a stored end time, otherwise create one
      const storedEndTime = localStorage.getItem('discountEndTime');
      let targetDate;

      if (storedEndTime) {
        targetDate = new Date(parseInt(storedEndTime));
        // If stored time has passed, create a new one
        if (targetDate.getTime() <= now.getTime()) {
          targetDate = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)); // 7 days from now
          localStorage.setItem('discountEndTime', targetDate.getTime().toString());
        }
      } else {
        // Create new 7-day countdown
        targetDate = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
        localStorage.setItem('discountEndTime', targetDate.getTime().toString());
      }

      const distance = targetDate.getTime() - now.getTime();

      if (distance > 0) {
        return {
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000)
        };
      } else {
        // Time expired, reset for another 7 days
        const newTargetDate = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
        localStorage.setItem('discountEndTime', newTargetDate.getTime().toString());
        const newDistance = newTargetDate.getTime() - now.getTime();
        return {
          days: Math.floor(newDistance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((newDistance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((newDistance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((newDistance % (1000 * 60)) / 1000)
        };
      }
    };

    // Initial calculation
    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText('TRACKINGS30');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const handleSubscribe = async (planName: string, tier: string) => {
    if (!djangoUserId) {
      toast.error('User not authenticated. Please login again.');
      return;
    }

    setIsGrantingPlan(true);
    try {
      await updateUserSubscriptionTier({
        djangoUserId: djangoUserId,
        subscriptionTier: tier as any,
        subscriptionInterval: interval
      });

      toast.success(`Successfully subscribed to ${planName}!`);

      // Optional: Redirect to dashboard after successful subscription
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);

    } catch (error: any) {
      console.error('Subscription error:', error);
      toast.error('Failed to subscribe. Please try again.');
    } finally {
      setIsGrantingPlan(false);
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

  if (!convexUser) {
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

  return (
    <>
      {/* Full-width Discount Ticker Banner - Top of page */}
      <div className="w-full promo-banner py-3 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span className="text-sm font-medium">
                🎉 <strong>Limited Time Offer:</strong> 30% off your first 3 months!
              </span>
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>

            <div className="flex items-center gap-3">
              {/* Countdown Timer */}
              <div className="flex items-center gap-1 text-xs font-mono promo-banner-timer rounded px-2 py-1">
                <span>⏰</span>
                <span>{String(timeLeft.days).padStart(2, '0')}d</span>
                <span>:</span>
                <span>{String(timeLeft.hours).padStart(2, '0')}h</span>
                <span>:</span>
                <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
                <span>:</span>
                <span>{String(timeLeft.seconds).padStart(2, '0')}s</span>
              </div>

              {/* Code Box */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium">Code:</span>
                <div
                  onClick={copyCode}
                  className="flex items-center gap-1 promo-banner-code rounded px-3 py-1 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <span className="font-mono font-bold text-sm">TRACKINGS30</span>
                  {copied ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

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
            <div className="flex gap-2 p-1 bg-muted rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIntervalState('annual')}
                className={`transition-all duration-200 relative ${interval === 'annual'
                    ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }`}
              >
                Yearly
                <Badge variant="secondary" className="ml-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs">
                  2 Months Free
                </Badge>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIntervalState('monthly')}
                className={`transition-all duration-200 ${interval === 'monthly'
                    ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }`}
              >
                Monthly
              </Button>
            </div>
          </div>
        </div>

        {/* Pricing Plans */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mx-auto mt-16"
          id="pricing-section"
          data-pricing
        >
          {plans.map((plan) => {
            const isCurrentPlan = convexUser.subscriptionTier === plan.tier &&
              convexUser.subscriptionInterval === interval;

            return (
              <div
                key={plan.product_name}
                className={`card-lift relative z-0 w-full flex flex-col justify-start items-center gap-y-2 ${isCurrentPlan
                    ? "border-2 border-border shadow-lg bg-card/50"
                    : plan.isPopular
                      ? "shadow-lg bg-card/50 border border-border "
                      : "border-2 border-border shadow-lg bg-card/50"
                  } rounded-lg sm:min-h-[550px] mb-4 sm:mb-0 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02]`}
              >

                {plan.isPopular && !isCurrentPlan && (
                  <div className="rounded-t-md rounded-bl-0 -mt-6 w-48 -left-[2px] absolute bg-primary text-primary-foreground border border-primary/20 tracking-normal flex justify-center items-center text-xs font-bold py-1">
                    Most Popular
                  </div>
                )}

                <div className="flex flex-col justify-start items-start gap-y-2 w-full p-6 flex-1">

                  <div className="w-full space-y-2 min-h-[140px]">
                    <p className="font-bold text-lg sm:text-xl leading-tight text-foreground">{plan.product_name}</p>

                    <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
                      ${plan.amount / 100}
                      <span className="text-muted-foreground text-base sm:text-lg">/{interval === 'monthly' ? 'mo' : 'yr'}</span>
                    </h1>
                    {plan.savings && (
                      <Badge variant="secondary" className="dark:text-primary-foreground text-xs mt-1">
                        {plan.savings}
                      </Badge>
                    )}

                    <p className="text-foreground font-medium text-sm leading-snug">{plan.description}</p>
                    <p className="text-muted-foreground text-sm">{plan.credits.toLocaleString()} credits included</p>
                  </div>

                  <div className="mt-auto w-full">
                    <Button
                      onClick={() => {
                        if (!isCurrentPlan) {
                          handleSubscribe(plan.product_name, plan.tier);
                        }
                      }}
                      disabled={isCurrentPlan || isGrantingPlan}
                      variant={isCurrentPlan ? "outline" : "3d-enhanced"}
                      className="w-full mt-2 py-2 sm:py-3 shadow-md"
                    >
                      {isCurrentPlan ? "Current Plan" : isGrantingPlan ? "Processing..." : "Subscribe"}
                    </Button>
                  </div>

                  <div className="flex flex-row justify-start items-start gap-x-2 mt-6 flex-1">
                    <div className="text-foreground font-medium text-sm leading-snug flex flex-col justify-start items-start gap-y-2 w-full">
                      {plan.features?.map((feature, featureIndex) => (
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

        {/* Custom Solutions Link */}
        <div className="text-center mt-8 mb-4">
          <p className="text-sm text-muted-foreground">
            Need a custom solution? <a
              href="mailto:support@trackings.ai"
              className="text-primary hover:text-primary/80 underline"
            >
              Contact us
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
