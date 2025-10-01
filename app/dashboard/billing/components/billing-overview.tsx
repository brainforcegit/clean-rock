"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Loader2, Calendar } from "lucide-react";
import { toast } from "sonner";
import { useCurrentConvexUser } from "../../../hooks/useCurrentConvexUser";

interface SubscriptionData {
  current_plan: string;
  amount: number;
  currency: string;
  interval: string;
  current_period_end: number;
  cancel_at_period_end: boolean;
}

export function BillingOverview() {
  const [loading, setLoading] = useState(false);
  const convexUser = useCurrentConvexUser();

  // Format the account creation date
  const formatAccountCreationDate = (createdAt: number) => {
    try {
      const date = new Date(createdAt);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Unknown';
    }
  };

  // Get subscription data from Convex user
  const getCurrentSubscription = (): SubscriptionData | null => {
    if (!convexUser || !convexUser.subscriptionTier || convexUser.subscriptionTier === 'Free') {
      return null;
    }

    return {
      current_plan: convexUser.subscriptionTier || 'Free',
      amount: 0, // This would come from Django backend
      currency: 'usd',
      interval: convexUser.subscriptionInterval || 'monthly',
      current_period_end: Date.now() / 1000 + (30 * 24 * 60 * 60), // Mock: 30 days from now
      cancel_at_period_end: false,
    };
  };

  const subscription = getCurrentSubscription();

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Account Information Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Account Information
          </CardTitle>
          <CardDescription>
            Your account details and membership information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Account created</p>
              <p className="font-medium text-sm sm:text-base">
                {convexUser?._creationTime ? formatAccountCreationDate(convexUser._creationTime) : 'Unknown'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium text-sm sm:text-base break-all">{convexUser?.email || 'Not available'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current Subscription Card */}
      <Card>
        <CardHeader>
          <CardTitle>Current Subscription</CardTitle>
          <CardDescription>
            Manage your active subscription and billing details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!subscription ? (
            <p className="text-muted-foreground">No active subscription</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-4 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-sm sm:text-base">trackings.ai</h4>
                    <Badge variant="secondary" className="text-xs">{subscription.current_plan}</Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {subscription.interval}
                  </p>
                  {subscription.cancel_at_period_end && (
                    <p className="text-xs sm:text-sm text-destructive">
                      Cancels on {new Date(subscription.current_period_end * 1000).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Next billing: {new Date(subscription.current_period_end * 1000).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}