"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Copy, Sparkles, Zap, TrendingUp, CreditCard } from "lucide-react";
import { useRouter } from "next/navigation";

export default function BlackFridayPage() {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Countdown timer to Dec 2, 2025, 11:59 PM PT
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const targetDate = new Date('2025-12-03T07:59:00Z');
      const distance = targetDate.getTime() - now.getTime();

      if (distance > 0) {
        return {
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000)
        };
      }
      return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const navigateToBilling = (plan?: string) => {
    router.push('/dashboard/billing');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <div className="text-center space-y-3 mb-10">
          <Badge variant="outline" className="text-xs sm:text-sm px-3 sm:px-4 py-1 border-primary">
            🎉 Black Friday / Cyber Monday 2025
          </Badge>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
            Own Reddit for 2026
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Limited time offer: Save up to 30% on all plans
          </p>

          {/* Countdown Timer */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 pt-2">
            <span className="text-sm sm:text-base font-semibold">Ends in:</span>
            <div className="flex items-center gap-1.5 bg-primary text-primary-foreground font-bold rounded-lg px-3 sm:px-4 py-1.5 sm:py-2 text-lg sm:text-xl">
              <span>{String(timeLeft.days).padStart(2, '0')}d</span>
              <span>:</span>
              <span>{String(timeLeft.hours).padStart(2, '0')}h</span>
              <span>:</span>
              <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
              <span className="hidden sm:inline">:</span>
              <span className="hidden sm:inline">{String(timeLeft.seconds).padStart(2, '0')}s</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            December 2, 2025 at 11:59pm PT
          </p>
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 max-w-6xl mx-auto">
          {/* SHILL Offer */}
          <div className="border-2 border-border hover:border-primary/50 rounded-lg shadow-md hover:shadow-lg transition-all bg-card p-4">
            <div className="text-center mb-3">
              <div className="mx-auto mb-2 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold">SHILL (DFY)</h3>
              <p className="text-sm font-semibold text-primary">20% OFF All Plans</p>
            </div>

            <div className="space-y-2 mb-3">
              <div className="p-2.5 bg-muted/50 rounded-lg">
                <p className="text-xs font-semibold mb-1">✨ New Customers</p>
                <p className="text-xs text-muted-foreground mb-1.5">Get 20% off with code:</p>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 bg-background px-2 py-1.5 rounded font-mono font-bold text-center text-xs">SHILL20</code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyCode('SHILL20')}
                    className="shrink-0 h-7 w-7 p-0"
                  >
                    {copiedCode === 'SHILL20' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
              <div className="p-2.5 bg-muted/50 rounded-lg">
                <p className="text-xs font-semibold mb-1">🎁 Existing Customers</p>
                <p className="text-xs text-muted-foreground mb-1.5">Keep price + <strong>+50% bonus</strong> mentions:</p>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 bg-background px-2 py-1.5 rounded font-mono font-bold text-center text-xs">SHILLPLUS30</code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyCode('SHILLPLUS30')}
                    className="shrink-0 h-7 w-7 p-0"
                  >
                    {copiedCode === 'SHILLPLUS30' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            </div>

            <Button 
              onClick={() => navigateToBilling('shill')}
              className="w-full"
            >
              View SHILL Plans
            </Button>
          </div>

          {/* Credit Packs Offer */}
          <div className="border-2 border-border hover:border-primary/50 rounded-lg shadow-md hover:shadow-lg transition-all bg-card p-4">
            <div className="text-center mb-3">
              <div className="mx-auto mb-2 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold">Credit Packs</h3>
              <p className="text-sm font-semibold text-primary">30% OFF One-Time Credits</p>
            </div>

            <div className="space-y-1.5 mb-3">
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-500 shrink-0 mt-0.5" />
                <span className="text-xs">Perfect for power users</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-500 shrink-0 mt-0.5" />
                <span className="text-xs">No recurring charges</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-500 shrink-0 mt-0.5" />
                <span className="text-xs">Credits never expire</span>
              </div>
            </div>

            <div className="bg-muted p-2.5 rounded-lg mb-3">
              <p className="text-xs text-muted-foreground mb-1.5 text-center">Use promo code:</p>
              <div className="flex items-center gap-1.5">
                <code className="flex-1 bg-background px-2 py-1.5 rounded font-mono font-bold text-center text-xs">CREDITS30</code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyCode('CREDITS30')}
                  className="shrink-0 h-7 w-7 p-0"
                >
                  {copiedCode === 'CREDITS30' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>

            <Button 
              onClick={() => navigateToBilling('credits')}
              className="w-full"
            >
              Buy Credit Packs
            </Button>
          </div>

          {/* Annual Software Offer */}
          <div className="border-2 border-border hover:border-primary/50 rounded-lg shadow-md hover:shadow-lg transition-all bg-card p-4">
            <div className="text-center mb-3">
              <div className="mx-auto mb-2 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold">Annual Software</h3>
              <p className="text-sm font-semibold text-primary">30% OFF Annual Plans</p>
            </div>

            <div className="space-y-1.5 mb-3">
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-500 shrink-0 mt-0.5" />
                <span className="text-xs">All tiers eligible</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-500 shrink-0 mt-0.5" />
                <span className="text-xs">Monthly at regular price</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-500 shrink-0 mt-0.5" />
                <span className="text-xs">Instant activation</span>
              </div>
            </div>

            <div className="bg-muted p-2.5 rounded-lg mb-3">
              <p className="text-xs text-muted-foreground mb-1.5 text-center">Use promo code:</p>
              <div className="flex items-center gap-1.5">
                <code className="flex-1 bg-background px-2 py-1.5 rounded font-mono font-bold text-center text-xs">ANNUAL30</code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyCode('ANNUAL30')}
                  className="shrink-0 h-7 w-7 p-0"
                >
                  {copiedCode === 'ANNUAL30' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>

            <Button 
              onClick={() => navigateToBilling('annual')}
              className="w-full"
            >
              View Annual Plans
            </Button>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center mt-8 sm:mt-10 space-y-3 pb-8">
          <h2 className="text-xl sm:text-2xl font-bold">Ready to dominate Reddit in 2026?</h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto px-4">
            Don't miss this once-a-year opportunity. All offers valid until December 2, 2025 at 11:59pm PT.
          </p>
          <Button 
            onClick={() => navigateToBilling()}
            size="lg"
            className="text-sm sm:text-base px-6 sm:px-8 mt-2"
          >
            <Zap className="w-4 h-4 mr-2" />
            View All Plans
          </Button>
        </div>
      </div>
    </div>
  );
}
