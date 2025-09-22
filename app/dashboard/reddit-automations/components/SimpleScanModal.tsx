"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, CreditCard } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useCreateRedditProject, useRescanProject } from "../logic/useRedditAutomations";

interface SimpleScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  keywords: string[];
  onProjectCreated: () => void;
}

export default function SimpleScanModal({
  isOpen,
  onClose,
  keywords,
  onProjectCreated,
}: SimpleScanModalProps) {
  const [projectName, setProjectName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [creationStep, setCreationStep] = useState<"idle" | "creating" | "starting">("idle");
  const convexUser = useCurrentConvexUser();
  const createProject = useCreateRedditProject();
  const rescanProject = useRescanProject();

  // Fixed credit cost - NOTE: This includes both project creation (500) + scan start (500) = 1000 total
  const CREDITS_PER_PROJECT_CREATION = 500;
  const CREDITS_PER_SCAN_START = 500;
  const TOTAL_CREDITS_REQUIRED = CREDITS_PER_PROJECT_CREATION + CREDITS_PER_SCAN_START; // 1000 total

  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;
  const hasEnoughCredits = availableCredits >= TOTAL_CREDITS_REQUIRED;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!convexUser) {
      toast.error("User not found");
      return;
    }

    setIsCreating(true);
    setCreationStep("creating");

    try {
      // Format keywords for Convex
      const formattedKeywords = keywords.map(keyword => ({
        keyword: keyword.trim(),
        searchVolume: 0, // Default search volume
        source: "original" as const, // Use "original" instead of "manual_entry"
      }));

      // Step 1: Create project (this will check credits and charge 500)
      const projectId = await createProject({
        userId: convexUser._id,
        name: projectName.trim(),
        description: `Reddit automation project for ${keywords.length} keywords`,
        keywordSource: "manual_entry" as const,
        keywords: formattedKeywords,
        testMode: false,
      });

      // Step 2: Start the scan automatically (this will check credits again and charge another 500)
      setCreationStep("starting");
      await rescanProject({
        projectId,
        userId: convexUser._id,
      });

      toast.success("Project created and scan started!");
      onProjectCreated();
      onClose();
      setProjectName("");
      setCreationStep("idle");
    } catch (error) {
      console.error("Failed to create project:", error);

      // Show more specific error message if it's a credit issue
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      if (errorMessage.includes("Insufficient credits")) {
        toast.error(errorMessage);
      } else {
        toast.error("Failed to create project. Please try again.");
      }
    } finally {
      setIsCreating(false);
      setCreationStep("idle");
    }
  };

  const handleClose = () => {
    if (isCreating) return;
    onClose();
    setProjectName("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Reddit Scan</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Project Name Input */}
          <div className="space-y-2">
            <Label htmlFor="projectName">Project Name</Label>
            <Input
              id="projectName"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="My Reddit Project"
              disabled={isCreating}
            />
          </div>

          {/* Keywords Preview */}
          <div className="space-y-2">
            <Label>Keywords to scan ({keywords.length})</Label>
            <div className="bg-muted/30 rounded-lg p-3 max-h-32 overflow-y-auto">
              <div className="flex flex-wrap gap-1">
                {keywords.map((keyword, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Credit Cost */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-900">Credit Cost</span>
            </div>
            <div className="text-sm text-blue-700">
              <div className="flex justify-between">
                <span>Total cost:</span>
                <span className="font-medium">{formatNumber(TOTAL_CREDITS_REQUIRED)} credits</span>
              </div>
              <div className="flex justify-between text-xs text-blue-600">
                <span>• Project creation:</span>
                <span>{formatNumber(CREDITS_PER_PROJECT_CREATION)} credits</span>
              </div>
              <div className="flex justify-between text-xs text-blue-600 mb-2">
                <span>• Scan start:</span>
                <span>{formatNumber(CREDITS_PER_SCAN_START)} credits</span>
              </div>
              <div className="flex justify-between border-t border-blue-200 pt-2">
                <span>Available:</span>
                <span className={hasEnoughCredits ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                  {formatNumber(availableCredits)} credits
                </span>
              </div>
            </div>
            {!hasEnoughCredits && (
              <div className="text-xs text-red-600 font-medium">
                Need {formatNumber(TOTAL_CREDITS_REQUIRED - availableCredits)} more credits to start scan
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isCreating}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateProject}
              disabled={isCreating || !hasEnoughCredits}
              className="flex-1"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  {creationStep === "creating" && "Creating Project..."}
                  {creationStep === "starting" && "Starting Scan..."}
                </>
              ) : (
                "Start Scan"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}