"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Step {
  number: number;
  label: string;
  completed: boolean;
}

interface ProgressBarProps {
  currentStep: number;
  onStepClick: (step: number) => void;
}

const steps: Step[] = [
  { number: 1, label: "Upload Image", completed: false },
  { number: 2, label: "Choose Style", completed: false },
  { number: 3, label: "Generate", completed: false },
  { number: 4, label: "Edit & Review", completed: false },
  { number: 5, label: "Create Portal", completed: false },
];

export function ProgressBar({ currentStep, onStepClick }: ProgressBarProps) {
  return (
    <div className="w-full bg-white border-b">
      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="relative">
          {/* Progress line */}
          <div className="absolute left-0 top-8 h-0.5 w-full bg-gray-200">
            <div 
              className="h-full bg-purple-600 transition-all duration-300"
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
            />
          </div>

          {/* Steps */}
          <div className="relative flex justify-between">
            {steps.map((step) => {
              const isCompleted = step.number < currentStep;
              const isActive = step.number === currentStep;
              const isClickable = step.number <= currentStep + 1 && (currentStep > 1 || step.number === 1);

              return (
                <button
                  key={step.number}
                  onClick={() => isClickable && onStepClick(step.number)}
                  disabled={!isClickable}
                  className={cn(
                    "flex flex-col items-center gap-2 group",
                    isClickable && "cursor-pointer",
                    !isClickable && "cursor-not-allowed opacity-50"
                  )}
                >
                  {/* Circle */}
                  <div
                    className={cn(
                      "w-16 h-16 rounded-full flex items-center justify-center text-sm font-medium transition-all",
                      "border-2 bg-white",
                      isCompleted && "border-purple-600 bg-purple-600 text-white",
                      isActive && "border-purple-600 bg-white text-purple-600 ring-4 ring-purple-100",
                      !isCompleted && !isActive && "border-gray-300 text-gray-400",
                      isClickable && !isActive && "group-hover:border-purple-400"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="w-6 h-6" />
                    ) : (
                      step.number
                    )}
                  </div>

                  {/* Label */}
                  <span
                    className={cn(
                      "text-sm font-medium transition-colors",
                      isActive && "text-purple-600",
                      isCompleted && "text-gray-700",
                      !isCompleted && !isActive && "text-gray-400"
                    )}
                  >
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}