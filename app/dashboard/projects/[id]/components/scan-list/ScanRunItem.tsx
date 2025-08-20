"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, ExternalLink, Zap, Trash2 } from "lucide-react";
import { Id } from "../../../../../../convex/_generated/dataModel";
import { ScanStatusBadge } from "./ScanStatusBadge";
import { ScanTypeBadge } from "./ScanTypeBadge";
import { ScanAverageDisplay } from "./ScanAverageDisplay";
import { useQuery } from "convex/react";
import { api } from "../../../../../../convex/_generated/api";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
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
  onDelete?: (scanId: Id<"projectScans">) => Promise<void>;
}

export function ScanRunItem({ scanRun, projectId, onRetry, onDelete }: ScanRunItemProps) {
  const [isRetrying, setIsRetrying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const user = useCurrentConvexUser();

  if (!scanRun.parentScan) {
    return null; // Skip if no parent scan data
  }

  const { parentScan } = scanRun;

  // Fetch keyword results for this specific scan run (only for completed scans)
  const keywordResults = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    user?._id && scanRun.status === "completed" ? { 
      scanRunId: scanRun._id,
      userId: user._id 
    } : "skip"
  );

  // Transform keyword results for ScanAverageDisplay
  const transformedKeywordResults = keywordResults?.map(result => ({
    averageRank: result.engines ? 
      Object.values(result.engines).reduce((acc, engine) => {
        if (engine?.projectRank) acc.push(engine.projectRank);
        return acc;
      }, [] as number[]).reduce((sum, rank, _, arr) => sum + rank / arr.length, 0) || null
      : null
  })) || [];
  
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

  const handleDelete = async () => {
    if (!onDelete) return;
    
    setIsDeleting(true);
    try {
      await onDelete(scanRun.projectScanId);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewResults = () => {
    // Navigate to specific scan run details
    router.push(`/dashboard/projects/${projectId}/scans/${scanRun.projectScanId}/runs/${scanRun._id}`);
  };

  const handleScanClick = () => {
    // Navigate to specific scan run details
    router.push(`/dashboard/projects/${projectId}/scans/${scanRun.projectScanId}/runs/${scanRun._id}`);
  };

  return (
    <div 
      className="p-3 rounded-lg bg-muted/20 hover:bg-gradient-to-br hover:from-muted/30 hover:to-muted/50 border border-border/30 hover:border-border/60 transition-all duration-200 cursor-pointer group hover:shadow-sm"
      onClick={handleScanClick}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              {getScanDescription()}
            </p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
              <span>{parentScan.keywords.length} keywords</span>
              <span>{getTimeInfo()}</span>
              {scanRun.status === "running" && scanRun.progress && (
                <span>{scanRun.progress}% complete</span>
              )}
            </div>
          </div>
          
          <div className="text-right ml-4">
            <ScanAverageDisplay 
              status={scanRun.status}
              keywordResults={transformedKeywordResults}
              errorMessage={scanRun.errorMessage}
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <ScanStatusBadge status={scanRun.status} progress={scanRun.progress} />
          <ScanTypeBadge type={parentScan.type} interval={parentScan.recurringInterval} />
          
          {parentScan.testMode && (
            <Badge variant="outline" className="bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test
            </Badge>
          )}
          
          {scanRun.status === "running" && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              Processing...
            </div>
          )}
          
          {scanRun.status === "failed" && (
            <div className="flex gap-1">
              {onRetry && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 text-xs px-2 hover:bg-white hover:text-black"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRetry();
                  }}
                  disabled={isRetrying}
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Retry
                </Button>
              )}
              {onDelete && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 text-xs px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  disabled={isDeleting}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Error Message Display */}
        {scanRun.status === "failed" && scanRun.errorMessage && (
          <div className="mt-2 text-xs text-red-600 dark:text-red-400">
            <strong>Error:</strong> {scanRun.errorMessage}
          </div>
        )}
      </div>
    </div>
  );
}