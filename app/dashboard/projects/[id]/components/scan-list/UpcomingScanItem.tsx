"use client";

import { Badge } from "@/components/ui/badge";
import { Zap, Clock, History, Building2, Link2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Id } from "../../../../../../convex/_generated/dataModel";

interface UpcomingScanItemProps {
  scan: {
    _id: Id<"projectScans">;
    type: "recurring" | "one-time";
    scanType?: "broad_mention" | "exact_url";
    keywords: string[];
    recurringInterval?: "daily" | "weekly" | "monthly";
    nextRunAt: number;
    testMode?: boolean;
    runs?: Id<"projectScanRuns">[];
  };
  projectId: Id<"projects">;
}

export function UpcomingScanItem({ scan, projectId }: UpcomingScanItemProps) {
  const keywordCount = scan.keywords?.length || 0;
  const previousRunsCount = scan.runs?.length || 0;
  
  // Calculate time until next run
  const getTimeUntilNextRun = () => {
    const now = Date.now();
    const timeDiff = scan.nextRunAt - now;
    const hoursDiff = Math.round(timeDiff / (1000 * 60 * 60));
    const daysDiff = Math.round(hoursDiff / 24);
    
    if (hoursDiff < 1) return "Less than 1 hour";
    if (hoursDiff < 24) return `${hoursDiff} hours`;
    if (daysDiff === 1) return "1 day";
    return `${daysDiff} days`;
  };

  const handleClick = () => {
    window.location.href = `/dashboard/projects/${projectId}/scans/${scan._id}`;
  };

  return (
    <div 
      className="p-3 rounded-lg bg-muted/30 hover:bg-gradient-to-br hover:from-muted/40 hover:to-muted/60 border border-border/50 hover:border-border transition-all duration-200 cursor-pointer hover:shadow-sm"
      onClick={handleClick}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              {scan.recurringInterval?.charAt(0).toUpperCase()}{scan.recurringInterval?.slice(1)} recurring scan
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground">{keywordCount} keywords</span>
              {previousRunsCount > 0 && (
                <>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <History className="h-3 w-3" />
                    {previousRunsCount} previous runs
                  </span>
                </>
              )}
            </div>
          </div>
          
          <div className="text-right ml-4">
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
              <Clock className="h-3 w-3" />
              Next in {getTimeUntilNextRun()}
            </div>
            <Badge variant="outline" className="text-xs">
              Scheduled
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {scan.recurringInterval} schedule
          </Badge>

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

          {scan.testMode && (
            <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test Mode
            </Badge>
          )}
          
          {previousRunsCount > 0 && (
            <span className="text-xs text-muted-foreground">
              Click to view run history
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
