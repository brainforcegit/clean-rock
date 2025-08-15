"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import ScanCard from "./ScanCard";
import CreateScanForm from "./CreateScanForm";
import { useProjectScans } from "../hooks/useScanOperations";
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
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // Get real scan data from Convex
  const { scans: realScans, isLoading, hasActiveScans } = useProjectScans(
    projectId, 
    user?._id as Id<"users">
  );

  // Only show real Convex scans - no fallback to mock data
  const filteredScans = realScans.filter(scan => {
    if (typeFilter !== "all" && scan.type !== typeFilter) return false;
    if (statusFilter !== "all" && scan.status !== statusFilter) return false;
    return true;
  });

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
            <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              History of scans performed for this project
            </p>
          </div>
          <div className="flex gap-2">
            {!isOverviewMode && (
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="h-8">
                    <Plus className="h-4 w-4 mr-1" />
                    New Scan
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Create New Scan</DialogTitle>
                  </DialogHeader>
                  <CreateScanForm 
                    projectId={projectId}
                    userId={user?._id as Id<"users">}
                    onClose={() => setIsCreateDialogOpen(false)}
                  />
                </DialogContent>
              </Dialog>
            )}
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
                  </SelectContent>
                </Select>
              </>
            )}
            <Select value={timeFilter} onValueChange={setTimeFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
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
              {!isOverviewMode && user?._id && (
                <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-1" />
                      Create Your First Scan
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Create New Scan</DialogTitle>
                    </DialogHeader>
                    <CreateScanForm 
                      projectId={projectId}
                      userId={user._id}
                      onClose={() => setIsCreateDialogOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}