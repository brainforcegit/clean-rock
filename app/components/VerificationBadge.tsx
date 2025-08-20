import React from 'react';
import { CheckCircle } from 'lucide-react';

export function VerificationBadge() {
  return (
    <div className="flex items-center justify-center w-full py-3 bg-background border-b border-border sticky top-0 z-50">
      <div className="relative rounded-lg border border-orange-500/80 bg-gradient-to-r from-orange-500/30 via-amber-500/30 to-orange-600/30 backdrop-blur-sm overflow-hidden">
        {/* 3D gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-orange-200/10 via-transparent to-orange-900/10 pointer-events-none"></div>
        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_5s_infinite] bg-gradient-to-tr from-transparent via-accent/30 to-transparent"></div>
        <div className="relative flex items-center gap-2 px-3 py-0">
          <CheckCircle className="h-4 w-4 text-orange-100" strokeWidth={2} />
          <div>
            <span className="text-sm font-semibold text-orange-50">Verified by</span>
            <a href="https://trackings.ai" className="text-sm font-semibold text-orange-100 ml-1">trackings.ai</a>
          </div>
        </div>
      </div>
    </div>
  );
}