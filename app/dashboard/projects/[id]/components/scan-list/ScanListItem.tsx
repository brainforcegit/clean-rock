"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Zap, RotateCcw, Building2, Link2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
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
    scanType?: "broad_mention" | "exact_url";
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

  // Detect any engine failures across keywords for this latest run
  const errorSummary = (() => {
    try {
      let failedEngines = 0;
      let affectedKeywords = 0;
      keywordResults?.forEach((kr: any) => {
        let hasError = false;
        const engines = kr.engines || {};
        Object.values(engines).forEach((e: any) => {
          if (!e) return;
          const rankingsEmpty = !e.rankings || e.rankings.length === 0;
          const sourcesEmpty = !e.sources || e.sources.length === 0;
          const failed = e.status === 'failed' || (rankingsEmpty && sourcesEmpty && !!e.error);
          if (failed) {
            failedEngines += 1;
            hasError = true;
          }
        });
        if (hasError) affectedKeywords += 1;
      });
      return { failedEngines, affectedKeywords };
    } catch {
      return { failedEngines: 0, affectedKeywords: 0 };
    }
  })();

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

          {/* Scan Type Badge */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                {scan.scanType === "exact_url" ? (
                  <Badge variant="outline" className="text-xs flex items-center gap-1 cursor-help">
                    <Link2 className="h-3 w-3" />
                    URL Tracking
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-xs flex items-center gap-1 cursor-help">
                    <Building2 className="h-3 w-3" />
                    Brand Tracking
                  </Badge>
                )}
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs max-w-xs">
                  {scan.scanType === "exact_url"
                    ? "Tracking a specific URL (e.g., amazon.com/dp/B08XYZ123) - perfect for product pages, articles, or specific landing pages"
                    : "Tracking brand/company mentions (e.g., 'Ahrefs' anywhere in results) - tracks your brand presence across AI engines"
                  }
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {errorSummary.failedEngines > 0 && (
            <Badge variant="outline" className="text-xs text-destructive border-destructive/40">
              {errorSummary.affectedKeywords} keywords with failures
            </Badge>
          )}
          
          {scan.testMode && (
            <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test
            </Badge>
          )}
          
          {scan.status === "running" && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
              Processing...
            </div>
          )}
          
          {scan.status === "failed" && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 text-xs px-2 text-destructive hover:text-destructive"
              onClick={handleRetryClick}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
        </div>

        {/* Error Message Display */}
        {scan.status === "failed" && latestRun?.errorMessage && (
          <div className="mt-2 text-xs text-destructive">
            <strong>Error:</strong> {latestRun.errorMessage}
          </div>
        )}
      </div>
    </div>
  );
}
