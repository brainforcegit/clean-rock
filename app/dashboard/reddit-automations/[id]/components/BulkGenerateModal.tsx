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
import { Progress } from "@/components/ui/progress";
import { Loader2, Sparkles, AlertCircle, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Thread {
  id: string;
  title: string;
  aiReply?: string;
}

interface BulkGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  threadsToGenerate: Thread[];
  userCredits: number;
  creditCostPerThread: number;
  isTestMode: boolean;
  isGenerating: boolean;
  progress: {
    current: number;
    total: number;
    currentThread?: string;
  };
}

export default function BulkGenerateModal({
  isOpen,
  onClose,
  onConfirm,
  threadsToGenerate,
  userCredits,
  creditCostPerThread,
  isTestMode,
  isGenerating,
  progress,
}: BulkGenerateModalProps) {
  const totalCost = threadsToGenerate.length * creditCostPerThread;
  const hasEnoughCredits = isTestMode || userCredits >= totalCost;
  const progressPercent = progress.total > 0 ? (progress.current / progress.total) * 100 : 0;

  const handleConfirm = async () => {
    if (!hasEnoughCredits && !isTestMode) return;
    await onConfirm();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Bulk Generate AI Replies
          </DialogTitle>
          <DialogDescription>
            {isGenerating
              ? "Generating AI replies for your threads..."
              : "Generate AI replies for all threads that don't have replies yet."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Thread Count */}
          <div className="bg-muted/40 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Threads to process</span>
              <Badge variant="secondary" className="font-mono">
                {threadsToGenerate.length}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Threads without AI replies will be processed
            </p>
          </div>

          {/* Credit Calculation */}
          <div className="bg-muted/40 rounded-lg p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Credits per thread</span>
                <span className="text-sm font-mono">{creditCostPerThread}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total cost</span>
                <span className="text-sm font-mono font-bold">
                  {isTestMode ? "0 (Test Mode)" : totalCost.toLocaleString()}
                </span>
              </div>
              {!isTestMode && (
                <div className="flex items-center justify-between">
                  <span className="text-sm">Available credits</span>
                  <span className="text-sm font-mono">
                    {userCredits.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {!hasEnoughCredits && !isTestMode && (
              <div className="flex items-center gap-2 mt-3 p-2 bg-destructive/10 rounded-md">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <span className="text-xs text-destructive">
                  Insufficient credits. Need {(totalCost - userCredits).toLocaleString()} more.
                </span>
              </div>
            )}
          </div>

          {/* Progress Bar (only show when generating) */}
          {isGenerating && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Progress</span>
                <span className="text-sm text-muted-foreground">
                  {progress.current} of {progress.total}
                </span>
              </div>
              <Progress value={progressPercent} className="h-2" />
              {progress.currentThread && (
                <div className="w-full min-h-[2rem]">
                  <p className="text-xs text-muted-foreground break-words">
                    Currently processing: {progress.currentThread}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Sample thread preview */}
          {!isGenerating && threadsToGenerate.length > 0 && (
            <div className="bg-muted/40 rounded-lg p-4">
              <p className="text-sm font-medium mb-2">Sample threads to process:</p>
              <div className="space-y-1">
                {threadsToGenerate.slice(0, 3).map((thread, index) => (
                  <p key={thread.id} className="text-xs text-muted-foreground">
                    {index + 1}. {thread.title.length > 50
                      ? thread.title.substring(0, 50) + "..."
                      : thread.title}
                  </p>
                ))}
                {threadsToGenerate.length > 3 && (
                  <p className="text-xs text-muted-foreground">
                    ...and {threadsToGenerate.length - 3} more
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          {!isGenerating ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={!hasEnoughCredits && !isTestMode}
                className="flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" />
                {isTestMode ? "Generate (Test)" : `Generate for ${totalCost} credits`}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={onClose} disabled={isGenerating}>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating... ({progress.current}/{progress.total})
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}