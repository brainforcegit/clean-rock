"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Hash, Target, ScanLine, Activity, TrendingUp, TrendingDown } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";

import { ProjectDetails } from "./types";

interface StatsOverviewProps {
  project: ProjectDetails;
}

export default function StatsOverview({ project }: StatsOverviewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
            <p className="text-lg font-light">{project.keywordsCount}</p>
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
                className={`text-sm font-light px-2 py-0.5 ${getRankingColor(project.avgRanking)}`}
              >
                #{project.avgRanking}
              </Badge>
              {project.rankingChange !== 0 && (
                <div className="flex items-center gap-1">
                  {project.rankingChange > 0 ? (
                    <TrendingUp className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-rose-500" />
                  )}
                  <span className={`text-xs font-light ${
                    project.rankingChange > 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}>
                    {project.rankingChange > 0 ? '+' : ''}{project.rankingChange}
                  </span>
                </div>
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
            <p className="text-sm font-light">{formatDate(project.lastScan)}</p>
          </div>
          <ScanLine className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>

      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Status</p>
            <Badge 
              variant="outline" 
              className={`text-xs font-light ${
                project.status === "active" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                project.status === "scanning" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                "bg-amber-500/10 text-amber-400 border-amber-500/20"
              }`}
            >
              {project.status}
            </Badge>
          </div>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </div>
      </Card>
    </div>
  );
}