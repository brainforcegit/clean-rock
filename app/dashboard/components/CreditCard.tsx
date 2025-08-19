"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CreditCard, Sparkles, ArrowUpRight } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import Link from "next/link";

export function CreditCardComponent() {
  const convexUser = useCurrentConvexUser();
  
  if (!convexUser) return null;

  const creditsUsed = convexUser.currentCycleCreditsConsumed || 0;
  const creditsAvailable = convexUser.currentCycleCreditsAvailable || 0;
  const totalCredits = creditsUsed + creditsAvailable;
  const progressPercentage = totalCredits > 0 ? (creditsUsed / totalCredits) * 100 : 0;
  
  const isFreeTier = !convexUser.subscriptionTier || convexUser.subscriptionTier === "free";
  const tierName = convexUser.subscriptionTier === "pro" ? "Pro" : 
                   convexUser.subscriptionTier === "enterprise" ? "Enterprise" : "Free";

  return (
    <Card className="border-border bg-card py-0">
      <CardContent className="p-3 pb-0 space-y-2">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Credits</p>
              <p className="text-xs text-muted-foreground">{tierName} Plan</p>
            </div>
          </div>
          {isFreeTier && (
            <Badge variant="secondary" className="text-xs">
              <Sparkles className="h-3 w-3 mr-1" />
              Upgrade
            </Badge>
          )}
        </div>

        {/* Credits Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Used</span>
            <span className="font-medium">{creditsUsed} / {totalCredits}</span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
          <p className="text-xs text-muted-foreground">
            {creditsAvailable} credits remaining this cycle
          </p>
        </div>

        {/* CTA Button */}
        {isFreeTier ? (
          <Link href="/dashboard/billing" className="block">
            <Button size="sm" className="w-full">
              <ArrowUpRight className="h-3 w-3 mr-1" />
              Upgrade Plan
            </Button>
          </Link>
        ) : (
          <Link href="/dashboard/billing" className="block">
            <Button variant="outline" size="sm" className="w-full">
              Manage Plan
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}