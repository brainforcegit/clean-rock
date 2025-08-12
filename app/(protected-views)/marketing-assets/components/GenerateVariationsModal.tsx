"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Sparkles, Wand2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface GenerateVariationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (settings: {
    variationCount: number;
    customPrompt?: string;
  }) => void;
  isGenerating: boolean;
  job: any;
}

export function GenerateVariationsModal({
  isOpen,
  onClose,
  onConfirm,
  isGenerating,
  job,
}: GenerateVariationsModalProps) {
  const [variationCount, setVariationCount] = useState(3);
  const [customPrompt, setCustomPrompt] = useState("");
  const [step, setStep] = useState<"settings" | "confirm">("settings");

  const handleNext = () => {
    if (step === "settings") {
      setStep("confirm");
    }
  };

  const handleBack = () => {
    if (step === "confirm") {
      setStep("settings");
    }
  };

  const handleConfirm = () => {
    onConfirm({
      variationCount,
      customPrompt: customPrompt.trim() || undefined,
    });
  };

  const handleClose = () => {
    setStep("settings");
    setVariationCount(3);
    setCustomPrompt("");
    onClose();
  };

  const totalAssets = job?.formats?.length ? job.formats.length * variationCount : 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {step === "settings" ? "Generate More Variations" : "Confirm Generation"}
          </DialogTitle>
          <DialogDescription>
            {step === "settings"
              ? "Configure how many variations you want to create"
              : "Review your settings before generating"}
          </DialogDescription>
        </DialogHeader>

        {step === "settings" ? (
          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <Label>Number of variations per format</Label>
              <RadioGroup
                value={variationCount.toString()}
                onValueChange={(value) => setVariationCount(parseInt(value))}
              >
                {[1, 3, 5].map((count) => (
                  <div key={count} className="flex items-center space-x-3">
                    <RadioGroupItem value={count.toString()} id={`count-${count}`} />
                    <Label
                      htmlFor={`count-${count}`}
                      className="flex-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span>{count} variation{count > 1 ? "s" : ""}</span>
                        <span className="text-sm text-muted-foreground">
                          {count * (job?.formats?.length || 0)} total assets
                        </span>
                      </div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label htmlFor="custom-prompt">
                Additional instructions (optional)
              </Label>
              <Textarea
                id="custom-prompt"
                placeholder="E.g., Make them more casual, focus on benefits, add urgency..."
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="min-h-[80px]"
              />
              <p className="text-xs text-muted-foreground">
                Provide any specific guidance for the AI when generating variations
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Formats</span>
                <Badge variant="secondary">
                  {job?.formats?.length || 0} selected
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {job?.formats?.map((format: string) => (
                  <Badge key={format} variant="outline" className="text-xs">
                    {format.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Variations</span>
                <span className="text-sm">{variationCount} per format</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Total: {totalAssets} new assets will be generated
                </span>
              </div>
            </div>

            {customPrompt && (
              <div className="rounded-lg border bg-muted/50 p-4 space-y-1">
                <span className="text-sm font-medium">Custom Instructions</span>
                <p className="text-sm text-muted-foreground">{customPrompt}</p>
              </div>
            )}

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-500 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                    Generation will start immediately
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    This will create a new job and redirect you to the results page
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {step === "settings" ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleNext}>
                Next
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleBack} disabled={isGenerating}>
                Back
              </Button>
              <Button onClick={handleConfirm} disabled={isGenerating}>
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Wand2 className="mr-2 h-4 w-4" />
                    Generate {totalAssets} Assets
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}