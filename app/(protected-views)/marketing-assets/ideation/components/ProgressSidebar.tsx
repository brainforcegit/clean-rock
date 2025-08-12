"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { 
  Clock, 
  Loader2, 
  CheckCircle, 
  XCircle, 
  Sparkles,
  History,
  ArrowRight,
  FileText
} from "lucide-react";
import { Doc } from "@/convex/_generated/dataModel";

// Type for job with source data (from getJobsByOwner)
type JobWithSource = Doc<"jobs"> & {
  source: Doc<"sources"> | null;
};
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ProgressSidebarProps {
  className?: string;
}

export function ProgressSidebar({ className }: ProgressSidebarProps) {
  const { user } = useAuth();
  const router = useRouter();
  
  // Get all user jobs
  const allJobs = useQuery(
    api.jobs.getJobsByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  // Filter jobs by status
  const activeJobs = allJobs?.filter((job: JobWithSource) => 
    job.status === "queued" || job.status === "processing"
  ) || [];
  
  const recentJobs = allJobs?.filter((job: JobWithSource) => 
    job.status === "done" || job.status === "failed"
  ).slice(0, 5) || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "queued":
        return <Clock className="h-4 w-4 text-blue-500" />;
      case "processing":
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case "done":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "queued":
        return <Badge variant="outline" className="text-blue-700 border-blue-300">Queued</Badge>;
      case "processing":
        return <Badge variant="outline" className="text-blue-700 border-blue-300">Processing</Badge>;
      case "done":
        return <Badge variant="outline" className="text-green-700 border-green-300">Done</Badge>;
      case "failed":
        return <Badge variant="outline" className="text-red-700 border-red-300">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (!user) return null;

  return (
    <div className={cn("w-80 border-l bg-background", className)}>
      <div className="p-4 h-full flex flex-col">
        {/* Active Generations */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-blue-500" />
            <h3 className="text-sm font-semibold">Active Generations</h3>
            {activeJobs.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {activeJobs.length}
              </Badge>
            )}
          </div>
          
          {activeJobs.length === 0 ? (
            <Card className="p-4">
              <p className="text-sm text-muted-foreground text-center">
                No active generations
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              {activeJobs.map((job: JobWithSource) => (
                <Card key={job._id} className="p-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(job.status)}
                      <span className="text-sm font-medium">
                        {job.status === "queued" ? "Queued" : "Generating..."}
                      </span>
                    </div>
                    {getStatusBadge(job.status)}
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {job.source?.metadata?.title || "Untitled Content"}
                    </p>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{job.formats.length} format{job.formats.length > 1 ? 's' : ''}</span>
                      <span>•</span>
                      <span>{formatTimeAgo(job._creationTime)}</span>
                    </div>
                    
                    {job.status === "queued" && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Waiting to process...
                      </div>
                    )}
                    
                    {job.status === "processing" && (
                      <div className="mt-2">
                        <div className="w-full bg-gray-200 rounded-full h-1">
                          <div className="bg-blue-500 h-1 rounded-full animate-pulse" style={{ width: "60%" }}></div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Generating content...
                        </p>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent History */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-gray-500" />
              <h3 className="text-sm font-semibold">Recent</h3>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => router.push("/marketing-assets/history")}
            >
              <span className="text-xs">View All</span>
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
          
          <ScrollArea className="h-[400px]">
            {recentJobs.length === 0 ? (
              <Card className="p-4">
                <p className="text-sm text-muted-foreground text-center">
                  No recent generations
                </p>
              </Card>
            ) : (
              <div className="space-y-2">
                {recentJobs.map((job: JobWithSource) => (
                  <Card 
                    key={job._id} 
                    className="p-3 hover:bg-accent cursor-pointer transition-colors"
                    onClick={() => router.push(`/marketing-assets/edit/${job._id}`)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(job.status)}
                        <span className="text-sm font-medium line-clamp-1">
                          {job.source?.metadata?.title || "Untitled"}
                        </span>
                      </div>
                      {getStatusBadge(job.status)}
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-1">
                        {job.formats.slice(0, 2).map((format) => (
                          <Badge key={format} variant="secondary" className="text-xs">
                            {format.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                          </Badge>
                        ))}
                        {job.formats.length > 2 && (
                          <Badge variant="secondary" className="text-xs">
                            +{job.formats.length - 2} more
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatTimeAgo(job._creationTime)}</span>
                        {job.status === "done" && (
                          <>
                            <span>•</span>
                            <span>Complete</span>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Quick Tips */}
        <div className="mt-6 pt-4 border-t">
          <h4 className="text-sm font-medium mb-2">Quick Tips</h4>
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>• Generations process every 2 minutes</p>
            <p>• Click recent items to view results</p>
            <p>• Failed jobs can be retried</p>
          </div>
        </div>
      </div>
    </div>
  );
}