import React from 'react';
import { CheckCircle } from 'lucide-react';

export function VerificationBadge() {
  return (
    <div className="flex items-center justify-center w-full py-4 bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="flex items-center gap-2 px-4 py-0 rounded-lg bg-gray-50 border border-gray-200 relative overflow-hidden">
        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
        <CheckCircle className="h-4 w-4 text-emerald-600" strokeWidth={2} />
        <div>
          <span className="text-sm font-semibold text-gray-900">Verified by</span>
          <span className="text-sm font-semibold text-emerald-600 ml-1">localrank.so</span>
        </div>
      </div>
    </div>
  );
}      