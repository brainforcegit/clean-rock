"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Loader2, Globe } from "lucide-react";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useCreateRedditProject } from "../logic/useRedditAutomations";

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

  const convexUser = useCurrentConvexUser();
  const createProject = useCreateRedditProject();

  // Get real user credits
  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;
  const CREDITS_PER_DOMAIN = 200; // Updated to 200 credits per domain
  const creditsRequired = testMode ? 0 : domains.length * CREDITS_PER_DOMAIN;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleStartScan = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    // Check credits before proceeding (only for non-test mode)
    if (!testMode && creditsRequired > availableCredits) {
      toast.error(
        `Insufficient credits. Required: ${formatNumber(creditsRequired)}, Available: ${formatNumber(availableCredits)}`
      );
      return;
    }

    setIsStarting(true);
    try {
      // Create Reddit automation project
      const projectId = await createProject({
        userId: convexUser._id,
        name: projectName.trim(),
        keywordSource: inputType === "domains" ? "domain_extraction" : "manual_entry",
        domains: inputType === "domains" ? domains : undefined,
        keywords: inputType === "keywords" ? domains : undefined, // domains array contains keywords when inputType is keywords
        testMode,
      });

      toast.success(
        `Project "${projectName.trim()}" created successfully! ${testMode ? "(Test Mode)" : `Credits charged: ${formatNumber(creditsRequired)}`}`
      );

      // Call the original onStartScan for backward compatibility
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
                <p className="text-sm text-muted-foreground">
                  {inputType === "domains" ? "200 credits per domain" : "Keywords use manual entry (no processing cost)"}
                </p>
              </div>
              <div className="text-right">
                <span className={`text-2xl font-bold ${
                  !testMode && creditsRequired > availableCredits ? "text-red-500" : ""
                }`}>
                  {formatNumber(creditsRequired)}
                </span>
                <p className={`text-sm ${
                  !testMode && creditsRequired > availableCredits ? "text-red-500" : "text-muted-foreground"
                }`}>
                  Available: {formatNumber(availableCredits)}
                  {!testMode && creditsRequired > availableCredits && (
                    <span className="block text-red-500 text-xs mt-1">
                      Insufficient credits
                    </span>
                  )}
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
