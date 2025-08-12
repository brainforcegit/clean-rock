"use client";

import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Sparkles, Check } from "lucide-react";
import Link from "next/link";
import { useAnalytics } from "@/hooks/use-analytics";

export default function WhatsNewPage() {
  const analytics = useAnalytics();

  useEffect(() => {
    analytics.track('whats_new_page_viewed');
  }, [analytics]);

  const handleFeatureClick = (feature: string, href: string) => {
    analytics.track('whats_new_feature_clicked', {
      feature,
      href,
      is_coming_soon: feature.includes('COMING SOON')
    });
  };

  const handleWalkthroughClick = () => {
    analytics.track('whats_new_walkthrough_clicked', {
      video_url: 'https://www.youtube.com/watch?v=IrEhEQ9oSEk&'
    });
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <Link href="/extra">
          <Button variant="ghost" size="sm" className="hover:bg-gray-100">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Extra
          </Button>
        </Link>
      </div>

      <div className="mb-8 text-center">
        <div className="mb-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <Sparkles className="h-4 w-4 mr-1" />
            Latest Updates
          </span>
        </div>
        <h1 className="text-3xl font-bold mb-3">What's New</h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Stay up to date with the latest features, improvements, and updates to LocalRank
        </p>
      </div>

      <div className="space-y-1.5 py-3 sm:py-4">
        <Link 
          href="/citations" 
          className="group py-2 sm:py-3 px-3 sm:px-4 rounded-lg hover:bg-gray-50 transition-colors flex gap-2 sm:gap-3"
          onClick={() => handleFeatureClick('Citations Expansion', '/citations')}
        >
          <Check className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-gray-900 text-sm mb-0.5 sm:mb-1 group-hover:text-gray-700 transition-colors">Citations Expansion</h4>
            <p className="text-xs text-gray-600">100+ new domains added</p>
          </div>
        </Link>

        <Link 
          href="/history" 
          className="group py-2 sm:py-3 px-3 sm:px-4 rounded-lg hover:bg-gray-50 transition-colors flex gap-2 sm:gap-3"
          onClick={() => handleFeatureClick('Improved Scan History', '/history')}
        >
          <Check className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-gray-900 text-sm mb-0.5 sm:mb-1 group-hover:text-gray-700 transition-colors">Improved Scan History</h4>
            <p className="text-xs text-gray-600">Enhanced tracking tools</p>
          </div>
        </Link>

        <Link 
          href="/leads" 
          className="group py-2 sm:py-3 px-3 sm:px-4 rounded-lg hover:bg-gray-50 transition-colors flex gap-2 sm:gap-3"
          onClick={() => handleFeatureClick('Local Leads Database', '/leads')}
        >
          <Check className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-gray-900 text-sm mb-0.5 sm:mb-1 group-hover:text-gray-700 transition-colors">Local Leads Database</h4>
            <p className="text-xs text-gray-600">Find clients by location</p>
          </div>
        </Link>

        <Link 
          href="/business" 
          className="group py-2 sm:py-3 px-3 sm:px-4 rounded-lg hover:bg-gray-50 transition-colors flex gap-2 sm:gap-3"
          onClick={() => handleFeatureClick('Business Audit (COMING SOON)', '/business')}
        >
          <Check className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-0.5 sm:mb-1">
              <h4 className="font-medium text-gray-900 text-sm group-hover:text-gray-700 transition-colors">Business Audit</h4>
              <div className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full font-medium">
                COMING SOON
              </div>
            </div>
            <p className="text-xs text-gray-600">Review and citation audits</p>
          </div>
        </Link>

        <Link 
          href="/review-booster" 
          className="group py-2 sm:py-3 px-3 sm:px-4 rounded-lg hover:bg-gray-50 transition-colors flex gap-2 sm:gap-3"
          onClick={() => handleFeatureClick('Review Booster (COMING SOON)', '/review-booster')}
        >
          <Check className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-0.5 sm:mb-1">
              <h4 className="font-medium text-gray-900 text-sm group-hover:text-gray-700 transition-colors">Review Booster</h4>
              <div className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full font-medium">
                COMING SOON
              </div>
            </div>
            <p className="text-xs text-gray-600">Automated review follow-ups</p>
          </div>
        </Link>
      </div>
      
      <div className="pt-3 sm:pt-4 border-t border-gray-100 mt-8">
        <p className="text-xs sm:text-sm text-gray-600 text-center mb-2 sm:mb-3">
          Explore features above
        </p>
        <p className="text-xs text-gray-500 text-center">
          <a 
            href="https://www.youtube.com/watch?v=IrEhEQ9oSEk&" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline"
            onClick={handleWalkthroughClick}
          >
            Watch walkthrough
          </a>
        </p>
      </div>
    </div>
  );
}
