"use client";

import React from "react";
import { Loader2, Check } from "lucide-react";

interface LoadingStep {
  id: string;
  title: string;
  description: string;
  status: "pending" | "loading" | "completed" | "error";
}

interface LoadingScreenProps {
  steps: LoadingStep[];
}

export default function LoadingScreen({ steps }: LoadingScreenProps) {
  return (
    <div className="p-8">
      <div className="text-center mb-8">
        <h2 className="text-xl font-semibold mb-2">Analyzing Your Input</h2>
        <p className="text-muted-foreground">
          We're discovering keywords and preparing your Reddit automation
        </p>
      </div>

      <div className="relative max-h-[65vh] overflow-y-auto">
        {steps.map((step, index) => (
          <div key={step.id} className="relative flex items-center">
            {/* Vertical Line */}
            {index < steps.length - 1 && (
              <div
                className={`absolute left-6 top-12 w-0.5 h-16 ${
                  step.status === "completed"
                    ? "bg-primary"
                    : "bg-muted-foreground/20"
                }`}
              />
            )}

            {/* Step Content */}
            <div className="flex items-center gap-4 w-full py-4">
              {/* Step Circle */}
              <div className="flex-shrink-0 relative z-10">
                {step.status === "pending" && (
                  <div className="w-12 h-12 border-2 border-muted-foreground/30 rounded-full bg-background flex items-center justify-center">
                    <span className="text-sm font-medium text-muted-foreground">
                      {index + 1}
                    </span>
                  </div>
                )}
                {step.status === "loading" && (
                  <div className="w-12 h-12 border-2 border-primary rounded-full bg-background flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                )}
                {step.status === "completed" && (
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-6 h-6 text-primary-foreground" />
                  </div>
                )}
                {step.status === "error" && (
                  <div className="w-12 h-12 bg-destructive rounded-full flex items-center justify-center">
                    <span className="text-destructive-foreground text-lg">×</span>
                  </div>
                )}
              </div>

              {/* Step Details */}
              <div className="flex-1">
                <h4
                  className={`font-medium ${
                    step.status === "loading"
                      ? "text-primary"
                      : step.status === "completed"
                        ? "text-primary"
                        : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {step.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}