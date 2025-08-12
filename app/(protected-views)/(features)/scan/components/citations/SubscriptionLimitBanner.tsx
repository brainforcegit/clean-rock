"use client";

import React, { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SubscriptionLimitBannerProps {
  isUnlimitedPlan: boolean;
}

export function SubscriptionLimitBanner({ isUnlimitedPlan }: SubscriptionLimitBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  
  if (dismissed || !isUnlimitedPlan) {
    return null;
  }
  
  return (
    <Alert className="mb-6 bg-amber-50 border-amber-200 relative group">
      <div className="flex items-start">
        <InfoIcon className="h-5 w-5 text-amber-600 mt-0.5 mr-2" />
        <div>
          <AlertTitle className="text-amber-700 pr-6">
            Business Citation Limit
          </AlertTitle>
          <AlertDescription className="text-amber-600 mt-1">
Due to unexpectedly high demand, Unlimited Plans currently include up to 5 business citations per day, with unlimited citations available each month. This daily cap is temporary and helps us ensure consistent service quality for everyone. We're actively working to lift this daily limit soon.
          </AlertDescription>
        </div>
      </div>
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-amber-700 hover:text-amber-800 hover:bg-amber-100 absolute top-2 right-2 opacity-60 group-hover:opacity-100"
        onClick={() => setDismissed(true)}
      >
        <X className="h-4 w-4" />
      </Button>
    </Alert>
  );
}
