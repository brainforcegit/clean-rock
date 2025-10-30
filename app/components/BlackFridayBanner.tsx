"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

export function BlackFridayBanner() {
  const router = useRouter();
  const pathname = usePathname();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [currentState, setCurrentState] = useState(0); // 0, 1, 2 for 3 states

  // Countdown timer to Dec 2, 2025, 11:59 PM PT
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      // Dec 2, 2025, 11:59 PM PT = Dec 3, 2025, 7:59 AM UTC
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

  // Cycle through 3 states - switch every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentState((prev) => (prev + 1) % 3);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Update CSS custom property for banner height
  useEffect(() => {
    document.documentElement.style.setProperty('--banner-height', '44px');
  }, []);

  // Don't show banner on auth page
  if (pathname === '/auth') {
    return null;
  }

  const handleBannerClick = () => {
    router.push('/dashboard/blackfriday');
  };

  return (
    <div
      onClick={handleBannerClick}
      className="fixed top-0 inset-x-0 z-[99] bg-black/80 text-gray-100 dark:bg-gray-200 dark:text-gray-900 cursor-pointer hover:bg-black/90 dark:hover:bg-gray-300 transition-colors"
      style={{ height: 'var(--banner-height)' }}
    >
      <div className="w-full h-full max-w-7xl mx-auto px-3 sm:px-4 flex items-center justify-center relative overflow-hidden">
        {/* State 1: Own Reddit for 2026 */}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ${
            currentState === 0 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <span className="text-xs sm:text-sm font-medium flex items-center gap-1.5">
            <strong>Own</strong> 
            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
            </svg>
            <strong>for 2026</strong>
          </span>
        </div>

        {/* State 2: Discount Offers */}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ${
            currentState === 1 ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          <span className="text-xs sm:text-sm font-medium text-center">
            <strong>Black Friday:</strong> <span className="hidden sm:inline">20% off SHILL • 30% off Credits • 30% off Annual Software</span>
            <span className="sm:hidden">Up to 30% Off All Plans!</span>
          </span>
        </div>

        {/* State 3: Countdown Timer */}
        <div
          className={`absolute inset-0 flex items-center justify-center gap-3 transition-all duration-700 ${
            currentState === 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <span className="text-xs sm:text-sm font-medium">⏰ Ends in:</span>
          <div className="flex items-center gap-1 text-xs sm:text-sm bg-primary-foreground dark:bg-white dark:text-gray-900 text-secondary-foreground font-medium rounded px-2 py-1">
            <span>{String(timeLeft.days).padStart(2, '0')}d</span>
            <span>:</span>
            <span>{String(timeLeft.hours).padStart(2, '0')}h</span>
            <span>:</span>
            <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
            <span className="hidden sm:inline">:</span>
            <span className="hidden sm:inline">{String(timeLeft.seconds).padStart(2, '0')}s</span>
          </div>
        </div>
      </div>
    </div>
  );
}
