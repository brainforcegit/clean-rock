"use client";

import React from "react";
import { Check } from "lucide-react";

interface Step {
  number: number;
  title: string;
  isCompleted: boolean;
  isActive: boolean;
}

interface StepIndicatorProps {
  steps: Step[];
}

export default function StepIndicator({ steps }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center w-full px-6 py-4 border-b bg-muted/20">
      <div className="flex items-center space-x-3">
        {steps.map((step, index) => (
          <React.Fragment key={step.number}>
            <div className="flex items-center space-x-2">
              {/* Step Circle */}
              <div
                className={`
                  flex items-center justify-center min-w-8 min-h-8 w-8 h-8 rounded-full text-sm font-semibold flex-shrink-0 transition-all duration-300
                  ${
                    step.isCompleted
                      ? "bg-primary text-primary-foreground scale-90"
                      : step.isActive
                      ? "bg-primary text-primary-foreground ring-2 ring-primary/20 scale-100"
                      : "bg-muted text-muted-foreground border-2 border-border scale-75"
                  }
                `}
              >
                {step.isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  step.number
                )}
              </div>

              {/* Step Title - Only show for active step */}
              {step.isActive && (
                <span className="text-sm font-medium text-foreground animate-in fade-in-0 slide-in-from-left-2 duration-300">
                  {step.title}
                </span>
              )}
            </div>

            {/* Connector Line */}
            {index < steps.length - 1 && (
              <div
                className={`
                  transition-all duration-300
                  ${
                    step.isActive
                      ? "w-6 h-0.5"
                      : "w-4 h-0.5"
                  }
                  ${
                    steps[index + 1].isCompleted || step.isCompleted
                      ? "bg-primary"
                      : "bg-border"
                  }
                `}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}