"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2, RefreshCcw, CreditCard } from "lucide-react";

interface RescanConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  projectName: string;
  keywordCount: number;
  userCredits: number;
  creditCost: number;
  isTestMode?: boolean;
}

export default function RescanConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  projectName,
  keywordCount,
  userCredits,
  creditCost,
  isTestMode = false,
}: RescanConfirmationModalProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasEnoughCredits = userCredits >= creditCost || isTestMode;

  const handleConfirm = async () => {
    setIsScanning(true);
    setError(null);

    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start rescan");
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCcw className="h-5 w-5" />
            Rescan Reddit Threads
          </DialogTitle>
          <DialogDescription>
            Run a new Reddit discovery scan for "{projectName}"
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Scan Details */}
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-sm text-muted-foreground">Keywords to scan</span>
              <span className="text-sm font-medium">{keywordCount}</span>
            </div>

            {/* Credit Information */}
            <div className="space-y-2">
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Credit cost
                </span>
                <span className="text-sm font-medium">
                  {isTestMode ? (
                    <span className="text-green-600">Free (Test Mode)</span>
                  ) : (
                    `${creditCost} credits`
                  )}
                </span>
              </div>

              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground">Your balance</span>
                <span className={`text-sm font-medium ${!hasEnoughCredits ? "text-destructive" : ""}`}>
                  {userCredits} credits
                </span>
              </div>

              {!isTestMode && (
                <div className="flex justify-between items-center py-2 border-t">
                  <span className="text-sm text-muted-foreground">Remaining after scan</span>
                  <span className={`text-sm font-medium ${!hasEnoughCredits ? "text-destructive" : ""}`}>
                    {hasEnoughCredits ? userCredits - creditCost : "Insufficient"} credits
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Warning for insufficient credits */}
          {!hasEnoughCredits && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                You don't have enough credits for this scan. Please upgrade your plan or wait for your credits to refresh.
              </AlertDescription>
            </Alert>
          )}

          {/* Info about what will happen */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This will search Google for Reddit discussions about your keywords and fetch the latest thread data and comments.
              The previous scan results will be replaced with new data.
            </AlertDescription>
          </Alert>

          {/* Error display */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isScanning}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!hasEnoughCredits || isScanning}
            className="gap-2"
          >
            {isScanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting scan...
              </>
            ) : (
              <>
                <RefreshCcw className="h-4 w-4" />
                {isTestMode ? "Start Free Scan" : `Scan for ${creditCost} Credits`}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}