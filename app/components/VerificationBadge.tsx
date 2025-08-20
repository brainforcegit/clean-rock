import React from 'react';
import { CheckCircle } from 'lucide-react';

export function VerificationBadge() {
  return (
    <div className="flex items-center justify-center w-full py-4 bg-background border-b border-border sticky top-0 z-50">
      <div className="flex items-center gap-2 px-4 py-1 rounded-lg verification-badge relative overflow-hidden">
        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-background/30 to-transparent"></div>
        <CheckCircle className="h-4 w-4" strokeWidth={2} />
        <div>
          <span className="text-sm font-semibold">Verified by</span>
          <a href="https://trackings.ai" className="text-sm font-semibold ml-1">trackings.ai</a>
        </div>
      </div>
    </div>
  );
}
