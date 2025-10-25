"use client";

import { useState, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Coins } from "lucide-react";

/**
 * Dev Credits Overlay - ONLY visible on localhost:3000
 * Allows developers to manage credits for testing
 */
export default function DevCreditsOverlay() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLocalhost, setIsLocalhost] = useState(false);
  const [availableCredits, setAvailableCredits] = useState("");
  const [consumedCredits, setConsumedCredits] = useState("");
  const [loading, setLoading] = useState(false);

  const user = useCurrentConvexUser();
  const manageCredits = useMutation(api.users.manageCredits);

  // Check if we're on localhost:3000
  useEffect(() => {
    setIsLocalhost(window.location.hostname === "localhost" && window.location.port === "3000");
  }, []);

  // Initialize form with current values when user data loads
  useEffect(() => {
    if (user) {
      setAvailableCredits(user.currentCycleCreditsAvailable.toString());
      setConsumedCredits(user.currentCycleCreditsConsumed.toString());
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const available = availableCredits ? parseInt(availableCredits) : undefined;
      const consumed = consumedCredits ? parseInt(consumedCredits) : undefined;

      await manageCredits({
        userId: user._id,
        currentCycleCreditsAvailable: available,
        currentCycleCreditsConsumed: consumed,
      });

      alert("Credits updated successfully!");
      setIsOpen(false);
    } catch (error: any) {
      alert(`Failed to update credits: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (user) {
      setAvailableCredits(user.currentCycleCreditsAvailable.toString());
      setConsumedCredits(user.currentCycleCreditsConsumed.toString());
    }
  };

  // Only render on localhost:3000
  if (!isLocalhost) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="fixed bottom-4 right-4 h-14 w-14 rounded-full shadow-lg border-2 border-amber-500 bg-amber-50 hover:bg-amber-100 z-50"
          title="Dev Credits Manager (localhost only)"
        >
          <Coins className="h-6 w-6 text-amber-600" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-amber-600" />
            Dev Credits Manager
          </DialogTitle>
          <DialogDescription>
            Manage credits for testing (localhost only)
          </DialogDescription>
        </DialogHeader>

        {!user ? (
          <div className="py-8 text-center text-muted-foreground">
            Loading user data...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="available">Current Cycle Credits Available</Label>
              <Input
                id="available"
                type="number"
                value={availableCredits}
                onChange={(e) => setAvailableCredits(e.target.value)}
                placeholder="Enter available credits"
              />
              <p className="text-xs text-muted-foreground">
                Current: {user.currentCycleCreditsAvailable} credits
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="consumed">Current Cycle Credits Consumed</Label>
              <Input
                id="consumed"
                type="number"
                value={consumedCredits}
                onChange={(e) => setConsumedCredits(e.target.value)}
                placeholder="Enter consumed credits"
              />
              <p className="text-xs text-muted-foreground">
                Current: {user.currentCycleCreditsConsumed} credits
              </p>
            </div>

            <div className="bg-muted/50 p-3 rounded-md">
              <p className="text-sm font-medium mb-1">Account Info</p>
              <p className="text-xs text-muted-foreground">Email: {user.email}</p>
              <p className="text-xs text-muted-foreground">Tier: {user.subscriptionTier}</p>
              <p className="text-xs text-muted-foreground">
                Lifetime Used: {user.lifetimeCreditsUsed || 0} credits
              </p>
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={handleReset} className="flex-1">
                Reset
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? "Updating..." : "Update Credits"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
