"use client";

import { CheckCircle2, XCircle, AlertTriangle, Info, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AuditItemProps {
  status: "complete" | "incomplete" | "missing" | "warning" | "good";
  title: string;
  description: string;
  severity?: "high" | "medium" | "low";
  recommendation?: string;
}

export function AuditItem({ status, title, description, severity, recommendation }: AuditItemProps) {
  // Helper to get icon for audit status
  const getStatusIcon = (status: string) => {
    switch(status) {
      case "complete":
        return <CheckCircle2 className="h-5 w-5 text-gray-700" />;
      case "good":
        return <CheckCircle2 className="h-5 w-5 text-gray-700" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-gray-700" />;
      case "incomplete":
        return <AlertTriangle className="h-5 w-5 text-gray-700" />;
      case "missing":
        return <XCircle className="h-5 w-5 text-gray-700" />;
      default:
        return <Info className="h-5 w-5 text-gray-700" />;
    }
  };

  return (
    <div className="p-6 rounded-lg border shadow-sm bg-gray-50">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mt-1">
          {getStatusIcon(status)}
        </div>
        <div className="space-y-4 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-lg text-gray-800">{title}</h3>
              {severity && (
                <Badge className="bg-gray-200 text-gray-800 border-0 text-xs px-2 py-0.5 rounded-md">
                  {severity.toUpperCase()}
                </Badge>
              )}
            </div>
          </div>
          
          {description && <p className="text-gray-600">{description}</p>}
          
          {recommendation && (
            <div className="flex flex-col space-y-3">
              <div className="p-4 bg-white rounded-md border border-gray-200">
                <h4 className="text-sm font-medium text-gray-700 mb-1">Recommendation:</h4>
                <p className="text-sm text-gray-600">{recommendation}</p>
              </div>
              
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" className="text-xs text-gray-700">
                  Fix Issue <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
                <Button variant="outline" size="sm" className="text-xs text-gray-700 border-gray-300">
                  Ignore
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 