"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useSearchParams } from "next/navigation";
import ScanComponent from "./components/ScanComponent";
import { SubscriptionBanner } from "@/components/ui/subscription-banner";

export default function ScanPage() {
  const { user } = useAuth();
  const [showBanner, setShowBanner] = useState(false);
  
  useEffect(() => {
    // Check if user is premium
    const isPremium = user?.is_premium || 
                     (user?.subscription?.plan && user.subscription.plan.toLowerCase() !== 'free');
    setShowBanner(!isPremium);
  }, [user]);
  
  return (
    <>
      {showBanner && <SubscriptionBanner message="Unlock more credits for real scans..Upgrade your plan." />}
      <div className="container mx-auto py-8">
        <ScanComponent />
      </div>
    </>
  );
}  