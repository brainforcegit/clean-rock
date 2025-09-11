"use client";

import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Target, Hash, Play, Zap, Download, CheckCircle } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import KeywordCompetitorAnalysisDrawer from "../../../../components/KeywordCompetitorAnalysisDrawer";
import KeywordsTable from "../../../../components/KeywordsTable";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../../../../../../convex/_generated/api";
import { Id } from "../../../../../../../../convex/_generated/dataModel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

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

  // Get project details to get the project name
  const project = useQuery(
    api.projects.getProject,
    user?._id ? { projectId, userId: user._id } : "skip"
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
  if (!scanRun || !parentScan || !project || !user) {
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
          kr.engines.gemini?.projectRank,
          kr.engines.google_ai_overview?.projectRank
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
      google_ai_overview: result.engines.google_ai_overview?.projectRank || null,
      google_organic: result.engines.google_organic?.projectRank || null,
    };
    // Determine per-keyword engine failures
    const errorEngines: string[] = [];
    const check = (e: any) => {
      if (!e) return false;
      const rankingsEmpty = !e.rankings || e.rankings.length === 0;
      const sourcesEmpty = !e.sources || e.sources.length === 0;
      return e.status === 'failed' || (rankingsEmpty && sourcesEmpty && !!e.error);
    };
    if (check(result.engines.chatgpt)) errorEngines.push('chatgpt');
    if (check(result.engines.perplexity)) errorEngines.push('perplexity');
    if (check(result.engines.claude)) errorEngines.push('claude');
    if (check(result.engines.gemini)) errorEngines.push('gemini');
    if (check(result.engines.google_ai_overview)) errorEngines.push('google_ai_overview');
    if (check(result.engines.google_organic)) errorEngines.push('google_organic');
    
    const validRanks = Object.values(currentRankings).filter(r => r !== null) as number[];
    const currentAverage = validRanks.length > 0 
      ? validRanks.reduce((sum, rank) => sum + rank, 0) / validRanks.length
      : null;

    // Extract raw rankings data for tooltips
    const rawRankings = {
      chatgpt: result.engines.chatgpt?.rankings || [],
      perplexity: result.engines.perplexity?.rankings || [],
      claude: result.engines.claude?.rankings || [],
      gemini: result.engines.gemini?.rankings || [],
      google_ai_overview: result.engines.google_ai_overview?.rankings || [],
      google_organic: result.engines.google_organic?.rankings || [],
    };

    return {
      id: `run-${index}`,
      keyword: result.keyword,
      currentRanking: currentAverage,
      averageRanking: currentAverage,
      previousRanking: null,
      positionChange: undefined,
      rankings: currentRankings,
      searchEngines: currentRankings,
      rawRankings, // Add raw rankings for tooltips
      lastUpdated: result.lastScanned ? new Date(result.lastScanned).toLocaleDateString() : "No data",
      hasRankingData: currentAverage !== null,
      hasError: errorEngines.length > 0,
      errorEngines,
    };
  });

  const hasAnyEngineErrors = tableData.some(row => row.hasError);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "status-completed";
      case "running": return "status-running";
      case "failed": return "status-failed";
      case "pending": return "status-pending";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "recurring": return "";
      case "one-time": return "";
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
              <h1 className="text-2xl font-normal">
                Run #{scanRun.runNumber} Details
              </h1>
              <Badge 
                variant="outline" 
                className={`text-xs font-normal ${getStatusColor(scanRun.status)}`}
              >
                {scanRun.status}
              </Badge>
              <Badge variant="outline" className="text-xs font-normal flex items-center gap-1">
                {getTypeIcon(parentScan.type)}
                {parentScan.type}
                {parentScan.recurringInterval && ` (${parentScan.recurringInterval})`}
              </Badge>
              {parentScan.testMode && (
                <Badge variant="outline" className="text-xs font-normal test-mode flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground font-normal">
              Started {formatDate(new Date(scanRun.startedAt).toISOString())}
              {scanRun.completedAt && ` • Completed ${formatDate(new Date(scanRun.completedAt).toISOString())}`}
            </p>
          </div>
        </div>
      </div>

      {/* Error Message Display for Failed Runs */}
      {scanRun.status === "failed" && scanRun.errorMessage && (
        <Card className="status-failed">
          <CardContent className="p-4">
            <div className="text-sm">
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
              <p className="text-xs text-muted-foreground font-normal uppercase tracking-normal">Keywords</p>
              <p className="text-lg font-normal mt-1">{parentScan.keywords.length}</p>
            </div>
            <Hash className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-normal uppercase tracking-normal">Run Number</p>
              <p className="text-lg font-normal mt-1">#{scanRun.runNumber}</p>
            </div>
            <Play className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-normal uppercase tracking-normal">Duration</p>
              <p className="text-lg font-normal mt-1">
                {duration || (scanRun.status === "running" ? "Running..." : "--")}
              </p>
            </div>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-normal uppercase tracking-normal">Avg Ranking</p>
              {avgRanking > 0 ? (
                <Badge 
                  variant="outline" 
                  className={`text-sm font-normal mt-1 ${getRankingColor(Math.round(avgRanking))}`}
                >
                  #{Math.round(avgRanking)}
                </Badge>
              ) : (
                <p className="text-lg font-normal mt-1 text-muted-foreground">--</p>
              )}
            </div>
            <Target className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>
      </div>

      {/* Detailed Results */}
      <Card>
        {/* Verification Badge */}
        <div className="flex items-center justify-center w-full">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md verification-badge relative overflow-hidden">
            {/* Shimmer effect */}
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-background/30 to-transparent"></div>
            <CheckCircle className="h-3.5 w-3.5" strokeWidth={2} />
            <div>
              <span className="text-xs font-semibold">Verified by</span>
              <a href="https://trackings.ai" className="text-xs font-semibold ml-1">trackings.ai</a>
            </div>
          </div>
        </div>
        <CardHeader className="-mt-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-normal">Keyword Rankings</CardTitle>
              <p className="text-sm text-muted-foreground font-normal">
                Results for this specific scan run across all AI search engines
              </p>
            </div>
            {tableData.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  // CSV export functionality
                  const csvData = [];
                  csvData.push(['Keyword', 'Average Rank', 'ChatGPT Rank', 'Perplexity Rank', 'Claude Rank', 'Gemini Rank', 'Google AI Overview Rank', 'Google Organic Rank', 'Scan Date']);
                  
                  tableData.forEach((keyword) => {
                    csvData.push([
                      `"${keyword.keyword.replace(/"/g, '""')}"`,
                      keyword.averageRanking ? keyword.averageRanking.toFixed(1) : '--',
                      keyword.rankings.chatgpt?.toString() || '--',
                      keyword.rankings.perplexity?.toString() || '--',
                      keyword.rankings.claude?.toString() || '--',
                      keyword.rankings.gemini?.toString() || '--',
                      keyword.rankings.google_ai_overview?.toString() || '--',
                      keyword.rankings.google_organic?.toString() || '--',
                      keyword.lastUpdated
                    ]);
                  });

                  const csvContent = csvData.map(row => row.join(',')).join('\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                  const link = document.createElement('a');
                  const url = URL.createObjectURL(blob);
                  link.setAttribute('href', url);
                  link.setAttribute('download', `scan-run-${scanRun.runNumber}-keywords-${new Date().toISOString().split('T')[0]}.csv`);
                  link.style.visibility = 'hidden';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                title={`Export ${tableData.length} keywords`}
              >
                <Download className="h-3 w-3 mr-1" />
                Export CSV
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {scanRun.status === 'completed' && hasAnyEngineErrors && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Some engine requests failed for this run. Affected keywords are marked with an icon. Results and averages exclude failed engines.
              </AlertDescription>
            </Alert>
          )}
          {tableData.length > 0 ? (
            <KeywordsTable 
              data={tableData}
              showAvgColumn={true}
              showChangeColumn={false}
              showExportButton={false}
              exportFileName={`scan-run-${scanRun.runNumber}-keywords`}
              projectName={project.name}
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
