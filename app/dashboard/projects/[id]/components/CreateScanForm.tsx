"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Play, Clock, Repeat, Zap, CreditCard, AlertCircle, Building2, Link2, HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useScanOperations } from "../logic/useScanOperations";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

interface CreateScanFormProps {
  projectId: Id<"projects">;
  userId: Id<"users">;
  onClose: () => void;
}

type ScanType = "one-time" | "recurring";
type RecurringInterval = "daily" | "weekly" | "monthly";
type ScanTrackingType = "broad_mention" | "exact_url";

export default function CreateScanForm({ projectId, userId, onClose }: CreateScanFormProps) {
  const [scanType, setScanType] = useState<ScanType>("one-time");
  const [scanTrackingType, setScanTrackingType] = useState<ScanTrackingType>("broad_mention");
  const [recurringInterval, setRecurringInterval] = useState<RecurringInterval>("daily");
  const [customKeywords, setCustomKeywords] = useState("");
  const [useProjectKeywords, setUseProjectKeywords] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  const { createAndTriggerScan } = useScanOperations();

  // Get project data to show current keywords
  const project = useQuery(
    api.projects.getProject,
    userId ? { projectId, userId } : "skip"
  );

  // Get current user data for credits
  const convexUser = useCurrentConvexUser();

  const isTestMode = project?.testMode || false;
  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;
  const CREDITS_PER_KEYWORD = 10; // Credits per keyword per scan

  // Format number for display
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Calculate keywords first
  const customKeywordsList = customKeywords
    .split('\n')
    .map(k => k.trim())
    .filter(k => k.length > 0);

  const finalKeywords = useProjectKeywords ? (project?.keywords || []) : customKeywordsList;
  
  // Calculate dynamic scan cost based on keywords
  const SCAN_COST = finalKeywords.length * CREDITS_PER_KEYWORD;

  const handleSubmit = async () => {
    if (!project || !userId) return;

    // Validate exact_url scans require website URL
    if (scanTrackingType === "exact_url" && !project.website) {
      toast.error("Website URL required", {
        description: "Please set a Website URL in project settings before creating a URL tracking scan"
      });
      return;
    }

    // Use finalKeywords for consistency
    const keywords = finalKeywords;
    const finalScanCost = keywords.length * CREDITS_PER_KEYWORD;

    // Check credits first (unless in test mode)
    if (!isTestMode && availableCredits < finalScanCost) {
      toast.error(`Insufficient credits. You need ${finalScanCost} credits (${keywords.length} keywords × ${CREDITS_PER_KEYWORD}) but only have ${availableCredits}.`);
      return;
    }

    setIsCreating(true);

    try {
      if (keywords.length === 0) {
        toast.error("Please add some keywords or use project keywords.");
        setIsCreating(false);
        return;
      }

      // Create and trigger scan
      const result = await createAndTriggerScan(userId, {
        projectId,
        keywords,
        type: scanType,
        scanType: scanTrackingType,
        recurringInterval: scanType === "recurring" ? recurringInterval : undefined,
        testMode: isTestMode,
      });

      if (result.success) {
        const creditsLeft = isTestMode ? availableCredits : availableCredits - finalScanCost;

        // Show enhanced success message with scan details
        const scanTypeText = scanType === "recurring" ? `${recurringInterval} recurring scan` : "one-time scan";
        toast.success(
          `🚀 ${scanTypeText.charAt(0).toUpperCase() + scanTypeText.slice(1)} started!`,
          {
            description: `Tracking ${keywords.length} keyword${keywords.length > 1 ? 's' : ''} across 5 AI search engines${!isTestMode ? ` • ${formatNumber(creditsLeft)} credits remaining` : ' • Test mode (no credits used)'}`,
            duration: 5000,
          }
        );
        onClose();
      } else {
        toast.error(result.error || "Failed to create scan");
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Test Mode Notification */}
      {isTestMode && (
        <div className="p-3 rounded-md test-mode-banner">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test Mode
            </Badge>
            <span className="text-sm">This scan will use zero credits and sample data</span>
          </div>
        </div>
      )}

      {/* Scan Type Selection */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Scan Type</Label>
        <RadioGroup value={scanType} onValueChange={(value) => setScanType(value as ScanType)}>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="one-time" id="one-time" />
            <Label htmlFor="one-time" className="flex items-center gap-2 cursor-pointer">
              <Play className="h-4 w-4" />
              One-time scan
              <span className="text-xs text-muted-foreground">(Run once)</span>
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="recurring" id="recurring" />
            <Label htmlFor="recurring" className="flex items-center gap-2 cursor-pointer">
              <Repeat className="h-4 w-4" />
              Recurring scan
              <span className="text-xs text-muted-foreground">(Automatic scheduling)</span>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Recurring Interval Selection */}
      {scanType === "recurring" && (
        <div className="space-y-3">
          <Label className="text-sm font-medium">Recurring Schedule</Label>
          <Select value={recurringInterval} onValueChange={(value) => setRecurringInterval(value as RecurringInterval)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Daily
                </div>
              </SelectItem>
              <SelectItem value="weekly">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Weekly
                </div>
              </SelectItem>
              <SelectItem value="monthly">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Monthly
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Scan Tracking Type Selection */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Label className="text-sm font-medium">Scan Type</Label>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <HelpCircle className="h-4 w-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs"><strong>Brand Tracking:</strong> Tracks your company/brand name across results (e.g., "Ahrefs" mentioned anywhere)</p>
                <p className="text-xs mt-1"><strong>URL Tracking:</strong> Tracks a specific exact URL (e.g., "amazon.com/dp/B08XYZ123" - perfect for product pages, articles, or specific landing pages)</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <RadioGroup value={scanTrackingType} onValueChange={(value) => setScanTrackingType(value as ScanTrackingType)}>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="broad_mention" id="broad-mention" />
            <Label htmlFor="broad-mention" className="cursor-pointer">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                <div>
                  <div className="font-medium">Brand Tracking</div>
                  <div className="text-xs text-muted-foreground">Track when your company/brand is mentioned</div>
                </div>
              </div>
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="exact_url" id="exact-url" />
            <Label htmlFor="exact-url" className="cursor-pointer">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                <div>
                  <div className="font-medium">URL Tracking</div>
                  <div className="text-xs text-muted-foreground">Track a specific URL/page (set in Website field)</div>
                </div>
              </div>
            </Label>
          </div>
        </RadioGroup>

        {/* Informative message based on selected scan type */}
        {scanTrackingType === "exact_url" ? (
          <div className="p-3 bg-primary/5 border border-primary/20 rounded-md">
            <p className="text-sm text-foreground">
              Will check if <strong>{project?.website || "your specific URL"}</strong> appears in results across all AI engines
            </p>
          </div>
        ) : (
          <div className="p-3 bg-primary/5 border border-primary/20 rounded-md">
            <p className="text-sm text-foreground">
              Will check if your brand/company name is mentioned anywhere in results across all AI engines
            </p>
          </div>
        )}

        {/* Warning when exact_url selected but no website */}
        {scanTrackingType === "exact_url" && !project?.website && (
          <div className="p-3 bg-warning/10 border border-warning/20 rounded-md">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-warning" />
              <div className="text-sm">
                <span className="font-medium text-warning">No website URL set.</span>
                <span className="text-warning/80"> Please add a specific URL in project settings to use URL tracking.</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Keywords Selection */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Keywords to Scan</Label>
        <RadioGroup
          value={useProjectKeywords ? "project" : "custom"}
          onValueChange={(value) => setUseProjectKeywords(value === "project")}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="project" id="project-keywords" />
            <Label htmlFor="project-keywords" className="cursor-pointer">
              Use project keywords ({project?.keywords?.length || 0} keywords)
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="custom" id="custom-keywords" />
            <Label htmlFor="custom-keywords" className="cursor-pointer">
              Use custom keywords
            </Label>
          </div>
        </RadioGroup>

        {/* Custom Keywords Input */}
        {!useProjectKeywords && (
          <div className="space-y-2">
            <Textarea
              placeholder="Enter keywords, one per line..."
              value={customKeywords}
              onChange={(e) => setCustomKeywords(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              {customKeywordsList.length} keywords
            </p>
          </div>
        )}
      </div>

      {/* Keywords Preview */}
      {finalKeywords.length > 0 && (
        <Card className="py-4">
          <CardContent className="p-3 py-0">
            <Label className="text-sm font-medium mb-2 block">
              Keywords to be scanned ({finalKeywords.length})
            </Label>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {finalKeywords.slice(0, 10).map((keyword, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {keyword}
                </Badge>
              ))}
              {finalKeywords.length > 10 && (
                <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                  +{finalKeywords.length - 10} more
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Engines Info */}
      <Card className="py-4">
        <CardContent className="p-3 py-0">
          <Label className="text-sm font-medium mb-0 block">
            AI Engines to Scan
          </Label>
          <p className="text-xs text-muted-foreground mb-4">
            Each keyword will be scanned across all 5 AI Search Engines
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="">ChatGPT</Badge>
            <Badge variant="outline" className="">Claude</Badge>
            <Badge variant="outline" className="">Gemini</Badge>
            <Badge variant="outline" className="">Perplexity</Badge>
            <Badge variant="outline" className="">Google AI Overview</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Credits Information */}
      <Card className="border-accent/20 bg-accent/5 py-2">
        <CardContent className="p-3">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="h-4 w-4 text-accent" />
            <Label className="text-sm font-medium">Credits</Label>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {isTestMode ? 'Test mode' : 'Scan cost'}
              </span>
              <span className={`text-sm font-medium ${isTestMode ? 'text-orange-600' : 'text-foreground'}`}>
                {isTestMode ? 'Free' : finalKeywords.length === 0 ? '0 credits' : `${SCAN_COST} credits (${finalKeywords.length} keywords × ${CREDITS_PER_KEYWORD})`}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Balance After Scan</span>
              <span className="text-sm font-medium text-foreground">
                {formatNumber(Math.max(0, isTestMode ? availableCredits : availableCredits - SCAN_COST))} credits
              </span>
            </div>
          </div>

          {!isTestMode && finalKeywords.length > 0 && availableCredits < SCAN_COST && (
            <div className="mt-3 p-2 bg-destructive/10 border border-destructive/20 rounded-md">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <span className="text-sm text-destructive">
                  Insufficient credits. You need {SCAN_COST} credits ({finalKeywords.length} keywords × {CREDITS_PER_KEYWORD}) but only have {availableCredits}.
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onClose} disabled={isCreating}>
          Cancel
        </Button>
        <Button
          variant="default"
          onClick={handleSubmit}
          disabled={
            isCreating ||
            finalKeywords.length === 0 ||
            (!isTestMode && finalKeywords.length > 0 && availableCredits < SCAN_COST) ||
            (scanTrackingType === "exact_url" && !project?.website)
          }
        >
          {isCreating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              {isTestMode ? "Create & Start Test Scan" : "Create & Start Scan"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
