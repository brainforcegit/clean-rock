"use client";

import { useMemo } from "react";

interface ScanAverageDisplayProps {
  status: "completed" | "running" | "failed" | "scheduled" | "paused" | "pending";
  keywordResults?: Array<{ averageRank: number | null }>;
  errorMessage?: string;
}

export function ScanAverageDisplay({ status, keywordResults, errorMessage }: ScanAverageDisplayProps) {
  const realAverage = useMemo(() => {
    if (!keywordResults || keywordResults.length === 0) return null;
    
    const validAverages = keywordResults
      .map(result => result.averageRank)
      .filter((avg): avg is number => avg !== null && !isNaN(avg) && isFinite(avg));
    
    return validAverages.length > 0 
      ? validAverages.reduce((sum, avg) => sum + avg, 0) / validAverages.length
      : null;
  }, [keywordResults]);

  if (status === "completed" && realAverage !== null) {
    return (
      <div className="text-right">
        <p className="text-xs text-muted-foreground">Avg Rank</p>
        <p className="text-lg font-semibold text-foreground">#{Math.round(realAverage)}</p>
      </div>
    );
  }

  if (status === "running") {
    return (
      <div className="text-right">
        <p className="text-xs text-muted-foreground">Processing</p>
        <p className="text-sm text-muted-foreground">—</p>
      </div>
    );
  }

  if (status === "failed") {
    // Get the error type for display
    let errorType = "Failed";
    if (errorMessage) {
      if (errorMessage.toLowerCase().includes("insufficient credits")) {
        errorType = "No Credits";
      } else if (errorMessage.toLowerCase().includes("api")) {
        errorType = "API Error";
      } else if (errorMessage.toLowerCase().includes("network")) {
        errorType = "Network Error";
      }
    }
    
    return (
      <div className="text-right">
        <p className="text-xs status-negative">{errorType}</p>
        <p className="text-sm text-muted-foreground">—</p>
      </div>
    );
  }

  if (status === "scheduled") {
    return (
      <div className="text-right">
        <p className="text-xs text-muted-foreground">Pending</p>
        <p className="text-sm text-muted-foreground">—</p>
      </div>
    );
  }

  return null;
}
