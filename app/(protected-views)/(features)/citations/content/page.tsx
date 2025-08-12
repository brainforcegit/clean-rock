"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import CitationPromptSettings from "../components/CitationPromptSettings";
import { SubscriptionBanner } from "@/components/ui/subscription-banner";
import { useAuth } from "@/contexts/auth-context";

export default function CitationContentPage() {
  const { user } = useAuth();
  
  // Check if user is premium
  const isPremium = user?.is_premium || 
    (user?.subscription?.plan && user.subscription.plan.toLowerCase() !== 'free');
  const showBanner = !isPremium;

  return (
    <>
      {showBanner && <SubscriptionBanner message="Unlock AI-powered citation content generation. Upgrade now!" tab="growth"/>}
      
      <div className="container max-w-4xl mx-auto py-8 px-4">
        {/* Back button */}
        <div className="mb-6">
          <Link href="/citations">
            <Button variant="ghost" size="sm" className="hover:bg-gray-100">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Citations
            </Button>
          </Link>
        </div>

        {/* Page header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold mb-3">Citation Content Settings</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Customize how AI generates content for your business citations across 350+ directories
          </p>
        </div>

        {/* Citation Prompt Settings Component */}
        <div className="max-w-3xl mx-auto">
          <CitationPromptSettings />
        </div>

        {/* Additional information */}
        <div className="mt-12 text-center text-sm text-gray-500">
          <p>
            Custom prompts help ensure your citations reflect your brand voice and highlight your unique value propositions.
          </p>
        </div>
      </div>
    </>
  );
}