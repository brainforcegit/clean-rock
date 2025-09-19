"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Loader2, Globe } from "lucide-react";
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
  additionalNotes?: string;
}

export default function ScanConfigModal({
  isOpen,
  onClose,
  domains,
  onStartScan,
}: ScanConfigModalProps) {
  const [testMode, setTestMode] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const convexUser = useCurrentConvexUser();
  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;

  const CREDITS_PER_DOMAIN = 50;
  const creditsRequired = testMode ? 0 : domains.length * CREDITS_PER_DOMAIN;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleStartScan = async () => {
    setIsStarting(true);
    try {
      await onStartScan({
        domains,
        testMode,
      });
      setTestMode(false);
      onClose();
    } catch (error) {
      console.error("Failed to start scan:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to start scan",
      );
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Scan</DialogTitle>
          <DialogDescription>
            Please review your scan configuration before proceeding
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {testMode && (
            <div className="mb-4 p-2 bg-orange-50 border border-orange-100 rounded-md">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-orange-50 text-orange-600 border-orange-200 text-xs"
                >
                  ✨ Test Mode
                </Badge>
                <span className="text-sm text-orange-600">
                  Uses sample data - no credits will be used
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-start gap-x-5">
            <h4 className="font-medium text-md tracking-tight">Test Mode</h4>
            <div className="flex items-center space-x-2">
              <Switch
                checked={testMode}
                onCheckedChange={setTestMode}
                className={`scale-125 ${testMode ? "data-[state=checked]:bg-orange-400" : ""}`}
              />
            </div>
          </div>

          <div>
            <h4 className="font-medium text-sm mb-2">
              Domains to Scan ({domains.length})
            </h4>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {domains.map((domain, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <Globe className="h-3 w-3 flex-shrink-0" />
                  {domain}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Credits Required</h4>
                <p className="text-sm text-gray-500">
                  Will be deducted from your balance
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold">
                  {formatNumber(creditsRequired)}
                </span>
                <p className="text-sm text-gray-500">
                  Available: {formatNumber(availableCredits)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleStartScan}
            disabled={
              isStarting || (!testMode && creditsRequired > availableCredits)
            }
          >
            {isStarting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              "Confirm & Run Scan"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
