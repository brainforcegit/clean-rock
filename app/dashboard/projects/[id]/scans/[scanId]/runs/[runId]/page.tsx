"use client";

import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Target, Hash, Play, Zap } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import KeywordCompetitorAnalysisDrawer from "../../../../components/KeywordCompetitorAnalysisDrawer";
import KeywordsTable from "../../../../components/KeywordsTable";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../../../../../../convex/_generated/api";
import { Id } from "../../../../../../../../convex/_generated/dataModel";

export default function ScanRunDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const scanId = params.scanId as Id<"projectScans">;
  const runId = params.runId as Id<"projectScanRuns">;
  const { openDrawer } = useKeywordDrawerStore();
  const user = useCurrentConvexUser();

  // Get scan run details
  const scanRun = useQuery(
    api.projectScanRuns.getScanRun,
    user?._id ? { runId, userId: user._id } : "skip"
  );

  // Get parent scan details
  const parentScan = useQuery(
    api.projectScans.getProjectScan,
    user?._id ? { scanId, userId: user._id } : "skip"
  );

  // Get keyword results for this specific run
  const keywordResults = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    user?._id && scanRun ? { 
      scanRunId: runId,
      userId: user._id 
    } : "skip"
  );

  // Loading state
  if (!scanRun || !parentScan || !user) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-muted rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  // Calculate duration
  const duration = (() => {
    if (!scanRun.startedAt || !scanRun.completedAt) return null;
    const durationMs = scanRun.completedAt - scanRun.startedAt;
    const durationSeconds = Math.round(durationMs / 1000);
    
    if (durationSeconds < 60) {
      return `${durationSeconds} sec`;
    } else {
      const minutes = Math.round(durationSeconds / 60);
      return `${minutes} min`;
    }
  })();

  // Calculate average ranking
  const avgRanking = (() => {
    if (!keywordResults || keywordResults.length === 0) return 0;
    
    const allValidRankings: number[] = [];
    
    keywordResults.forEach(kr => {
      if (kr.engines) {
        const ranks = [
          kr.engines.chatgpt?.projectRank,
          kr.engines.perplexity?.projectRank, 
          kr.engines.claude?.projectRank,
          kr.engines.gemini?.projectRank
        ].filter((rank): rank is number => rank !== undefined && rank > 0);
        
        allValidRankings.push(...ranks);
      }
    });
    
    return allValidRankings.length > 0 
      ? allValidRankings.reduce((sum, rank) => sum + rank, 0) / allValidRankings.length
      : 0;
  })();

  // Convert keyword results to table format
  const tableData = (keywordResults || []).map((result, index) => {
    const currentRankings = {
      chatgpt: result.engines.chatgpt?.projectRank || null,
      perplexity: result.engines.perplexity?.projectRank || null,
      claude: result.engines.claude?.projectRank || null,
      gemini: result.engines.gemini?.projectRank || null,
    };
    
    const validRanks = Object.values(currentRankings).filter(r => r !== null) as number[];
    const currentAverage = validRanks.length > 0 
      ? validRanks.reduce((sum, rank) => sum + rank, 0) / validRanks.length
      : null;

    return {
      id: `run-${index}`,
      keyword: result.keyword,
      currentRanking: currentAverage,
      averageRanking: currentAverage,
      previousRanking: null,
      positionChange: undefined,
      rankings: currentRankings,
      searchEngines: currentRankings,
      lastUpdated: result.lastScanned ? new Date(result.lastScanned).toLocaleDateString() : "No data",
      hasRankingData: currentAverage !== null
    };
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "running": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "pending": return "bg-gray-500/10 text-gray-600 border-gray-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "recurring": return "🔄";
      case "one-time": return "▶️";
      default: return "";
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back Button */}
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => router.back()}
        className="h-8 w-8 p-0"
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>

      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-light">
                Run #{scanRun.runNumber} Details
              </h1>
              <Badge 
                variant="outline" 
                className={`text-xs font-light ${getStatusColor(scanRun.status)}`}
              >
                {scanRun.status}
              </Badge>
              <Badge variant="outline" className="text-xs font-light flex items-center gap-1">
                {getTypeIcon(parentScan.type)}
                {parentScan.type}
                {parentScan.recurringInterval && ` (${parentScan.recurringInterval})`}
              </Badge>
              {parentScan.testMode && (
                <Badge variant="outline" className="text-xs font-light bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground font-light">
              Started {formatDate(new Date(scanRun.startedAt).toISOString())}
              {scanRun.completedAt && ` • Completed ${formatDate(new Date(scanRun.completedAt).toISOString())}`}
            </p>
          </div>
        </div>
      </div>

      {/* Error Message Display for Failed Runs */}
      {scanRun.status === "failed" && scanRun.errorMessage && (
        <Card className="border-red-500/20 bg-red-500/5">
          <CardContent className="p-4">
            <div className="text-sm text-red-700 dark:text-red-400">
              <strong>Run Failed:</strong> {scanRun.errorMessage}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
              <p className="text-lg font-light mt-1">{parentScan.keywords.length}</p>
            </div>
            <Hash className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Run Number</p>
              <p className="text-lg font-light mt-1">#{scanRun.runNumber}</p>
            </div>
            <Play className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Duration</p>
              <p className="text-lg font-light mt-1">
                {duration || (scanRun.status === "running" ? "Running..." : "--")}
              </p>
            </div>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
              {avgRanking > 0 ? (
                <Badge 
                  variant="outline" 
                  className={`text-sm font-light mt-1 ${getRankingColor(Math.round(avgRanking))}`}
                >
                  #{Math.round(avgRanking)}
                </Badge>
              ) : (
                <p className="text-lg font-light mt-1 text-muted-foreground">--</p>
              )}
            </div>
            <Target className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>
      </div>

      {/* Detailed Results */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
          <p className="text-sm text-muted-foreground font-light">
            Results for this specific scan run across all AI search engines
          </p>
        </CardHeader>
        <CardContent>
          {tableData.length > 0 ? (
            <KeywordsTable 
              data={tableData}
              showAvgColumn={true}
              showChangeColumn={false}
            />
          ) : scanRun.status === "running" ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Scan run is still in progress...</p>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {scanRun.status === "failed" 
                  ? "This scan run failed and has no results" 
                  : "No keyword results available for this run"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Global Keyword Competitor Analysis Drawer */}
      <KeywordCompetitorAnalysisDrawer />
    </div>
  );
}