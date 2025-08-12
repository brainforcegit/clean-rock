import React from 'react';
import { CheckCircle } from 'lucide-react';

export function ShareInfoVerificationBadge() {
  return (
    <div className="flex items-center justify-center w-full py-8 bg-gradient-to-b from-white to-gray-50/50">
      <div className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-white shadow-lg border border-gray-100 relative overflow-hidden transform hover:scale-105 transition-transform duration-300">
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_3s_infinite] bg-gradient-to-r from-transparent via-emerald-50/50 to-transparent"></div>
        <CheckCircle className="h-8 w-8 text-emerald-600" strokeWidth={2.5} />
        <div>
          <span className="text-xl font-bold text-gray-900">Verified by</span>
          <span className="text-xl font-bold text-emerald-600 ml-2">localrank.so</span>
        </div>
      </div>
    </div>
  );
}