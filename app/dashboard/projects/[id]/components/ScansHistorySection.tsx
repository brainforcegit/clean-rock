"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ScanCard from "./ScanCard";
import { useProjectScans } from "../logic/useScanOperations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";

import { Scan } from "./types";

interface ScansHistorySectionProps {
  scans: Scan[];
  timeFilter: string;
  setTimeFilter: (value: string) => void;
  isOverviewMode?: boolean;
}

// Mock data removed - using only real Convex data

export default function ScansHistorySection({ scans, timeFilter, setTimeFilter, isOverviewMode = false }: ScansHistorySectionProps) {
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const user = useCurrentConvexUser();
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // Convert timeFilter to hours for filtering
  const getHoursFromTimeFilter = (filter: string): number => {
    switch (filter) {
      case "30m": return 0.5;
      case "1h": return 1;
      case "24h": return 24;
      case "7d": return 24 * 7;
      case "30d": return 24 * 30;
      case "90d": return 24 * 90;
      case "1y": return 24 * 365;
      default: return 24 * 30; // Default to 30 days
    }
  };

  // Get real scan data from Convex
  const { scans: realScans, isLoading, hasActiveScans } = useProjectScans(
    projectId, 
    user?._id as Id<"users">
  );

  // Apply live filters to scans
  const filteredScans = React.useMemo(() => {
    const now = Date.now();
    const hoursToFilter = getHoursFromTimeFilter(timeFilter);
    const cutoffTime = now - (hoursToFilter * 60 * 60 * 1000);

    console.log('🔍 Filter Debug Info:', {
      totalScans: realScans.length,
      typeFilter,
      statusFilter,
      timeFilter,
      cutoffTime: new Date(cutoffTime).toISOString(),
      scanStatuses: realScans.map(scan => ({ id: scan._id, status: scan.status, type: scan.type, createdAt: new Date(scan._creationTime).toISOString() }))
    });

    const filtered = realScans.filter(scan => {
      const typeMatch = typeFilter === "all" || scan.type === typeFilter;
      const statusMatch = statusFilter === "all" || scan.status === statusFilter;
      const timeMatch = scan._creationTime >= cutoffTime;
      
      console.log(`Scan ${scan._id}: type=${typeMatch}, status=${statusMatch}, time=${timeMatch}, finalResult=${typeMatch && statusMatch && timeMatch}`);
      
      return typeMatch && statusMatch && timeMatch;
    });

    console.log('✅ Filtered Results:', filtered.length, 'scans');
    return filtered;
  }, [realScans, typeFilter, statusFilter, timeFilter]);

  const displayedScans = isOverviewMode ? filteredScans.slice(0, 3) : filteredScans;

  const handleScanAction = (action: 'pause' | 'retry', scanId: string) => {
    // TODO: Implement scan action handling
    console.log(`${action} scan ${scanId}`);
  };

  return (
    <Card className="">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-light">
              Recent Scans {!isOverviewMode && `(${filteredScans.length})`}
            </CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              {isOverviewMode 
                ? "History of scans performed for this project"
                : `${filteredScans.length} scan${filteredScans.length !== 1 ? 's' : ''} found with current filters`
              }
            </p>
          </div>
          <div className="flex gap-2">
            {!isOverviewMode && (
              <>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="recurring">Recurring</SelectItem>
                    <SelectItem value="one-time">One-time</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
            <Select value={timeFilter} onValueChange={setTimeFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30m">Last 30 minutes</SelectItem>
                <SelectItem value="1h">Last hour</SelectItem>
                <SelectItem value="24h">Last 24 hours</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
                <SelectItem value="1y">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-20 bg-muted rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : displayedScans.length > 0 ? (
            displayedScans.map((scan) => (
              <ScanCard
                key={scan._id}
                scan={scan}
                projectId={projectId}
                onAction={handleScanAction}
              />
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No scans found</p>
              <p className="text-xs text-muted-foreground">Use the "Run Scan Now" button above to create your first scan</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}