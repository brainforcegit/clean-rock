"use client";

import React, { useEffect } from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { useAnalytics } from '@/hooks/use-analytics';

export function AcademyOfferCard() {
  const analytics = useAnalytics();

  useEffect(() => {
    analytics.track('academy_offer_banner_viewed', {
      location: typeof window !== 'undefined' ? window.location.pathname : 'unknown'
    });
  }, [analytics]);

  const handleClick = () => {
    analytics.track('academy_offer_banner_clicked', {
      location: typeof window !== 'undefined' ? window.location.pathname : 'unknown'
    });
  };
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-center gap-3">
          <div className="bg-blue-50 p-2 rounded-full">
            <GraduationCap className="h-5 w-5 text-blue-600" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-900">
              Get <span className="text-blue-600">3 months free</span> <Link href="https://localrank.so/academy/" onClick={handleClick} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 underline">Academy</Link> access
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Included with Growth Plan Unlimited or Enterprise
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}