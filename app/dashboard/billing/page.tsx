"use client";

import React, { useState, useEffect } from "react";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import { 
  CheckIcon,
  Calendar,
  Sparkles,
  Copy,
  Check
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";

export default function BillingPage() {
  const convexUser = useCurrentConvexUser();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [copied, setCopied] = useState(false);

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
      await navigator.clipboard.writeText('AIRANK30');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const plans = [
    {
      product_name: "Starter",
      amount: 4700, // $47 in cents
      credits: 1400,
      description: "Ideal for 0-1 client",
      features: [
        "1,400 AI ranking credits",
        "Track up to 5 projects", 
        "ChatGPT, Claude, Gemini, Perplexity",
        "Monthly reporting",
        "Email support"
      ],
      isPopular: false
    },
    {
      product_name: "Professional",
      amount: 14700, // $147 in cents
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
      isPopular: true
    },
    {
      product_name: "Enterprise",
      amount: 194700, // $1947 in cents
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
      isPopular: false
    }
  ];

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
        <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-400" />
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
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
      
      {/* Discount Ticker Banner */}
      <div className="w-full bg-accent/80 text-accent-foreground py-3 mb-8 rounded-lg shadow-lg border border-accent/50">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center px-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 animate-pulse" />
            <span className="text-sm font-medium">
              🎉 <strong>Limited Time Offer:</strong> 30% off your first 3 months!
            </span>
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
          
          <div className="flex items-center gap-4">
            {/* Countdown Timer */}
            <div className="flex items-center gap-1 text-xs font-mono bg-background/20 rounded px-2 py-1">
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
                className="flex items-center gap-1 bg-background/20 border border-background/30 rounded px-3 py-1 cursor-pointer hover:bg-background/30 transition-colors"
              >
                <span className="font-mono font-bold text-sm">AIRANK30</span>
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

      {/* Header */}
      <div className="mb-4 text-center flex flex-col justify-center items-center max-w-4xl mx-auto relative">
        <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mt-0 mt-10 text-foreground">Choose Your Plan</h1>
        
        <p className="text-muted-foreground text-sm md:text-base mb-6 md:mb-8 text-center">
          <span className="text-foreground font-bold">Track AI rankings or money back · 90-day guarantee</span>
        </p>
      </div>

      {/* Pricing Plans */}
      <div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-6 w-full max-w-none mt-16" 
        id="pricing-section" 
        data-pricing
      >
        {plans.map((plan) => {
          // Map plan names to subscription tiers
          const planTierMapping: Record<string, string> = {
            'starter': 'free',
            'professional': 'pro', 
            'enterprise': 'enterprise'
          };
          const isCurrentPlan = convexUser.subscriptionTier === planTierMapping[plan.product_name.toLowerCase()];
          
          return (
            <div 
              key={plan.product_name}
              className={`card-lift relative z-0 w-full flex flex-col justify-start items-center gap-y-2 border-2 ${
                isCurrentPlan
                  ? "border-primary shadow-lg shadow-primary/30 bg-primary/5"
                  : plan.isPopular 
                    ? "border-primary shadow-lg shadow-primary/20 bg-card/50" 
                    : "border-border shadow-lg bg-card/50"
              } rounded-lg sm:min-h-[550px] mb-4 sm:mb-0 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02]`}
            >
              {isCurrentPlan && (
                <div className="rounded-t-xl -mt-8 w-[95%] bg-primary text-primary-foreground tracking-normal flex justify-center items-center top-0 right-0 text-xs font-bold py-2">
                  Your Current Plan
                </div>
              )}
              
              {plan.isPopular && !isCurrentPlan && (
                <div className="rounded-t-xl -mt-8 w-[95%] bg-primary/90 text-primary-foreground tracking-normal flex justify-center items-center top-0 right-0 text-xs font-bold py-2">
                  Most Popular
                </div>
              )}

              <div className="flex flex-col justify-start items-start gap-y-2 w-full p-6 flex-1">
                
                <div className="w-full space-y-2 min-h-[140px]">
                  <p className="font-bold text-lg sm:text-xl leading-tight text-foreground">{plan.product_name}</p>

                  <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
                    ${plan.amount / 100}
                    <span className="text-muted-foreground text-base sm:text-lg">/mo</span>
                  </h1>
                  
                  <p className="text-foreground font-medium text-sm leading-snug">{plan.description}</p>
                  <p className="text-muted-foreground text-sm">{plan.credits.toLocaleString()} credits included</p>
                </div>

                <div className="mt-auto w-full">
                  <Button 
                    onClick={() => {
                      if (!isCurrentPlan) {
                        // Handle checkout - placeholder for now
                        console.log('Checkout for:', plan.product_name);
                      }
                    }}
                    disabled={isCurrentPlan} 
                    variant={isCurrentPlan ? "outline" : plan.isPopular ? "default" : "secondary"} 
                    className="w-full mt-2 py-2 sm:py-3 shadow-md"
                  >
                    {isCurrentPlan ? "Current Plan" : "Subscribe"}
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
            href="mailto:support@airank.so"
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
  );
}