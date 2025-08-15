"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Hash, Target, ScanLine, Activity, TrendingUp, TrendingDown } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";
import { useProjectStats } from "../logic/useProjectStats";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

import { Doc } from "../../../../../convex/_generated/dataModel";

interface StatsOverviewProps {
  project: Doc<"projects">;
}

export default function StatsOverview({ project }: StatsOverviewProps) {
  const user = useCurrentConvexUser();
  const { averageRanking, lastScanDate, totalScans, isLoading } = useProjectStats(
    project._id,
    user?._id
  );
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
            <p className="text-lg font-light">{project.keywords.length}</p>
          </div>
          <Hash className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
            <div className="flex items-center gap-2">
              {isLoading ? (
                <div className="h-6 w-8 bg-muted rounded animate-pulse"></div>
              ) : averageRanking ? (
                <Badge 
                  variant="outline" 
                  className={`text-sm font-light px-2 py-0.5 ${getRankingColor(averageRanking)}`}
                >
                  #{averageRanking}
                </Badge>
              ) : (
                <Badge 
                  variant="outline" 
                  className="text-sm font-light px-2 py-0.5 text-muted-foreground"
                >
                  -
                </Badge>
              )}
            </div>
          </div>
          <Target className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Last Scan</p>
            {isLoading ? (
              <div className="h-5 w-20 bg-muted rounded animate-pulse"></div>
            ) : (
              <p className="text-sm font-light">
                {lastScanDate || "No scans yet"}
              </p>
            )}
          </div>
          <ScanLine className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Total Scans</p>
            {isLoading ? (
              <div className="h-5 w-8 bg-muted rounded animate-pulse"></div>
            ) : (
              <p className="text-lg font-light">{totalScans}</p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">
              Since {new Date(project.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </p>
          </div>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>
    </div>
  );
}