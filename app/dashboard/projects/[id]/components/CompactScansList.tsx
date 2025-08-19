"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Repeat, CheckCircle, Clock, XCircle, Zap, RotateCcw, Calendar, Play } from "lucide-react";
import { useLiveScanData } from "../logic/useScanOperations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";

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

// Component for individual scan item with real average calculation
function ScanListItem({ scan, projectId }: { scan: CompactScansListProps['scans'][0], projectId: Id<"projects"> }) {
  const user = useCurrentConvexUser();
  const { keywordResults } = useLiveScanData(scan._id, user?._id as Id<"users">);
  
  // Calculate real average ranking from scan data
  const realAverage = React.useMemo(() => {
    if (!keywordResults || keywordResults.length === 0) return null;
    
    const validAverages = keywordResults
      .map(result => result.averageRank)
      .filter((avg): avg is number => avg !== null && !isNaN(avg) && isFinite(avg));
    
    return validAverages.length > 0 
      ? validAverages.reduce((sum, avg) => sum + avg, 0) / validAverages.length
      : null;
  }, [keywordResults]);

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      completed: { label: "Completed", className: "bg-green-500/10 text-green-600 border-green-500/20", icon: <CheckCircle className="h-3 w-3" /> },
      running: { label: "Running", className: "bg-blue-500/10 text-blue-600 border-blue-500/20", icon: <Clock className="h-3 w-3 animate-pulse" /> },
      failed: { label: "Failed", className: "bg-red-500/10 text-red-600 border-red-500/20", icon: <XCircle className="h-3 w-3" /> },
      scheduled: { label: "Scheduled", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: <Calendar className="h-3 w-3" /> },
      pending: { label: "Pending", className: "bg-gray-500/10 text-gray-600 border-gray-500/20", icon: <Clock className="h-3 w-3" /> },
      paused: { label: "Paused", className: "bg-orange-500/10 text-orange-600 border-orange-500/20", icon: <Clock className="h-3 w-3" /> }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <Badge variant="outline" className={`text-xs flex items-center gap-1 ${config.className}`}>
        {config.icon}
        {config.label}
      </Badge>
    );
  };

  const getTypeBadge = (type: string, recurringInterval?: string) => {
    if (type === "recurring") {
      return (
        <Badge variant="outline" className="bg-muted/20 text-foreground border-border text-xs flex items-center gap-1">
          <Repeat className="h-3 w-3" />
          {recurringInterval ? `${recurringInterval.charAt(0).toUpperCase()}${recurringInterval.slice(1)}` : 'Recurring'}
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline" className="bg-muted/20 text-foreground border-border text-xs flex items-center gap-1">
          <Play className="h-3 w-3" />
          One-time
        </Badge>
      );
    }
  };

  const formatScanDescription = (scan: any) => {
    const { type, status, keywords, recurringInterval } = scan;
    
    const keywordCount = keywords?.length || 0;
    const typeText = type === "recurring" ? `Recurring ${recurringInterval}` : "One-time";
    const statusText = status === "completed" ? "completed" : 
                     status === "running" ? "in progress" :
                     status === "failed" ? "failed" :
                     status === "scheduled" ? "scheduled" :
                     status === "pending" ? "pending" :
                     status === "paused" ? "paused" : status;
    
    return `${typeText} scan ${statusText} • ${keywordCount} keywords`;
  };

  const formatTimeAgo = (scan: any) => {
    const { status, nextRunAt, lastRunCompletedAt } = scan;
    
    if (status === "scheduled" && nextRunAt) {
      const nextRun = new Date(nextRunAt);
      const now = new Date();
      const diffHours = Math.round((nextRun.getTime() - now.getTime()) / (1000 * 60 * 60));
      
      if (diffHours < 24) {
        return `Next run in ${diffHours} hours`;
      } else {
        const diffDays = Math.round(diffHours / 24);
        return `Next run in ${diffDays} days`;
      }
    }
    
    if (status === "running") {
      return "Currently running";
    }
    
    const scanTime = lastRunCompletedAt || scan.createdAt;
    const diffMs = Date.now() - scanTime;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) return "Just completed";
    if (diffHours < 24) return `Completed ${diffHours} hours ago`;
    if (diffDays < 7) return `Completed ${diffDays} days ago`;
    return `Completed ${new Date(scanTime).toLocaleDateString()}`;
  };

  return (
    <div 
      className="p-3 rounded-lg bg-muted/20 hover:bg-gradient-to-br hover:from-muted/30 hover:to-muted/50 border border-border/30 hover:border-border/60 transition-all duration-200 cursor-pointer group hover:shadow-sm"
      onClick={() => window.location.href = `/dashboard/projects/${projectId}/scans/${scan._id}`}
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
          
          {/* Real Average Ranking Display */}
          <div className="text-right ml-4">
            {(() => {
              // Show real average ranking for completed scans with results
              if (scan.status === "completed" && realAverage !== null) {
                return (
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Avg Rank</p>
                    <p className="text-lg font-semibold text-foreground">#{Math.round(realAverage)}</p>
                  </div>
                );
              } else if (scan.status === "running") {
                return (
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Processing</p>
                    <p className="text-sm text-muted-foreground">—</p>
                  </div>
                );
              } else if (scan.status === "failed") {
                return (
                  <div className="text-right">
                    <p className="text-xs text-red-600">Failed</p>
                    <p className="text-sm text-muted-foreground">—</p>
                  </div>
                );
              } else if (scan.status === "scheduled") {
                return (
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Pending</p>
                    <p className="text-sm text-muted-foreground">—</p>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          {getStatusBadge(scan.status)}
          {getTypeBadge(scan.type, scan.recurringInterval)}
          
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
              onClick={(e) => {
                e.stopPropagation();
                // Add retry logic here
              }}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CompactScansList({ scans, projectId }: CompactScansListProps) {
  
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      completed: { label: "Completed", className: "bg-green-500/10 text-green-600 border-green-500/20", icon: <CheckCircle className="h-3 w-3" /> },
      running: { label: "Running", className: "bg-blue-500/10 text-blue-600 border-blue-500/20", icon: <Clock className="h-3 w-3 animate-pulse" /> },
      failed: { label: "Failed", className: "bg-red-500/10 text-red-600 border-red-500/20", icon: <XCircle className="h-3 w-3" /> },
      scheduled: { label: "Scheduled", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: <Calendar className="h-3 w-3" /> },
      pending: { label: "Pending", className: "bg-gray-500/10 text-gray-600 border-gray-500/20", icon: <Clock className="h-3 w-3" /> },
      paused: { label: "Paused", className: "bg-orange-500/10 text-orange-600 border-orange-500/20", icon: <Clock className="h-3 w-3" /> }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <Badge variant="outline" className={`text-xs flex items-center gap-1 ${config.className}`}>
        {config.icon}
        {config.label}
      </Badge>
    );
  };

  const getTypeBadge = (type: string, recurringInterval?: string) => {
    if (type === "recurring") {
      return (
        <Badge variant="outline" className="bg-muted/20 text-foreground border-border text-xs flex items-center gap-1">
          <Repeat className="h-3 w-3" />
          {recurringInterval ? `${recurringInterval.charAt(0).toUpperCase()}${recurringInterval.slice(1)}` : 'Recurring'}
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline" className="bg-muted/20 text-foreground border-border text-xs flex items-center gap-1">
          <Play className="h-3 w-3" />
          One-time
        </Badge>
      );
    }
  };

  // Sort scans: running first, then scheduled, then completed, then failed
  const sortedScans = [...scans].sort((a, b) => {
    const statusOrder = { running: 0, scheduled: 1, completed: 2, failed: 3, pending: 4, paused: 5 };
    const aOrder = statusOrder[a.status as keyof typeof statusOrder] ?? 6;
    const bOrder = statusOrder[b.status as keyof typeof statusOrder] ?? 6;
    
    if (aOrder !== bOrder) return aOrder - bOrder;
    
    // Within same status, sort by most recent
    return (b.lastRunCompletedAt || b.createdAt) - (a.lastRunCompletedAt || a.createdAt);
  });

  // Get upcoming recurring scan runs (next 7 days)
  const upcomingRuns = scans
    .filter(scan => scan.type === "recurring" && scan.nextRunAt)
    .filter(scan => {
      const nextRun = new Date(scan.nextRunAt!);
      const now = new Date();
      const diffDays = (nextRun.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays > 0 && diffDays <= 7; // Next 7 days
    })
    .sort((a, b) => a.nextRunAt! - b.nextRunAt!);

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
              {upcomingRuns.slice(0, 3).map((scan) => {
                const nextRun = new Date(scan.nextRunAt!);
                const now = new Date();
                const diffHours = Math.round((nextRun.getTime() - now.getTime()) / (1000 * 60 * 60));
                const diffDays = Math.round(diffHours / 24);
                
                const timeText = diffHours < 24 ? `Starting in ${diffHours} hours` : `Starting in ${diffDays} days`;
                const keywordCount = scan.keywords?.length || 0;
                
                return (
                  <div 
                    key={`upcoming-${scan._id}`}
                    className="p-3 rounded-lg bg-muted/30 hover:bg-gradient-to-br hover:from-muted/40 hover:to-muted/60 border border-border/50 hover:border-border transition-all duration-200 cursor-pointer hover:shadow-sm"
                    onClick={() => window.location.href = `/dashboard/projects/${projectId}/scans/${scan._id}`}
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
                        
                        {/* Upcoming Scan Status */}
                        <div className="text-right ml-4">
                          <p className="text-xs text-muted-foreground">Next Run</p>
                          <p className="text-sm text-muted-foreground">Scheduled</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 flex-wrap">
                        {getStatusBadge("scheduled")}
                        {getTypeBadge(scan.type, scan.recurringInterval)}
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
              })}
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
                <ScanListItem key={scan._id} scan={scan} projectId={projectId} />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}