import React from 'react';

export function Watermark() {
  return (
    <div className="absolute bottom-[20%] right-[20%] z-10 opacity-90 pointer-events-none">
      <span className="text-base font-semibold text-gray-800 bg-white/40 px-3 py-1.5 rounded">localrank.so</span>
    </div>
  );
}
