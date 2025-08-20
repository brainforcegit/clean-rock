"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useScanFormatting } from "../logic/useScanFormatting";
import { useScanOperations } from "../logic/useScanOperations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";
import { ScanListItem } from "./scan-list/ScanListItem";
import { UpcomingScanItem } from "./scan-list/UpcomingScanItem";
import { toast } from "sonner";

interface CompactScansListProps {
  scans: Array<{
    _id: Id<"projectScans">;
    type: "recurring" | "one-time";
    status: "completed" | "running" | "failed" | "scheduled" | "paused" | "pending";
    keywords: string[];
    createdAt: number;
    recurringInterval?: "daily" | "weekly" | "monthly";
    nextRunAt?: number;
    lastRunCompletedAt?: number;
    testMode?: boolean;
  }>;
  projectId: Id<"projects">;
}

export default function CompactScansList({ scans, projectId }: CompactScansListProps) {
  const { sortScans, getUpcomingRuns } = useScanFormatting();
  const { triggerExistingScan, createAndTriggerScan, deleteScan } = useScanOperations();
  const user = useCurrentConvexUser();

  const sortedScans = sortScans(scans);
  const upcomingRuns = getUpcomingRuns(scans);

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
          toast.success("New scan created and started successfully!");
        } else {
          toast.error(result.error || "Failed to create new scan");
        }
      } else {
        // For recurring scans, just trigger another run
        const result = await triggerExistingScan(scanId);
        if (result.success) {
          toast.success(result.message || "Scan retried successfully!");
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
        <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
        <p className="text-sm text-muted-foreground font-light">
          Latest scan activity and upcoming scheduled runs
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upcoming Recurring Runs Section */}
        {upcomingRuns.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
              Upcoming Scans
            </h4>
            <div className="space-y-2">
              {upcomingRuns.slice(0, 3).map((scan) => (
                <UpcomingScanItem key={`upcoming-${scan._id}`} scan={scan} projectId={projectId} />
              ))}
            </div>
          </div>
        )}

        {/* Recent Scans Section */}
        {sortedScans.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-muted-foreground space-y-2">
              <p className="text-sm font-light">No scans yet</p>
              <p className="text-xs">Create your first scan to start tracking rankings</p>
            </div>
          </div>
        ) : (
          <div>
            {upcomingRuns.length > 0 && (
              <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
                Recent Activity
              </h4>
            )}
            <div className="space-y-2">
              {sortedScans.slice(0, 8).map((scan) => (
                <ScanListItem key={scan._id} scan={scan} projectId={projectId} onRetry={handleRetryScan} />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}