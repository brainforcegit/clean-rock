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
      className: "bg-green-500/10 text-green-600 border-green-500/20", 
      icon: <CheckCircle className="h-3 w-3" /> 
    },
    running: { 
      label: "Running", 
      className: "bg-blue-500/10 text-blue-600 border-blue-500/20", 
      icon: <Clock className="h-3 w-3 animate-pulse" /> 
    },
    failed: { 
      label: "Failed", 
      className: "bg-red-500/10 text-red-600 border-red-500/20", 
      icon: <XCircle className="h-3 w-3" /> 
    },
    scheduled: { 
      label: "Scheduled", 
      className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", 
      icon: <Calendar className="h-3 w-3" /> 
    },
    pending: { 
      label: "Pending", 
      className: "bg-gray-500/10 text-gray-600 border-gray-500/20", 
      icon: <Clock className="h-3 w-3" /> 
    },
    paused: { 
      label: "Paused", 
      className: "bg-orange-500/10 text-orange-600 border-orange-500/20", 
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