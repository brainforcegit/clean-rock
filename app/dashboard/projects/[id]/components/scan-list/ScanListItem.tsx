"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Zap, RotateCcw } from "lucide-react";
import { useLiveScanData } from "../../logic/useScanOperations";
import { useScanFormatting } from "../../logic/useScanFormatting";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../../convex/_generated/dataModel";
import { ScanStatusBadge } from "./ScanStatusBadge";
import { ScanTypeBadge } from "./ScanTypeBadge";
import { ScanAverageDisplay } from "./ScanAverageDisplay";

interface ScanListItemProps {
  scan: {
    _id: Id<"projectScans">;
    type: "recurring" | "one-time";
    status: "completed" | "running" | "failed" | "scheduled" | "paused" | "pending";
    keywords: string[];
    createdAt: number;
    recurringInterval?: "daily" | "weekly" | "monthly";
    nextRunAt?: number;
    lastRunCompletedAt?: number;
    testMode?: boolean;
  };
  projectId: Id<"projects">;
  onRetry?: (scanId: Id<"projectScans">, scanType: "recurring" | "one-time") => void;
}

export function ScanListItem({ scan, projectId, onRetry }: ScanListItemProps) {
  const user = useCurrentConvexUser();
  const { keywordResults, latestRun } = useLiveScanData(scan._id, user?._id as Id<"users">);
  const { formatScanDescription, formatTimeAgo } = useScanFormatting();

  const handleScanClick = () => {
    window.location.href = `/dashboard/projects/${projectId}/scans/${scan._id}`;
  };

  const handleRetryClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRetry?.(scan._id, scan.type);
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
              {formatScanDescription(scan)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {formatTimeAgo(scan)}
            </p>
          </div>
          
          <div className="text-right ml-4">
            <ScanAverageDisplay 
              status={scan.status}
              keywordResults={keywordResults}
              errorMessage={latestRun?.errorMessage}
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <ScanStatusBadge status={scan.status} />
          <ScanTypeBadge type={scan.type} recurringInterval={scan.recurringInterval} />
          
          {scan.testMode && (
            <Badge variant="outline" className="bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test
            </Badge>
          )}
          
          {scan.status === "running" && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              Processing...
            </div>
          )}
          
          {scan.status === "failed" && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 text-xs px-2 text-red-600 hover:text-red-700"
              onClick={handleRetryClick}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
        </div>

        {/* Error Message Display */}
        {scan.status === "failed" && latestRun?.errorMessage && (
          <div className="mt-2 text-xs text-red-600 dark:text-red-400">
            <strong>Error:</strong> {latestRun.errorMessage}
          </div>
        )}
      </div>
    </div>
  );
}