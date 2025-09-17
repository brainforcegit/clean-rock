"use client";

import { CheckCircle } from "lucide-react";

export function VerifiedPill() {
  return (
    <div className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-md verification-badge relative overflow-hidden text-xs font-medium whitespace-nowrap shrink-0">
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-background/30 to-transparent" />
      <CheckCircle className="h-3.5 w-3.5" strokeWidth={2} />
      <span>Verified by trackings.ai</span>
    </div>
  );
}
