"use client";

import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Info,
  Camera,
  MessageSquare,
  Star,
  Settings,
  BadgeCheck,
  PieChart
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface SectionItem {
  name: string;
  status: "complete" | "incomplete" | "missing" | "warning" | "good";
  details?: string;
}

interface SectionAnalysisProps {
  sectionKey: string;
  title: string;
  score: number;
  items: SectionItem[];
}

export function SectionAnalysis({ sectionKey, title, score, items }: SectionAnalysisProps) {
  // Helper to get icon for section
  const getSectionIcon = (section: string) => {
    switch(section) {
      case "basicInfo":
        return <Info className="h-5 w-5" />;
      case "categories":
        return <BadgeCheck className="h-5 w-5" />;
      case "media":
        return <Camera className="h-5 w-5" />;
      case "posts":
        return <MessageSquare className="h-5 w-5" />;
      case "reviews":
        return <Star className="h-5 w-5" />;
      case "attributes":
        return <Settings className="h-5 w-5" />;
      case "competitiveAnalysis":
        return <PieChart className="h-5 w-5" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  // Helper to get icon for status
  const getStatusIcon = (status: string) => {
    switch(status) {
      case "complete":
      case "good":
        return <CheckCircle2 className="h-4 w-4 text-gray-700" />;
      case "warning":
      case "incomplete":
        return <AlertTriangle className="h-4 w-4 text-gray-700" />;
      case "missing":
        return <XCircle className="h-4 w-4 text-gray-700" />;
      default:
        return <Info className="h-4 w-4 text-gray-700" />;
    }
  };
  
  // Get indicator className
  const getIndicatorClass = (status: string) => {
    switch(status) {
      case "complete":
      case "good":
        return "bg-gray-700";
      case "warning":
      case "incomplete": 
        return "bg-gray-700";
      case "missing":
        return "bg-gray-700";
      default:
        return "bg-gray-700";
    }
  };

  return (
    <Card className="overflow-hidden border shadow-sm w-full">
      <CardHeader className="p-6 flex flex-row items-center justify-between bg-gray-50 border-b">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
            {getSectionIcon(sectionKey)}
          </div>
          <div>
            <CardTitle className="text-lg font-semibold">{title}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gray-700 rounded-full"
                  style={{ width: `${score}%` }}
                ></div>
              </div>
              <span className="text-sm font-medium text-gray-700">
                {score}%
              </span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-gray-100">
          {items.map((item, index) => (
            <div 
              key={index} 
              className="bg-white p-6 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className={`h-2 w-2 rounded-full ${getIndicatorClass(item.status)}`} />
                <div className="flex gap-2 items-center">
                  {getStatusIcon(item.status)}
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
              </div>
              {item.details && (
                <span className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded">{item.details}</span>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
} 