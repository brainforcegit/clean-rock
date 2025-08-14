"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Hash, Target, ScanLine, Activity, TrendingUp, TrendingDown } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";

import { Doc } from "../../../../../convex/_generated/dataModel";

interface StatsOverviewProps {
  project: Doc<"projects">;
}

export default function StatsOverview({ project }: StatsOverviewProps) {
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
              <Badge 
                variant="outline" 
                className="text-sm font-light px-2 py-0.5 text-muted-foreground"
              >
                -
              </Badge>
            </div>
          </div>
          <Target className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Last Scan</p>
            <p className="text-sm font-light">No scans yet</p>
          </div>
          <ScanLine className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Created</p>
            <p className="text-sm font-light">{new Date(project.createdAt).toLocaleDateString()}</p>
          </div>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>
    </div>
  );
}