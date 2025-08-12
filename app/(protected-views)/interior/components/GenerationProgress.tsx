"use client";

import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Sparkles, Upload, Palette, Image, CheckCircle } from "lucide-react";

interface GenerationProgressProps {
  isGenerating: boolean;
  progress?: number;
}

export function GenerationProgress({ isGenerating, progress = 0 }: GenerationProgressProps) {
  if (!isGenerating) return null;

  const steps = [
    { icon: Upload, label: "Uploading image", progress: 25 },
    { icon: Palette, label: "Applying style", progress: 50 },
    { icon: Image, label: "Generating designs", progress: 75 },
    { icon: CheckCircle, label: "Finalizing", progress: 100 },
  ];

  const currentStep = steps.findIndex(step => step.progress > progress) || 0;

  return (
    <Card className="p-6 mb-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center animate-pulse">
          <Sparkles className="h-4 w-4 text-purple-600" />
        </div>
        <div>
          <h3 className="font-semibold">Generating Your Designs</h3>
          <p className="text-sm text-gray-600">
            {steps[currentStep]?.label || "Processing..."}
          </p>
        </div>
      </div>

      <Progress value={progress} className="mb-4" />

      <div className="grid grid-cols-4 gap-2">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isComplete = progress >= step.progress;
          const isCurrent = index === currentStep;

          return (
            <div
              key={index}
              className={`flex flex-col items-center gap-1 ${
                isComplete ? "text-purple-600" : "text-gray-400"
              }`}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${
                  isComplete
                    ? "bg-purple-100"
                    : isCurrent
                    ? "bg-gray-100"
                    : "bg-gray-50"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-xs text-center">{step.label}</span>
            </div>
          );
        })}
      </div>

      <p className="text-sm text-gray-500 text-center mt-4">
        Estimated time: less than 60 seconds
      </p>
    </Card>
  );
}