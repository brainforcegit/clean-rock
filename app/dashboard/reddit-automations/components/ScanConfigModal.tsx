"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Loader2, Globe } from "lucide-react";
import { toast } from "sonner";

interface ScanConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  domains: string[];
  inputType: "domains" | "keywords";
  onStartScan: (config: ScanConfig) => Promise<void>;
}

interface ScanConfig {
  projectName: string;
  domains: string[];
  testMode: boolean;
  additionalNotes?: string;
}

export default function ScanConfigModal({
  isOpen,
  onClose,
  domains,
  inputType,
  onStartScan,
}: ScanConfigModalProps) {
  const [projectName, setProjectName] = useState("");
  const [testMode, setTestMode] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const availableCredits = 1000; // Placeholder for credits
  const CREDITS_PER_ITEM = inputType === "domains" ? 50 : 25; // Different rates for domains vs keywords
  const creditsRequired = testMode ? 0 : domains.length * CREDITS_PER_ITEM;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleStartScan = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    setIsStarting(true);
    try {
      await onStartScan({
        projectName: projectName.trim(),
        domains,
        testMode,
      });
      setProjectName("");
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-[580px] bg-background border border-border rounded-lg shadow-lg">
        {/* Header with Test Mode Toggle */}
        <div className="flex items-center justify-between gap-x-10 p-6 border-b">
          <div>
            <h2 className="text-lg font-semibold">Confirm Scan</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Please review your scan configuration
            </p>
          </div>
          <div className="flex items-center gap-5">
            <span
              className={`text-sm font-medium whitespace-nowrap ${testMode ? "text-orange-500" : ""}`}
            >
              ✨ Test Mode
            </span>
            <Switch
              checked={testMode}
              onCheckedChange={setTestMode}
              className={`scale-150 ${testMode ? "data-[state=checked]:bg-orange-400" : ""}`}
            />
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {testMode && (
            <div className="p-2 bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 rounded-md">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800 text-xs"
                >
                  ✨ Test Mode
                </Badge>
                <span className="text-sm text-orange-600 dark:text-orange-400">
                  Uses sample data - no credits will be used
                </span>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-sm mb-2">Project Name</h4>
              <Input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Enter project name..."
                className="w-full"
              />
            </div>

            <div>
              <div className="h-[120px] border rounded-md bg-muted/30 overflow-y-auto p-3 space-y-1">
                {domains.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <Globe className="h-3 w-3 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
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

        {/* Footer */}
        <div className="flex justify-end gap-2 p-6 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleStartScan}
            disabled={
              isStarting ||
              !projectName.trim() ||
              (!testMode && creditsRequired > availableCredits)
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
        </div>
      </div>
    </div>
  );
}
