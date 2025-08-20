"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, ExternalLink, AlertCircle, CheckCircle, Loader2, Clock } from "lucide-react";
import { Id } from "../../../../../../convex/_generated/dataModel";
import { ScanStatusBadge } from "./ScanStatusBadge";
import { ScanTypeBadge } from "./ScanTypeBadge";
import { useRouter } from "next/navigation";

interface ScanRunItemProps {
  scanRun: {
    _id: Id<"projectScanRuns">;
    projectScanId: Id<"projectScans">;
    runNumber: number;
    status: "completed" | "running" | "failed" | "pending";
    startedAt: number;
    completedAt?: number;
    progress?: number;
    errorMessage?: string;
    parentScan?: {
      _id: Id<"projectScans">;
      type: "recurring" | "one-time";
      keywords: string[];
      recurringInterval?: "daily" | "weekly" | "monthly";
      testMode?: boolean;
    };
  };
  projectId: Id<"projects">;
  onRetry?: (scanId: Id<"projectScans">, scanType: "recurring" | "one-time") => Promise<void>;
}

export function ScanRunItem({ scanRun, projectId, onRetry }: ScanRunItemProps) {
  const [isRetrying, setIsRetrying] = useState(false);
  const router = useRouter();

  if (!scanRun.parentScan) {
    return null; // Skip if no parent scan data
  }

  const { parentScan } = scanRun;
  
  // Format scan run description
  const getScanDescription = () => {
    if (parentScan.type === "recurring") {
      return `Run #${scanRun.runNumber} of ${parentScan.recurringInterval} recurring scan`;
    } else {
      return "One-time scan";
    }
  };

  // Format time info
  const getTimeInfo = () => {
    const now = Date.now();
    
    if (scanRun.status === "running") {
      const elapsed = Math.floor((now - scanRun.startedAt) / (1000 * 60));
      return `Running for ${elapsed}m`;
    }
    
    if (scanRun.status === "completed" && scanRun.completedAt) {
      const elapsed = Math.floor((now - scanRun.completedAt) / (1000 * 60 * 60));
      if (elapsed < 1) return "Just completed";
      if (elapsed < 24) return `Completed ${elapsed}h ago`;
      const days = Math.floor(elapsed / 24);
      return `Completed ${days}d ago`;
    }
    
    if (scanRun.status === "failed") {
      const elapsed = Math.floor((now - scanRun.startedAt) / (1000 * 60 * 60));
      if (elapsed < 1) return "Just failed";
      if (elapsed < 24) return `Failed ${elapsed}h ago`;
      const days = Math.floor(elapsed / 24);
      return `Failed ${days}d ago`;
    }
    
    return "Pending";
  };

  const handleRetry = async () => {
    if (!onRetry) return;
    
    setIsRetrying(true);
    try {
      await onRetry(scanRun.projectScanId, parentScan.type);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleViewResults = () => {
    // Navigate to the parent scan configuration, not the run
    router.push(`/dashboard/projects/${projectId}/scans/${scanRun.projectScanId}`);
  };

  return (
    <Card className="p-3 hover:bg-muted/30 transition-colors border-l-2 border-l-transparent hover:border-l-primary/20">
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium truncate">{getScanDescription()}</span>
            <ScanTypeBadge type={parentScan.type} interval={parentScan.recurringInterval} />
            {parentScan.testMode && (
              <Badge variant="outline" className="text-xs">Test</Badge>
            )}
          </div>
          
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{parentScan.keywords.length} keywords</span>
            <span>{getTimeInfo()}</span>
            {scanRun.status === "running" && scanRun.progress && (
              <span>{scanRun.progress}% complete</span>
            )}
          </div>
          
          {scanRun.status === "failed" && scanRun.errorMessage && (
            <div className="mt-1 text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              <span className="truncate">{scanRun.errorMessage}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 ml-3">
          <ScanStatusBadge status={scanRun.status} progress={scanRun.progress} />
          
          {scanRun.status === "completed" && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleViewResults}
              className="text-xs h-7 px-2"
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              View
            </Button>
          )}
          
          {scanRun.status === "failed" && onRetry && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRetry}
              disabled={isRetrying}
              className="text-xs h-7 px-2"
            >
              {isRetrying ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <RotateCcw className="h-3 w-3 mr-1" />
              )}
              Retry
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}