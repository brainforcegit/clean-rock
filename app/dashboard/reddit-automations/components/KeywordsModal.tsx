"use client";

import React from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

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
            <div className="overflow-auto max-h-full">
              <table className="w-full">
                <thead className="sticky top-0 bg-muted/50 border-b">
                  <tr>
                    <th className="text-left p-4 font-medium text-sm">Keyword</th>
                    <th className="text-left p-4 font-medium text-sm">Search Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {keywords.map((keyword, index) => (
                    <tr
                      key={index}
                      className="border-b hover:bg-muted/30 transition-colors"
                    >
                      <td className="p-4">
                        <span className="font-medium">{keyword.keyword}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-muted-foreground">
                          {keyword.searchVolume > 0
                            ? `${formatNumber(keyword.searchVolume)}/mo`
                            : "—"
                          }
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-muted/20">
          <div className="text-sm text-muted-foreground">
            Total: {keywords.length} keywords
            {keywords.length > 0 && (
              <span className="ml-4">
                Total monthly searches: {formatNumber(
                  keywords.reduce((sum, k) => sum + k.searchVolume, 0)
                )}
              </span>
            )}
          </div>
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}