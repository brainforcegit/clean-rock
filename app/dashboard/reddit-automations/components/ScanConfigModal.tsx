"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, Zap, AlertCircle, CreditCard, Play, Globe, X } from "lucide-react";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

interface ScanConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  domains: string[];
  onStartScan: (config: ScanConfig) => Promise<void>;
}

interface ScanConfig {
  domains: string[];
  testMode: boolean;
}

export default function ScanConfigModal({ isOpen, onClose, domains, onStartScan }: ScanConfigModalProps) {
  const [testMode, setTestMode] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const convexUser = useCurrentConvexUser();
  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;

  // Estimated cost - adjust based on your actual logic
  const CREDITS_PER_DOMAIN = 50;
  const scanCost = domains.length * CREDITS_PER_DOMAIN;

  // Format number for display
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleStartScan = async () => {
    if (domains.length === 0) {
      toast.error("Please add at least one domain to scan");
      return;
    }

    // Check credits if not in test mode
    if (!testMode && availableCredits < scanCost) {
      toast.error(`Insufficient credits. You need ${scanCost} credits but only have ${availableCredits}.`);
      return;
    }

    setIsStarting(true);
    try {
      await onStartScan({
        domains,
        testMode,
      });

      // Reset form
      setTestMode(false);
      onClose();
    } catch (error) {
      console.error("Failed to start scan:", error);
      toast.error(error instanceof Error ? error.message : "Failed to start scan");
    } finally {
      setIsStarting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-[480px] h-[480px] bg-background border border-border rounded-lg shadow-lg flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-md hover:bg-muted transition-colors z-10"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="p-6 pt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Start Reddit Discovery</h2>
            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium">Test Mode</Label>
              <Switch
                checked={testMode}
                onCheckedChange={setTestMode}
                className="scale-125 data-[state=unchecked]:bg-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 px-6 pb-6 flex flex-col gap-4 overflow-hidden">
          {/* Test Mode Notification - Fixed Height */}
          <div className="h-12 flex items-center">
            {testMode && (
              <div className="p-3 rounded-md test-mode-banner w-full">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    Test Mode
                  </Badge>
                  <span className="text-sm">This scan will use zero credits and sample data</span>
                </div>
              </div>
            )}
          </div>

          {/* Domains Preview */}
          {domains.length > 0 && (
            <div className="flex-1 flex flex-col min-h-0">
              <Label className="text-sm mb-3 block">
                Domains to be scanned ({domains.length})
              </Label>
              <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                {domains.map((domain, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <Globe className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="font-mono text-foreground">{domain}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Credits Information */}
          <Card className="border-accent/20 bg-accent/5 flex-shrink-0">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-3">
                <CreditCard className="h-4 w-4 text-primary" />
                <Label className="text-sm font-medium">Credits</Label>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {testMode ? 'Test mode' : 'Scan cost'}
                  </span>
                  <span className={`text-sm font-medium ${testMode ? 'text-orange-600' : 'text-foreground'}`}>
                    {testMode ? 'Free' : domains.length === 0 ? '0 credits' : `${scanCost} credits (${domains.length} domains × ${CREDITS_PER_DOMAIN})`}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Balance After Scan</span>
                  <span className="text-sm font-medium text-foreground">
                    {formatNumber(Math.max(0, testMode ? availableCredits : availableCredits - scanCost))} credits
                  </span>
                </div>
              </div>

              {!testMode && domains.length > 0 && availableCredits < scanCost && (
                <div className="mt-3 p-2 bg-destructive/10 border border-destructive/20 rounded-md">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <span className="text-sm text-destructive">
                      Insufficient credits. You need {scanCost} credits but only have {availableCredits}.
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-2 justify-end flex-shrink-0">
            <Button variant="outline" onClick={onClose} disabled={isStarting}>
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={handleStartScan}
              disabled={isStarting || domains.length === 0 || (!testMode && domains.length > 0 && availableCredits < scanCost)}
            >
              {isStarting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  {testMode ? "Start Test Scan" : "Start Scan"}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}