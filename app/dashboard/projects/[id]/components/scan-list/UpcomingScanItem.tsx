"use client";

import { Badge } from "@/components/ui/badge";
import { Zap } from "lucide-react";
import { useScanFormatting } from "../../logic/useScanFormatting";
import { Id } from "../../../../../../convex/_generated/dataModel";
import { ScanStatusBadge } from "./ScanStatusBadge";
import { ScanTypeBadge } from "./ScanTypeBadge";

interface UpcomingScanItemProps {
  scan: {
    _id: Id<"projectScans">;
    type: "recurring" | "one-time";
    keywords: string[];
    recurringInterval?: "daily" | "weekly" | "monthly";
    nextRunAt: number;
    testMode?: boolean;
  };
  projectId: Id<"projects">;
}

export function UpcomingScanItem({ scan, projectId }: UpcomingScanItemProps) {
  const { formatUpcomingTime } = useScanFormatting();
  
  const keywordCount = scan.keywords?.length || 0;
  const timeText = formatUpcomingTime(scan.nextRunAt);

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
              Recurring {scan.recurringInterval} scan • {keywordCount} keywords
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {timeText}
            </p>
          </div>
          
          <div className="text-right ml-4">
            <p className="text-xs text-muted-foreground">Next Run</p>
            <p className="text-sm text-muted-foreground">Scheduled</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <ScanStatusBadge status="scheduled" />
          <ScanTypeBadge type={scan.type} recurringInterval={scan.recurringInterval} />
          
          {scan.testMode && (
            <Badge variant="outline" className="bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Test
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}