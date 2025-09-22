"use client";

import React from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface KeywordData {
  keyword: string;
  searchVolume: number;
  source?: "original" | "openrouter";
}

interface KeywordsModalProps {
  isOpen: boolean;
  onClose: () => void;
  keywords: KeywordData[];
  projectName: string;
}

export default function KeywordsModal({
  isOpen,
  onClose,
  keywords,
  projectName,
}: KeywordsModalProps) {
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };


  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-[800px] max-h-[80vh] bg-background border border-border rounded-lg shadow-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Project Keywords</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {projectName} • {keywords.length} keywords
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {keywords.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-muted-foreground">No keywords available</p>
            </div>
          ) : (
            <div className="overflow-auto max-h-full p-6">
              <div className="flex flex-wrap gap-3">
                {keywords.map((keyword, index) => (
                  <div key={index} className="flex flex-col items-start gap-1">
                    <Badge
                      variant="secondary"
                      className="text-sm px-3 py-1 h-auto font-medium bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700 hover:bg-blue-100 dark:hover:bg-blue-950/50 transition-colors"
                    >
                      {keyword.keyword}
                    </Badge>
                    {keyword.searchVolume > 0 && (
                      <span className="text-xs text-muted-foreground ml-1">
                        {formatNumber(keyword.searchVolume)}/mo
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-muted/20">
          <div className="text-sm text-muted-foreground">
            Total: {keywords.length} keywords
          </div>
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}