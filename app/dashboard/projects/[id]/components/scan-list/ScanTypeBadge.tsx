"use client";

import { Badge } from "@/components/ui/badge";
import { Repeat, Play } from "lucide-react";

interface ScanTypeBadgeProps {
  type: "recurring" | "one-time";
  recurringInterval?: "daily" | "weekly" | "monthly";
}

export function ScanTypeBadge({ type, recurringInterval }: ScanTypeBadgeProps) {
  if (type === "recurring") {
    return (
      <Badge variant="outline" className="bg-muted/20 text-foreground border-border text-xs flex items-center gap-1">
        <Repeat className="h-3 w-3" />
        {recurringInterval ? `${recurringInterval.charAt(0).toUpperCase()}${recurringInterval.slice(1)}` : 'Recurring'}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="bg-muted/20 text-foreground border-border text-xs flex items-center gap-1">
      <Play className="h-3 w-3" />
      One-time
    </Badge>
  );
}