"use client";

import { Progress } from "@/components/ui/progress";

interface CompletenessScoreProps {
  score: number;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export function CompletenessScore({ 
  score, 
  size = "md", 
  showText = true 
}: CompletenessScoreProps) {
  // Determine size of circle and text
  const getCircleSize = () => {
    switch(size) {
      case "sm": return "w-12 h-12 text-lg";
      case "lg": return "w-24 h-24 text-3xl";
      default: return "w-16 h-16 text-2xl"; // md size
    }
  };
  
  return (
    <div className="flex flex-col items-center">
      {/* Circular score display */}
      <div className={`${getCircleSize()} rounded-full border-4 border-gray-200 bg-gray-50 flex items-center justify-center shadow-sm`}>
        <div className="font-bold text-gray-700">
          {score}%
        </div>
      </div>
      
      {/* Progress bar (optional) */}
      {showText && (
        <div className="mt-3 text-center">
          <p className="text-sm text-gray-600 mb-1.5">Profile Completeness</p>
          <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gray-700 rounded-full"
              style={{ width: `${score}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-1.5">
            {score >= 80 ? "Excellent" : score >= 60 ? "Needs improvement" : "Critical issues"}
          </p>
        </div>
      )}
    </div>
  );
} 