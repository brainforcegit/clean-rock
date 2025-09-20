"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Hash, CreditCard } from "lucide-react";
import { type KeywordData } from "../store/discoveryStore";

interface FinalConfirmationScreenProps {
  projectName: string;
  businessDescription: string;
  selectedKeywords: KeywordData[];
  creditsRequired: number;
  availableCredits: number;
  testMode: boolean;
  formatNumber: (num: number) => string;
  onBack: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function FinalConfirmationScreen({
  projectName,
  businessDescription,
  selectedKeywords,
  creditsRequired,
  availableCredits,
  testMode,
  formatNumber,
  onBack,
  onConfirm,
  isLoading = false,
}: FinalConfirmationScreenProps) {
  const isInsufficientCredits = !testMode && creditsRequired > availableCredits;

  return (
    <>
      {/* Header */}
      <div className="p-6 border-b">
        <h2 className="text-lg font-semibold">Confirm & Create Project</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Review your project details before creating
        </p>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6 max-h-[calc(90vh-200px)] overflow-y-auto">
        {testMode && (
          <div className="p-4 bg-orange-50 dark:bg-orange-950/20 border-2 border-orange-200 dark:border-orange-800 rounded-md">
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className="bg-orange-100 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-700 text-sm font-medium"
              >
                ✨ Test Mode Active
              </Badge>
              <div>
                <p className="text-sm font-medium text-orange-700 dark:text-orange-400">
                  No credits will be charged
                </p>
                <p className="text-xs text-orange-600 dark:text-orange-500">
                  This project will use sample data for testing purposes
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Project Overview */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <h3 className="font-medium">Project Overview</h3>
          </div>

          <div className="ml-6 space-y-3 text-sm">
            <div>
              <span className="font-medium text-muted-foreground">Name:</span>
              <p className="mt-1">{projectName}</p>
            </div>
            <div>
              <span className="font-medium text-muted-foreground">Business Description:</span>
              <p className="mt-1 text-muted-foreground leading-relaxed">
                {businessDescription.length > 150
                  ? `${businessDescription.substring(0, 150)}...`
                  : businessDescription
                }
              </p>
            </div>
          </div>
        </div>

        {/* Selected Keywords */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <h3 className="font-medium">Selected Keywords ({selectedKeywords.length})</h3>
          </div>

          <div className="ml-6">
            <div className="max-h-[120px] overflow-y-auto border rounded-md bg-muted/30 p-3 space-y-1">
              {selectedKeywords.slice(0, 10).map((keyword, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3 text-muted-foreground" />
                    <span>{keyword.keyword}</span>
                  </div>
                  {keyword.volume > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {formatNumber(keyword.volume)}/mo
                    </span>
                  )}
                </div>
              ))}
              {selectedKeywords.length > 10 && (
                <div className="text-xs text-muted-foreground text-center pt-2 border-t">
                  ... and {selectedKeywords.length - 10} more keywords
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Credits & Billing */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-blue-500" />
            <h3 className="font-medium">Credits & Billing</h3>
          </div>

          <div className="ml-6">
            <div className={`border rounded-md p-4 ${
              testMode
                ? 'border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/20'
                : isInsufficientCredits
                  ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20'
                  : 'bg-muted/30'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-sm">Credits Required</h4>
                  <p className="text-xs text-muted-foreground">
                    {testMode ? "Test mode - no charges" : `For Reddit thread discovery (${selectedKeywords.length} keywords × 20 credits)`}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`text-xl font-bold ${
                    testMode
                      ? 'text-orange-600 dark:text-orange-400'
                      : isInsufficientCredits
                        ? 'text-red-600'
                        : ''
                  }`}>
                    {testMode ? '0' : formatNumber(creditsRequired)}
                  </span>
                  <p className={`text-xs ${
                    testMode
                      ? 'text-orange-600 dark:text-orange-500'
                      : isInsufficientCredits
                        ? 'text-red-600'
                        : 'text-muted-foreground'
                  }`}>
                    {testMode ? 'Free sample data' : `Available: ${formatNumber(availableCredits)}`}
                  </p>
                </div>
              </div>

              {testMode && (
                <div className="mt-3 p-2 bg-orange-100 dark:bg-orange-900/30 border border-orange-200 dark:border-orange-700 rounded text-xs text-orange-700 dark:text-orange-400">
                  ✨ Test mode uses sample Reddit threads and comments for demonstration purposes
                </div>
              )}

              {!testMode && isInsufficientCredits && (
                <div className="mt-3 p-2 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded text-xs text-red-600 dark:text-red-400">
                  ⚠️ Insufficient credits. You need {formatNumber(creditsRequired - availableCredits)} more credits to proceed.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-between gap-2 p-6 border-t">
        <Button variant="outline" onClick={onBack} disabled={isLoading}>
          Back to Keywords
        </Button>
        <Button
          onClick={onConfirm}
          disabled={isLoading || isInsufficientCredits}
          className="min-w-[140px]"
        >
          {isLoading ? "Creating..." : "Create Project"}
        </Button>
      </div>
    </>
  );
}