"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pause, RotateCcw, Clock, CheckCircle, XCircle, Repeat, PlayCircle, Zap } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import { useLiveScanData, useScanOperations } from "../logic/useScanOperations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";
import { toast } from "sonner";

interface ScanCardProps {
  scan: {
    id?: string;
    _id?: Id<"projectScans">;
    type: "recurring" | "one-time";
    status: "completed" | "running" | "failed" | "scheduled" | "paused" | "pending";
    keywordsScanned?: number;
    keywords?: string[];
    startedAt?: string;
    createdAt?: number;
    completedAt?: string;
    avgRanking?: number;
    duration?: string;
    progress?: number;
    recurringInterval?: "daily" | "weekly" | "monthly";
    nextRunAt?: number;
    lastRunCompletedAt?: number;
    testMode?: boolean;
    topKeywords?: Array<{
      keyword: string;
      chatgpt: number;
      perplexity: number;
      claude: number;
      gemini: number;
    }>;
  };
  projectId: string | Id<"projects">;
  onAction?: (action: 'pause' | 'retry', scanId: string) => void;
}

const ScanCard = React.memo(function ScanCard({ scan, projectId, onAction }: ScanCardProps) {
  const { openDrawer } = useKeywordDrawerStore();
  const user = useCurrentConvexUser();
  const { triggerExistingScan, pauseScan } = useScanOperations();
  
  // Get real-time scan data if this is a Convex scan
  const scanId = scan._id as Id<"projectScans">;
  const { 
    latestRun, 
    totalKeywords,
    completedKeywords,
    keywordResults 
  } = useLiveScanData(scanId, user?._id as Id<"users">);
  
  // Calculate average from already available keywordResults (no extra query needed!)
  const scanRunAverage = React.useMemo(() => {
    if (!keywordResults || keywordResults.length === 0) return null;
    
    // Use the pre-calculated averageRank from each keyword result
    const validAverages = keywordResults
      .map(result => result.averageRank)
      .filter((avg): avg is number => avg !== null && !isNaN(avg) && isFinite(avg));
    
    const finalAverage = validAverages.length > 0 
      ? validAverages.reduce((sum, avg) => sum + avg, 0) / validAverages.length
      : null;
    
    return finalAverage;
  }, [keywordResults]);

  // Memoize display values to prevent unnecessary re-renders
  const displayValues = React.useMemo(() => ({
    progress: latestRun?.progress ?? scan.progress ?? 0,
    status: latestRun?.status ?? scan.status,
    keywordsCount: totalKeywords || scan.keywords?.length || scan.keywordsScanned || 0,
    avgRanking: scanRunAverage, // Use calculated average from existing data
  }), [latestRun?.progress, latestRun?.status, scan.progress, scan.status, scan.keywords?.length, scan.keywordsScanned, totalKeywords, scanRunAverage]);
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "running": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "scheduled": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "pending": return "bg-gray-500/10 text-gray-600 border-gray-500/20";
      case "paused": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle className="h-3 w-3" />;
      case "running": return <Clock className="h-3 w-3 animate-pulse" />;
      case "failed": return <XCircle className="h-3 w-3" />;
      case "scheduled": return <Clock className="h-3 w-3" />;
      case "pending": return <Clock className="h-3 w-3" />;
      default: return null;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "recurring": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "one-time": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "recurring": return <Repeat className="h-3 w-3" />;
      case "one-time": return <PlayCircle className="h-3 w-3" />;
      default: return null;
    }
  };

  const handleActionClick = async (action: 'pause' | 'retry', e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!scanId || !user?._id) return;
    
    try {
      let result;
      
      if (action === 'retry') {
        result = await triggerExistingScan(scanId);
      } else if (action === 'pause') {
        result = await pauseScan(scanId);
      }
      
      if (result?.success) {
        toast.success(result.message || "Action completed successfully");
      } else {
        toast.error(result?.error || "Failed to perform action");
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    }
    
    // Fallback to passed onAction if available
    onAction?.(action, scan.id || scanId);
  };

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow duration-200 relative overflow-hidden border-[1px] border-accent/40 hover:border-accent/90 border-dashed bg-gradient-to-t from-accent/0 to-accent/5"
      onClick={() => window.location.href = `/dashboard/projects/${projectId}/scans/${scan._id || scan.id}`}
    >
      <CardContent className="p-0 relative">
        <div className="p-4">
          <div className="flex items-start justify-between">
            {/* Left section - Main info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Badge
                  variant="outline"
                  className={`text-xs font-light ${getStatusColor(displayValues.status)} flex items-center gap-1`}
                >
                  {getStatusIcon(displayValues.status)}
                  {displayValues.status}
                </Badge>
                <Badge
                  variant="outline"
                  className={`text-xs font-light ${getTypeColor(scan.type)} flex items-center gap-1`}
                >
                  {getTypeIcon(scan.type)}
                  {scan.type}
                  {scan.recurringInterval && ` (${scan.recurringInterval})`}
                </Badge>
                {scan.testMode && (
                  <Badge
                    variant="outline"
                    className="text-xs font-light bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm flex items-center gap-1"
                  >
                    <Zap className="h-3 w-3" />
                    Test Mode
                  </Badge>
                )}
              </div>

              {/* Description */}
              <div className="mb-3">
                <p className="text-sm text-muted-foreground font-light">
                  {displayValues.status === "running" ? "Scan in progress..." : 
                   displayValues.status === "completed" ? "Scan completed" :
                   displayValues.status === "failed" ? "Scan failed" :
                   displayValues.status === "scheduled" ? "Next scan scheduled" :
                   displayValues.status === "pending" ? "Scan pending..." :
                   "Scan executed for project"}
                </p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                  <span>{displayValues.keywordsCount} keywords</span>
                  {displayValues.avgRanking && <span>Avg rank #{Math.round(displayValues.avgRanking)}</span>}
                  {displayValues.status === "running" && completedKeywords > 0 && (
                    <span>{completedKeywords}/{totalKeywords} completed</span>
                  )}
                  {scan.nextRunAt && displayValues.status === "scheduled" && (
                    <span>Next: {new Date(scan.nextRunAt).toLocaleDateString()}</span>
                  )}
                  {scan.duration && <span>{scan.duration}</span>}
                </div>
              </div>
            </div>

            {/* Right section - Action button */}
            <div className="ml-4">
              {displayValues.status === "running" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={(e) => handleActionClick('pause', e)}
                  title="Pause scan"
                >
                  <Pause className="h-4 w-4" />
                </Button>
              )}
              {(displayValues.status === "completed" || displayValues.status === "failed" || displayValues.status === "scheduled") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={(e) => handleActionClick('retry', e)}
                  title="Run scan again"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Progress bar for running scans */}
          {displayValues.status === "running" && (
            <div className="mb-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>Progress</span>
                <span>{displayValues.progress}%</span>
              </div>
              <Progress value={displayValues.progress} className="h-1" />
            </div>
          )}
        </div>

        {/* Table preview */}
        {((scan.topKeywords && scan.topKeywords.length > 0) || (keywordResults && keywordResults.length > 0)) && (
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
                {(() => {
                  // Use real keyword results if available, otherwise fall back to mock data
                  const displayKeywords = keywordResults && keywordResults.length > 0
                    ? keywordResults.slice(0, 3).map(kr => ({
                        keyword: kr.keyword,
                        chatgpt: kr.engines?.chatgpt?.projectRank || null,
                        perplexity: kr.engines?.perplexity?.projectRank || null,
                        claude: kr.engines?.claude?.projectRank || null,
                        gemini: kr.engines?.gemini?.projectRank || null,
                      }))
                    : scan.topKeywords?.slice(0, 3) || [];

                  return displayKeywords.map((keyword, index) => (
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
                        {keyword.chatgpt ? (
                          <Badge
                            variant="outline"
                            className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.chatgpt)}`}
                          >
                            {keyword.chatgpt}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2 text-center">
                        {keyword.perplexity ? (
                          <Badge
                            variant="outline"
                            className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.perplexity)}`}
                          >
                            {keyword.perplexity}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2 text-center">
                        {keyword.claude ? (
                          <Badge
                            variant="outline"
                            className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.claude)}`}
                          >
                            {keyword.claude}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2 text-center">
                        {keyword.gemini ? (
                          <Badge
                            variant="outline"
                            className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.gemini)}`}
                          >
                            {keyword.gemini}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ));
                })()}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Gradient blur effect across entire card */}

      </CardContent>
      {((scan.topKeywords && scan.topKeywords.length > 0) || (keywordResults && keywordResults.length > 0)) && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background/95 via-background/60 to-transparent" />
        </div>
      )}
    </Card>
  );
});

export default ScanCard;