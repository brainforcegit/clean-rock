"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pause, RotateCcw } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";

interface ScanCardProps {
  scan: {
    id: string;
    type: "recurring" | "one-time";
    status: "completed" | "running" | "failed" | "scheduled" | "paused";
    keywordsScanned: number;
    startedAt: string;
    completedAt?: string;
    avgRanking?: number;
    duration: string;
    progress?: number;
    topKeywords?: Array<{
      keyword: string;
      chatgpt: number;
      perplexity: number;
      claude: number;
      gemini: number;
    }>;
  };
  projectId: string;
  onAction?: (action: 'pause' | 'retry', scanId: string) => void;
}

export default function ScanCard({ scan, projectId, onAction }: ScanCardProps) {
  const { openDrawer } = useKeywordDrawerStore();
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "running": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "scheduled": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "paused": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "recurring": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "one-time": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const handleActionClick = (action: 'pause' | 'retry', e: React.MouseEvent) => {
    e.stopPropagation();
    onAction?.(action, scan.id);
  };

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow duration-200 relative overflow-hidden border-[1px] border-accent/40 hover:border-accent/90 border-dashed bg-gradient-to-t from-accent/0 to-accent/5"
      onClick={() => window.location.href = `/dashboard/projects/${projectId}/scans/${scan.id}`}
    >
      <CardContent className="p-0 relative">
        <div className="p-4">
          <div className="flex items-start justify-between">
            {/* Left section - Main info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Badge
                  variant="outline"
                  className={`text-xs font-light ${getStatusColor(scan.status)}`}
                >
                  {scan.status}
                </Badge>
                <Badge
                  variant="outline"
                  className={`text-xs font-light ${getTypeColor(scan.type)}`}
                >
                  {scan.type}
                </Badge>
              </div>

              {/* Description */}
              <div className="mb-3">
                <p className="text-sm text-muted-foreground font-light">
                  Scan executed for project
                </p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                  <span>{scan.keywordsScanned} keywords</span>
                  {scan.avgRanking && <span>Avg rank #{scan.avgRanking}</span>}
                  <span>{scan.duration}</span>
                </div>
              </div>
            </div>

            {/* Right section - Action button */}
            <div className="ml-4">
              {scan.status === "running" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={(e) => handleActionClick('pause', e)}
                >
                  <Pause className="h-4 w-4" />
                </Button>
              )}
              {(scan.status === "completed" || scan.status === "failed") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={(e) => handleActionClick('retry', e)}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Progress bar for running scans */}
          {scan.status === "running" && scan.progress && (
            <div className="mb-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>Progress</span>
                <span>{scan.progress}%</span>
              </div>
              <Progress value={scan.progress} className="h-1" />
            </div>
          )}
        </div>

        {/* Table preview */}
        {scan.topKeywords && scan.topKeywords.length > 0 && (
          <div className="border-t border-border px-2">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="h-8 text-xs font-medium">Keyword</TableHead>
                  <TableHead className="h-8 text-xs font-medium text-center w-20">ChatGPT</TableHead>
                  <TableHead className="h-8 text-xs font-medium text-center w-20">Perplexity</TableHead>
                  <TableHead className="h-8 text-xs font-medium text-center w-20">Claude</TableHead>
                  <TableHead className="h-8 text-xs font-medium text-center w-20">Gemini</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scan.topKeywords.slice(0, 3).map((keyword, index) => (
                  <TableRow key={index} className="border-b border-border/50">
                    <TableCell className="py-2 text-xs font-medium">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrawer(keyword.keyword);
                        }}
                        className="truncate block max-w-[250px] text-left hover:text-primary transition-colors cursor-pointer"
                      >
                        {keyword.keyword}
                      </button>
                    </TableCell>
                    <TableCell className="py-2 text-center">
                      <Badge
                        variant="outline"
                        className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.chatgpt)}`}
                      >
                        {keyword.chatgpt}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2 text-center">
                      <Badge
                        variant="outline"
                        className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.perplexity)}`}
                      >
                        {keyword.perplexity}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2 text-center">
                      <Badge
                        variant="outline"
                        className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.claude)}`}
                      >
                        {keyword.claude}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2 text-center">
                      <Badge
                        variant="outline"
                        className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.gemini)}`}
                      >
                        {keyword.gemini}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Gradient blur effect across entire card */}

      </CardContent>
      {scan.topKeywords && scan.topKeywords.length > 0 && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background/95 via-background/60 to-transparent" />
        </div>
      )}
    </Card>
  );
}