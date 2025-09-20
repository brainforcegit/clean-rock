"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Globe, Hash } from "lucide-react";

interface ConfigScreenProps {
  projectName: string;
  setProjectName: (name: string) => void;
  businessDescription: string;
  setBusinessDescription: (description: string) => void;
  testMode: boolean;
  setTestMode: (enabled: boolean) => void;
  inputType: "domains" | "keywords";
  initialDomains: string[];
  initialKeywords: string[];
  onCancel: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function ConfigScreen({
  projectName,
  setProjectName,
  businessDescription,
  setBusinessDescription,
  testMode,
  setTestMode,
  inputType,
  initialDomains,
  initialKeywords,
  onCancel,
  onConfirm,
  isLoading = false,
}: ConfigScreenProps) {
  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-x-10 p-6 border-b">
        <div>
          <h2 className="text-lg font-semibold">Project Setup</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Tell us about your project and business
          </p>
        </div>
        <div className="flex items-center gap-5">
          <span
            className={`text-sm font-medium whitespace-nowrap ${testMode ? "text-orange-500" : ""}`}
          >
            ✨ Test Mode
          </span>
          <Switch
            checked={testMode}
            onCheckedChange={setTestMode}
            className={`scale-150 ${testMode ? "data-[state=checked]:bg-orange-400" : ""}`}
          />
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6 max-h-[calc(90vh-200px)] overflow-y-auto">
        {testMode && (
          <div className="p-3 bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 rounded-md">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800 text-xs"
              >
                ✨ Test Mode
              </Badge>
              <span className="text-sm text-orange-600 dark:text-orange-400">
                Uses sample data - no credits will be used
              </span>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {/* Project Name */}
          <div>
            <h4 className="font-medium text-sm mb-2">Project Name *</h4>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Local SEO Service Reddit Outreach"
              className="w-full"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Give your project a descriptive name
            </p>
          </div>

          {/* Business Description */}
          <div>
            <h4 className="font-medium text-sm mb-2">Business Description *</h4>
            <Textarea
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              placeholder="Describe your business, product, or service. This will be used to generate contextual AI replies that sound natural and relevant to Reddit discussions."
              className="w-full min-h-[120px] max-h-[200px] resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This description will help our AI generate more relevant and contextual replies
            </p>
          </div>

          {/* What we'll analyze */}
          <div>
            <h4 className="font-medium text-sm mb-2">
              {inputType === "domains" ? "Domains to Analyze" : "Keywords to Expand"}
            </h4>
            <div className="h-[100px] border rounded-md bg-muted/30 overflow-y-auto p-3 space-y-1">
              {inputType === "domains"
                ? initialDomains.map((domain, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <Globe className="h-3 w-3 flex-shrink-0" />
                      {domain}
                    </div>
                  ))
                : initialKeywords.map((keyword, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <Hash className="h-3 w-3 flex-shrink-0" />
                      {keyword}
                    </div>
                  ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-2 p-6 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          disabled={
            isLoading ||
            !projectName.trim() ||
            !businessDescription.trim()
          }
        >
          Next: Keyword Discovery
        </Button>
      </div>
    </>
  );
}