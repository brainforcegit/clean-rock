"use client";

import React, { useState, useEffect } from "react";
import { Copy, Check } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

export function DiscountBanner() {
  const convexUser = useCurrentConvexUser();
  const router = useRouter();
  const pathname = usePathname();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [copied, setCopied] = useState(false);

  // Prefetch billing page on component mount to improve navigation speed
  useEffect(() => {
    router.prefetch('/dashboard/billing');
  }, [router]);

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
      // Redirect to billing page after copying the code
      router.push('/dashboard/billing');
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  // Only show banner for free tier users
  const isFreeTier = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";

  // Update CSS custom property based on banner visibility
  useEffect(() => {
    document.documentElement.style.setProperty('--banner-height', isFreeTier ? '44px' : '0px');
  }, [isFreeTier]);

  // Don't show banner on auth page
  if (pathname === '/auth') {
    return null;
  }

  if (!isFreeTier) {
    return null;
  }

  return (
    <div
      className="fixed top-0 inset-x-0 z-[99] bg-black/80 text-gray-100 dark:bg-gray-200 dark:text-gray-900"
      style={{ height: 'var(--banner-height)' }}
    >
      <div className="w-full h-full max-w-7xl mx-auto px-3 sm:px-4 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6">
        {/* Main offer text + timer */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
          <span className="text-xs sm:text-sm font-medium">
            🎉 <strong>Limited Time:</strong> <span className="hidden sm:inline">30% off your first 3 months!</span><span className="sm:hidden">30% off first 3 months!</span>
          </span>
          <div className="flex items-center gap-1 text-xs sm:text-sm bg-primary-foreground dark:bg-white dark:text-gray-900 text-secondary-foreground font-medium rounded px-2 py-1">
            <span>⏰</span>
            <span>{String(timeLeft.days).padStart(2, '0')}d</span>
            <span>:</span>
            <span>{String(timeLeft.hours).padStart(2, '0')}h</span>
            <span>:</span>
            <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
            <span className="hidden sm:inline">:</span>
            <span className="hidden sm:inline">{String(timeLeft.seconds).padStart(2, '0')}s</span>
          </div>
        </div>
        {/* Code section */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">Code:</span>
          <div
            onClick={copyCode}
            onMouseEnter={() => router.prefetch('/dashboard/billing')}
            className="flex items-center gap-1 bg-primary-foreground text-primary hover:bg-primary-foreground/90 dark:bg-white dark:text-gray-900 dark:hover:bg-white/70 transition-colors rounded-full text-xs sm:text-sm font-medium px-2 sm:px-3 py-1 sm:py-1.5 cursor-pointer min-h-[32px] touch-manipulation"
          >
            <span className="font-mono font-bold">TRACKINGS30</span>
            {copied ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}