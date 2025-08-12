"use client";

import { useRouter } from "next/navigation";
import { Paywall } from "@/components/ui/paywall";

export default function PaywallPage() {
  const router = useRouter();
  
  const handleUpgrade = () => {
    router.push("/upgrade");
  };

  const handleClose = () => {
    router.back();
  };

  return (
    <Paywall
      title="Premium Feature Available"
      description="Get access to all features with our premium plan. Watch this quick demo to see what you're missing."
      loomEmbedUrl="https://www.loom.com/embed/YOUR_LOOM_ID_HERE"
      ctaText="Upgrade Now"
      secondaryText="Maybe Later"
      onCtaClick={handleUpgrade}
      onClose={handleClose}
    />
  );
} 