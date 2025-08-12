"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ExternalLink, Calendar } from "lucide-react";
import { SubscriptionsService } from "@/lib/api/generated";
import type { CurrentSubscriptionResponse } from "@/lib/api/generated";
import { useToast } from "@/components/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";

export function BillingOverview() {
  const [subscription, setSubscription] = useState<CurrentSubscriptionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  // Format the account creation date
  const formatAccountCreationDate = (createdAt: string) => {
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

  useEffect(() => {
    fetchSubscription();
  }, []);

  const fetchSubscription = async () => {
    try {
      const data = await SubscriptionsService.currentSubscription();
      setSubscription(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load subscription details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const activeSubscriptions = [
    { name: "Rank Tracker", data: subscription?.ranktracker },
    { name: "Citations", data: subscription?.citations },
    { name: "Local Leads", data: subscription?.localleads },
  ].filter(sub => sub.data && sub.data.current_plan !== "FREE");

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
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Account created</p>
              <p className="font-medium">
                {(user as any)?.date_joined ? formatAccountCreationDate((user as any).date_joined) : 'Unknown'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium">{user?.email || 'Not available'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Subscriptions</CardTitle>
          <CardDescription>
            Manage your active subscriptions and billing details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeSubscriptions.length === 0 ? (
            <p className="text-muted-foreground">No active subscriptions</p>
          ) : (
            <div className="space-y-4">
              {activeSubscriptions.map((sub) => (
                <div
                  key={sub.name}
                  className="flex items-center justify-between border-b pb-4 last:border-0"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{sub.name}</h4>
                      <Badge variant="secondary">{sub.data?.current_plan}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      ${(sub.data?.amount || 0) / 100} / {sub.data?.interval}
                    </p>
                    {sub.data?.cancel_at_period_end && (
                      <p className="text-sm text-destructive">
                        Cancels on {new Date(sub.data.current_period_end * 1000).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">
                      Next billing: {new Date((sub.data?.current_period_end || 0) * 1000).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {subscription?.unpaid_invoice_urls && subscription.unpaid_invoice_urls.length > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Unpaid Invoices</CardTitle>
            <CardDescription>
              You have {subscription.unpaid_invoice_urls.length} unpaid invoice(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {subscription.unpaid_invoice_urls.map((url, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  asChild
                  className="w-full sm:w-auto"
                >
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    View Unpaid Invoice {index + 1}
                  </a>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}