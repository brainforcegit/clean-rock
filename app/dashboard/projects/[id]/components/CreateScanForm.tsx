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
import { Loader2, Play, Clock, Repeat, Zap } from "lucide-react";
import { useScanOperations } from "../logic/useScanOperations";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { toast } from "sonner";

interface CreateScanFormProps {
  projectId: Id<"projects">;
  userId: Id<"users">;
  onClose: () => void;
}

type ScanType = "one-time" | "recurring";
type RecurringInterval = "daily" | "weekly" | "monthly";

export default function CreateScanForm({ projectId, userId, onClose }: CreateScanFormProps) {
  const [scanType, setScanType] = useState<ScanType>("one-time");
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

  const isTestMode = project?.testMode || false;

  const handleSubmit = async () => {
    if (!project || !userId) return;

    setIsCreating(true);
    
    try {
      // Determine keywords to use
      let keywords: string[] = [];
      
      if (useProjectKeywords) {
        keywords = project.keywords || [];
      } else {
        keywords = customKeywords
          .split('\n')
          .map(k => k.trim())
          .filter(k => k.length > 0);
      }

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
        recurringInterval: scanType === "recurring" ? recurringInterval : undefined,
        testMode: isTestMode,
      });

      if (result.success) {
        toast.success(result.message || "Scan created successfully!");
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

  const customKeywordsList = customKeywords
    .split('\n')
    .map(k => k.trim())
    .filter(k => k.length > 0);

  const finalKeywords = useProjectKeywords ? (project?.keywords || []) : customKeywordsList;

  return (
    <div className="space-y-6">
      {/* Test Mode Notification */}
      {isTestMode && (
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-md">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test Mode
            </Badge>
            <span className="text-sm text-orange-600">This scan will use zero credits and sample data</span>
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
        <Card>
          <CardContent className="p-4">
            <Label className="text-sm font-medium mb-2 block">
              Keywords to be scanned ({finalKeywords.length})
            </Label>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {finalKeywords.slice(0, 10).map((keyword, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {keyword}
                </Badge>
              ))}
              {finalKeywords.length > 10 && (
                <Badge variant="outline" className="text-xs">
                  +{finalKeywords.length - 10} more
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Engines Info */}
      <Card>
        <CardContent className="p-4">
          <Label className="text-sm font-medium mb-2 block">
            AI Engines to Scan
          </Label>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">ChatGPT</Badge>
            <Badge variant="outline">Claude</Badge>
            <Badge variant="outline">Gemini</Badge>
            <Badge variant="outline">Perplexity</Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Each keyword will be scanned across all 4 AI engines
          </p>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onClose} disabled={isCreating}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isCreating || finalKeywords.length === 0}>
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