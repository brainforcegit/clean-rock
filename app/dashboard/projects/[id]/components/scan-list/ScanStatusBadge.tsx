"use client";

import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, XCircle, Calendar } from "lucide-react";

interface ScanStatusBadgeProps {
  status: "completed" | "running" | "failed" | "scheduled" | "paused" | "pending";
}

export function ScanStatusBadge({ status }: ScanStatusBadgeProps) {
  const statusConfig = {
    completed: { 
      label: "Completed", 
      className: "status-completed", 
      icon: <CheckCircle className="h-3 w-3" /> 
    },
    running: { 
      label: "Running", 
      className: "status-running", 
      icon: <Clock className="h-3 w-3 animate-pulse" /> 
    },
    failed: { 
      label: "Failed", 
      className: "status-failed", 
      icon: <XCircle className="h-3 w-3" /> 
    },
    scheduled: { 
      label: "Scheduled", 
      className: "status-scheduled", 
      icon: <Calendar className="h-3 w-3" /> 
    },
    pending: { 
      label: "Pending", 
      className: "status-pending", 
      icon: <Clock className="h-3 w-3" /> 
    },
    paused: { 
      label: "Paused", 
      className: "status-paused", 
      icon: <Clock className="h-3 w-3" /> 
    }
  };

  const config = statusConfig[status] || statusConfig.pending;
  
  return (
    <Badge variant="outline" className={`text-xs flex items-center gap-1 ${config.className}`}>
      {config.icon}
      {config.label}
    </Badge>
  );
}
