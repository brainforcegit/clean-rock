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
  keywords: initialKeywords,
  onProjectCreated,
}: SimpleScanModalProps) {
  const [projectName, setProjectName] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [creationStep, setCreationStep] = useState<"idle" | "creating" | "starting">("idle");
  const convexUser = useCurrentConvexUser();
  const createProject = useCreateRedditProject();
  const rescanProject = useRescanProject();

  // Fixed credit cost - Only scan start costs credits, project creation is free
  const CREDITS_PER_SCAN = 500;

  // Parse keywords from input or use initial keywords
  const keywords = keywordsInput
    ? keywordsInput.split(',').map(k => k.trim()).filter(k => k.length > 0)
    : initialKeywords;

  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;
  const hasEnoughCredits = availableCredits >= CREDITS_PER_SCAN;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (keywords.length === 0) {
      toast.error("Please enter at least one keyword");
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

      // Step 1: Create project (free - no credits charged)
      const projectId = await createProject({
        userId: convexUser._id,
        name: projectName.trim(),
        description: "",
        keywordSource: "manual_entry" as const,
        keywords: formattedKeywords,
        testMode: false,
      });

      // Step 2: Start the scan automatically (this will check credits and charge 500)
      setCreationStep("starting");
      await rescanProject({
        projectId,
        userId: convexUser._id,
      });

      toast.success("Project created and scan started!");
      onProjectCreated();
      onClose();
      setProjectName("");
      setKeywordsInput("");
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
    setKeywordsInput("");
  };

  //

  return (
    <>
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

          {/* Keywords Input/Preview */}
          <div className="space-y-2">
            {initialKeywords.length > 0 ? (
              // Show keywords preview if passed in
              <>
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
              </>
            ) : (
              // Show keywords input if no initial keywords
              <>
                <Label htmlFor="keywords">Keywords to track</Label>
                <Input
                  id="keywords"
                  value={keywordsInput}
                  onChange={(e) => setKeywordsInput(e.target.value)}
                  placeholder="rank tracking software, seo tool, keyword tracker"
                  disabled={isCreating}
                />
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="text-sm text-blue-900 space-y-1">
                    <p className="font-medium">Add up to 5-10 keywords for best results.</p>
                    <p className="text-xs text-blue-700">We'll use these to find high SERP ranking Reddit threads that rank for these keywords and related search queries.</p>
                  </div>
                </div>
              </>
            )}
            {keywords.length > 0 && keywords.length < 3 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="text-sm text-amber-700">
                  💡 <strong>Tip:</strong> Add up to 10 keywords for best results. More keywords help discover more Reddit discussions.
                </div>
              </div>
            )}
          </div>

          {/* Credit Cost */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-900">Credit Cost</span>
            </div>
            <div className="text-sm text-blue-700">
              <div className="flex justify-between">
                <span>Scan cost:</span>
                <span className="font-medium">{formatNumber(CREDITS_PER_SCAN)} credits</span>
              </div>
              <div className="flex justify-between border-t border-blue-200 pt-2 mt-2">
                <span>Available:</span>
                <span className={hasEnoughCredits ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                  {formatNumber(availableCredits)} credits
                </span>
              </div>
            </div>
            {!hasEnoughCredits && (
              <div className="text-xs text-red-600 font-medium">
                Need {formatNumber(CREDITS_PER_SCAN - availableCredits)} more credits to start scan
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
    </>
  );
}
