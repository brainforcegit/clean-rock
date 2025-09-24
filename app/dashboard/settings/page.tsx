"use client";

import { useState } from "react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import { Loader2, CreditCard } from "lucide-react";
import { dynamicPricingService } from "../../services/dynamicPricingService";
import { toast } from "sonner";
import Link from "next/link";

export default function SettingsPage() {
  const convexUser = useCurrentConvexUser();
  const [manageLoading, setManageLoading] = useState(false);

  const isPaidActive = Boolean(
    convexUser?.subscriptionTier &&
    convexUser.subscriptionTier !== "free" &&
    convexUser.subscriptionStatus === "active"
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your account and subscription.</p>
        </div>

        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Subscription</CardTitle>
            <CardDescription className="text-muted-foreground">
              View and update your billing plan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isPaidActive ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">You're on the {convexUser?.subscriptionTier} plan.</p>
                </div>
                <Button
                  onClick={async () => {
                    try {
                      setManageLoading(true);
                      const rawData = await dynamicPricingService.fetchRawPricingData();
                      if (rawData.plan_change_url) {
                        window.open(rawData.plan_change_url, "_blank");
                      } else {
                        toast.error("Unable to access subscription management. Please contact support.");
                      }
                    } catch (err) {
                      toast.error("Failed to open subscription management. Please try again.");
                    } finally {
                      setManageLoading(false);
                    }
                  }}
                  disabled={manageLoading}
                  className="w-full sm:w-auto"
                >
                  {manageLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Manage Subscription
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-sm text-muted-foreground">You're on the free plan. Upgrade to unlock more features.</p>
                <Button asChild className="w-full sm:w-auto">
                  <Link href="/dashboard/billing">Go to Billing</Link>
                </Button>
              </div>
            )}

            <div className="text-sm text-muted-foreground">
              Need to manage your subscription? {""}
              <a
                href="https://billing.stripe.com/p/login/4gM5kC32Rbjv4mP96C28800"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline hover:text-primary/80"
              >
                Access billing portal
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
