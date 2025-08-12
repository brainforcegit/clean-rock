"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import WelcomeContent from "../upgrade/components/WelcomeContent";

export default function BenefitsPage() {
  const router = useRouter();

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-6">
        <Button 
          onClick={() => router.back()} 
          variant="ghost" 
          size="sm" 
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Your LocalRank Benefits</h1>
        <p className="text-lg text-gray-600">
          Everything included in your LocalRank subscription
        </p>
      </div>

      <WelcomeContent />
    </div>
  );
}