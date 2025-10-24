"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CreditCard, ArrowUpRight } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import Link from "next/link";
import { isFreeTier } from "@/utils/subscriptionUtils";

export function CreditCardComponent() {
  const convexUser = useCurrentConvexUser();

  if (!convexUser) return null;

  const creditsUsed = convexUser.currentCycleCreditsConsumed || 0;
  const creditsAvailable = convexUser.currentCycleCreditsAvailable || 0;
  const totalCredits = creditsUsed + creditsAvailable;
  const progressPercentage = totalCredits > 0 ? (creditsUsed / totalCredits) * 100 : 0;

  const isFreeTierUser = isFreeTier(convexUser.subscriptionTier);

  const formatNumber = (n: number) => new Intl.NumberFormat("en-US").format(n);

  return (
    <Card className="rounded-2xl border border-muted bg-gradient-to-br from-muted/30 to-muted/10 shadow-lg hover:shadow-md transition-shadow duration-200 py-2">
      <CardContent className="p-4 py-3 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-start">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">Credits</p>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Used</span>
            <span className="font-medium">{formatNumber(creditsUsed)} / {formatNumber(totalCredits)}</span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>

        {/* CTA Button */}
        {isFreeTierUser ? (
          <Link href="/dashboard/billing" className="block">
            <Button size="sm" className="w-full">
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
