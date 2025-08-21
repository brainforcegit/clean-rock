"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play,
  Clock,
  CheckCircle,
  AlertCircle,
  ScanLine,
  Sparkles,
  TrendingUp,
  Hash,
  Calendar
} from "lucide-react";
import Link from "next/link";
import { Id } from "../../../../../convex/_generated/dataModel";

interface ScansPreviewProps {
  projectId: Id<"projects">;
}

const dummyScanRuns = [
  {
    id: "1",
    runNumber: 3,
    status: "completed" as const,
    keywords: 12,
    completedTime: "2 hours ago",
    avgPosition: 5.2,
    improvements: 3,
    type: "Recurring Daily"
  },
  {
    id: "2", 
    runNumber: 2,
    status: "completed" as const,
    keywords: 12,
    completedTime: "1 day ago", 
    avgPosition: 6.1,
    improvements: 1,
    type: "Recurring Daily"
  },
  {
    id: "3",
    runNumber: 1,
    status: "running" as const,
    keywords: 8,
    completedTime: "Running now",
    progress: 75,
    type: "One-time Scan"
  },
];

const upcomingScans = [
  {
    id: "1",
    type: "Recurring Weekly",
    keywords: 15,
    nextRun: "Tomorrow 9:00 AM",
    interval: "Every Monday"
  },
  {
    id: "2", 
    type: "Recurring Daily",
    keywords: 12,
    nextRun: "Today 6:00 PM",
    interval: "Every day"
  }
];

export default function ScansPreview({ projectId }: ScansPreviewProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "running":
        return <Play className="h-4 w-4 text-blue-500 animate-pulse" />;
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "running":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "failed":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      default:
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              Latest scan activity and upcoming scheduled runs
            </p>
          </div>
          <Button asChild size="sm" className="h-8 text-sm font-light">
            <Link href={`/dashboard/projects/${projectId}/scans/new`}>
              <ScanLine className="h-4 w-4 mr-2" />
              Create Scan
            </Link>
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Hero Section */}
        <div className="text-center py-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 rounded-xl blur-2xl" />
            <div className="relative bg-gradient-to-br from-background/50 to-muted/30 border rounded-xl p-6">
              <Sparkles className="h-8 w-8 text-primary mx-auto mb-3" />
              <h3 className="text-lg font-light mb-2">Start Your First Scan</h3>
              <p className="text-sm text-muted-foreground font-light mb-4 max-w-sm mx-auto">
                Create a scan to start tracking your keyword rankings and see data like this
              </p>
            </div>
          </div>
        </div>

        {/* Preview Label */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ScanLine className="h-3 w-3" />
          <span className="font-light">Preview: Sample Scan Results</span>
        </div>

        {/* Upcoming Scans Preview */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Upcoming Scans
          </h4>
          <div className="space-y-2 relative" style={{ opacity: 0.6 }}>
            {upcomingScans.map((scan) => (
              <div key={scan.id} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-light">{scan.type}</span>
                      <Badge variant="outline" className="text-xs">
                        <Hash className="h-3 w-3 mr-1" />
                        {scan.keywords}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{scan.interval}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-light">{scan.nextRun}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity Preview */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Recent Activity
          </h4>
          <div className="space-y-2 relative" style={{ opacity: 0.6 }}>
            {dummyScanRuns.map((run) => (
              <div key={run.id} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  {getStatusIcon(run.status)}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-light">Run #{run.runNumber}</span>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getStatusColor(run.status)}`}
                      >
                        {run.status}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        <Hash className="h-3 w-3 mr-1" />
                        {run.keywords}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{run.type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-light">{run.completedTime}</p>
                  {run.status === "completed" && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Avg: {run.avgPosition}</span>
                      <TrendingUp className="h-3 w-3 text-green-500" />
                      <span className="text-green-600">+{run.improvements}</span>
                    </div>
                  )}
                  {run.status === "running" && (
                    <p className="text-xs text-blue-500">{run.progress}% complete</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center pt-4 border-t">
          <p className="text-sm text-muted-foreground font-light mb-4">
            Ready to start tracking your rankings?
          </p>
          <div className="flex gap-2 justify-center">
            <Button asChild variant="outline" size="sm" className="h-8 text-sm font-light">
              <Link href={`/dashboard/projects/${projectId}/scans/new`}>
                <ScanLine className="h-4 w-4 mr-2" />
                Create Scan
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-8 text-sm font-light">
              <Link href={`/dashboard/projects/${projectId}/scans/new?type=recurring`}>
                <Calendar className="h-4 w-4 mr-2" />
                Schedule Recurring
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}