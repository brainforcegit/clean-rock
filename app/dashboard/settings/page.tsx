"use client";

import { useState } from "react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import { Loader2, CreditCard } from "lucide-react";
import { dynamicPricingService } from "../../services/dynamicPricingService";
import { toast } from "sonner";
import Link from "next/link";
import CancellationFlowModal from './components/CancellationFlowModal';

export default function SettingsPage() {
  const convexUser = useCurrentConvexUser();
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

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

        {/* Exact Manage Subscription callout copied from Billing */}
        {isPaidActive && (
          <div className="my-8 sm:my-16 text-center px-4">
            <div className="p-4 sm:p-6 bg-gradient-to-t from-primary/10 via-secondary/15 to-primary/10 border border-secondary/40 rounded-lg w-full max-w-2xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
                <div className="shrink-0">
                  <img
                    src="/jacky.png"
                    alt="Jacky"
                    className="size-16 sm:size-20 rounded-full object-cover border-2 border-background shadow-md"
                  />
                </div>
                <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 text-center sm:text-left">
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1">
                      Need to modify your plan?
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      You can cancel or manage your plan anytime
                    </p>
                  </div>
                  <Button
                    onClick={() => setCancelModalOpen(true)}
                    variant="outline"
                    className="px-4 py-2 text-sm font-medium whitespace-nowrap w-full sm:w-auto"
                  >
                    Cancel Subscription
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <CancellationFlowModal
        open={cancelModalOpen}
        onOpenChange={setCancelModalOpen}
      />
    </div>
  );
}
