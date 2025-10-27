"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useScanFormatting } from "../logic/useScanFormatting";
import { useScanOperations } from "../logic/useScanOperations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";
import { ScanListItem } from "./scan-list/ScanListItem";
import { ScanRunItem } from "./scan-list/ScanRunItem";
import { UpcomingScanItem } from "./scan-list/UpcomingScanItem";
import { toast } from "sonner";

interface CompactScansListProps {
  scans: Array<{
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
  }>;
  scanRuns: Array<{
    _id: Id<"projectScanRuns">;
    projectScanId: Id<"projectScans">;
    runNumber: number;
    status: "completed" | "running" | "failed" | "pending" | "scheduled";
    startedAt: number;
    completedAt?: number;
    progress?: number;
    errorMessage?: string;
  }>;
  projectId: Id<"projects">;
}

export default function CompactScansList({ scans, scanRuns, projectId }: CompactScansListProps) {
  const { sortScans, getUpcomingRuns } = useScanFormatting();
  const { triggerExistingScan, createAndTriggerScan, deleteScan } = useScanOperations();
  const user = useCurrentConvexUser();

  // Use scan configurations for upcoming runs
  const upcomingRuns = getUpcomingRuns(scans);
  
  // Process scan runs for recent activity
  const enrichedScanRuns = scanRuns.map(run => {
    const parentScan = scans.find(scan => scan._id === run.projectScanId);
    return {
      ...run,
      parentScan
    };
  }).filter(run => run.parentScan); // Only include runs with valid parent scans
  
  // Sort scan runs by most recent first
  const sortedScanRuns = enrichedScanRuns.sort((a, b) => {
    // Prioritize by status: running > completed > pending > failed
    // Failed scans should appear at the bottom to avoid old failures dominating recent activity
    const statusOrder = { running: 0, completed: 1, pending: 2, failed: 3 };
    const aOrder = statusOrder[a.status as keyof typeof statusOrder] ?? 4;
    const bOrder = statusOrder[b.status as keyof typeof statusOrder] ?? 4;

    if (aOrder !== bOrder) return aOrder - bOrder;

    // Then by time (most recent first)
    return (b.completedAt || b.startedAt) - (a.completedAt || a.startedAt);
  });

  const handleDeleteScan = async (scanId: Id<"projectScans">) => {
    try {
      if (!user) {
        toast.error("User not authenticated");
        return;
      }
      
      const result = await deleteScan(user._id, scanId);
      if (result.success) {
        toast.success("🗑️ Scan deleted successfully", {
          description: "The scan and all its data have been removed",
        });
      } else {
        toast.error(result.error || "Failed to delete scan");
      }
    } catch (error) {
      toast.error("Failed to delete scan");
      console.error("Delete scan error:", error);
    }
  };

  const handleRetryScan = async (scanId: Id<"projectScans">, scanType: "recurring" | "one-time") => {
    try {
      if (scanType === "one-time") {
        // For one-time scans, delete the old scan and create a new one
        // Get the failed scan details to recreate it
        const failedScan = scans.find(s => s._id === scanId);
        if (!failedScan || !user) {
          toast.error("Failed to find scan details or user not authenticated");
          return;
        }
        
        // First delete the failed scan
        const deleteResult = await deleteScan(user._id, scanId);
        if (!deleteResult.success) {
          toast.error(deleteResult.error || "Failed to clean up old scan");
          return;
        }
        
        // Then create a new scan with the same configuration
        const result = await createAndTriggerScan(user._id, {
          projectId: projectId,
          keywords: failedScan.keywords,
          type: "one-time",
          testMode: failedScan.testMode,
        });
        
        if (result.success) {
          toast.success("🔄 New scan started!", {
            description: `Tracking ${failedScan.keywords.length} keyword${failedScan.keywords.length > 1 ? 's' : ''} across AI search engines`,
            duration: 5000,
          });
        } else {
          toast.error(result.error || "Failed to create new scan");
        }
      } else {
        // For recurring scans, just trigger another run
        const result = await triggerExistingScan(scanId);
        if (result.success) {
          toast.success("🔄 Scan restarted!", {
            description: "Your scan is now running and will complete shortly",
            duration: 4000,
          });
        } else {
          toast.error(result.error || "Failed to retry scan");
        }
      }
    } catch (error) {
      toast.error("Failed to retry scan");
      console.error("Retry scan error:", error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-normal">Recent Scans</CardTitle>
        <p className="text-sm text-muted-foreground font-normal">
          Latest scan activity and upcoming scheduled runs
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upcoming Recurring Runs Section */}
        {upcomingRuns.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-normal">
              Upcoming Scans
            </h4>
            <div className="space-y-2">
              {upcomingRuns.slice(0, 3).map((scan) => (
                <UpcomingScanItem key={`upcoming-${scan._id}`} scan={scan} projectId={projectId} />
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity Section - Show Scan Runs */}
        {sortedScanRuns.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-muted-foreground space-y-2">
              <p className="text-sm font-normal">No scan runs yet</p>
              <p className="text-xs">Create your first scan to start tracking rankings</p>
            </div>
          </div>
        ) : (
          <div>
            {upcomingRuns.length > 0 && (
              <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-normal">
                Recent Activity
              </h4>
            )}
            <div className="space-y-2">
              {sortedScanRuns.slice(0, 8).map((scanRun) => (
                <ScanRunItem 
                  key={scanRun._id} 
                  scanRun={scanRun} 
                  projectId={projectId} 
                  onRetry={handleRetryScan}
                  onDelete={handleDeleteScan}
                />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}