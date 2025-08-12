"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Loader2, 
  CheckCircle, 
  XCircle, 
  Clock,
  Download,
  Eye,
  Trash2
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

interface Job {
  _id: string;
  status: "queued" | "processing" | "done" | "failed";
  formats: string[];
  createdAt: number;
  updatedAt: number;
  error?: string;
}

interface JobListProps {
  onJobSelect: (jobId: string) => void;
}

export function JobList({ onJobSelect }: JobListProps) {
  const { user } = useAuth();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Use real Convex query
  const jobs = useQuery(api.jobs.getJobsByOwner, 
    user?.email ? { ownerEmail: user.email } : "skip"
  ) || [];

  const getStatusIcon = (status: Job["status"]) => {
    switch (status) {
      case "queued":
        return <Clock className="h-4 w-4" />;
      case "processing":
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case "done":
        return <CheckCircle className="h-4 w-4" />;
      case "failed":
        return <XCircle className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: Job["status"]) => {
    switch (status) {
      case "queued":
        return "secondary";
      case "processing":
        return "default";
      case "done":
        return "outline"; // Changed from "success" to "outline"
      case "failed":
        return "destructive";
    }
  };

  const handleJobClick = (jobId: string) => {
    setSelectedJobId(jobId);
    onJobSelect(jobId);
  };

  if (jobs.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">
          Generate your first marketing assets above
        </p>
      </Card>
    );
  }

  return (
    <ScrollArea className="h-[400px]">
      <div className="space-y-3">
        {jobs.map((job: Doc<"jobs">) => (
          <Card
            key={job._id}
            className={`p-4 cursor-pointer transition-colors hover:bg-accent/50 ${
              selectedJobId === job._id ? "ring-2 ring-primary" : ""
            }`}
            onClick={() => handleJobClick(job._id)}
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant={getStatusColor(job.status)} className="gap-1">
                    {getStatusIcon(job.status)}
                    {job.status}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {formatDistanceToNow(job.createdAt, { addSuffix: true })}
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-1">
                  {job.formats.map((format: string) => (
                    <Badge key={format} variant="outline" className="text-xs">
                      {format.replace("_", " ")}
                    </Badge>
                  ))}
                </div>

                {job.error && (
                  <p className="text-sm text-destructive">{job.error}</p>
                )}
              </div>

              <div className="flex gap-2">
                {job.status === "done" && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        // TODO: Implement download
                      }}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJobClick(job._id);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    // TODO: Implement delete
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </ScrollArea>
  );
}