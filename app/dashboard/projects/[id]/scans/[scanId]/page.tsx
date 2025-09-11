"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ArrowLeft, Clock, Target, Hash, Trash2, Loader2, Play, RotateCcw, Repeat, PlayCircle, Zap, Download, CheckCircle } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import KeywordCompetitorAnalysisDrawer from "../../components/KeywordCompetitorAnalysisDrawer";
import KeywordsTable from "../../components/KeywordsTable";
// Remove complex transformations - using direct Convex data
import { useLiveScanData, useScanOperations } from "../../logic/useScanOperations";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../../../../convex/_generated/api";
import { Id } from "../../../../../../convex/_generated/dataModel";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";


export default function ScanDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const scanId = params.scanId as Id<"projectScans">;
  const { openDrawer } = useKeywordDrawerStore();
  const user = useCurrentConvexUser();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTriggering, setIsTriggering] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  
  const { deleteScan, triggerExistingScan, createAndTriggerScan } = useScanOperations();
  
  // Get live scan data (skip if deleting or deleted)
  const {
    scan,
    scanRuns,
    latestRun,
    keywordResults,
    isLoading,
    isRunning,
    isCompleted,
    progress,
    totalKeywords,
    completedKeywords
  } = useLiveScanData(
    (isDeleting || isDeleted) ? undefined : scanId, 
    user?._id
  );

  // Use simple consolidated keyword results 
  const currentScanResults = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    user?._id && latestRun?._id ? { 
      scanRunId: latestRun._id,
      userId: user._id 
    } : "skip"
  );

  // Get project details to get the project name
  const project = useQuery(
    api.projects.getProject,
    user?._id ? { projectId, userId: user._id } : "skip"
  );
  
  // Handle deletion state (show immediate redirect message)
  if (isDeleted) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="text-center">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-1/3 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Redirecting to scans...</p>
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading || !scan || !user) {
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
  
  const handleDeleteScan = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteScan(user._id, scanId);
      if (result.success) {
        setIsDeleted(true); // Prevent further queries
        toast.success(result.message || "Scan deleted successfully!");
        // Immediate redirect to prevent queries on deleted data
        router.replace(`/dashboard/projects/${projectId}?tab=scans`);
        return; // Exit early to prevent state updates
      } else {
        toast.error(result.error || "Failed to delete scan");
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsDeleting(false);
    }
  };
  
  const handleTriggerScan = async () => {
    setIsTriggering(true);
    try {
      if (scan.type === "one-time") {
        // For one-time scans, delete the old scan and create a new one
        if (!user) {
          toast.error("User not authenticated");
          return;
        }
        
        // First delete the current failed scan
        const deleteResult = await deleteScan(user._id, scanId);
        if (!deleteResult.success) {
          toast.error(deleteResult.error || "Failed to clean up old scan");
          return;
        }
        
        // Then create a new scan with the same configuration
        const result = await createAndTriggerScan(user._id, {
          projectId: projectId,
          keywords: scan.keywords,
          type: "one-time",
          testMode: scan.testMode,
        });
        
        if (result.success) {
          toast.success("New scan created and started successfully!");
          // Navigate to the new scan
          if (result.scanId) {
            router.push(`/dashboard/projects/${projectId}/scans/${result.scanId}`);
          }
        } else {
          toast.error(result.error || "Failed to create new scan");
        }
      } else {
        // For recurring scans, just trigger another run
        const result = await triggerExistingScan(scanId);
        if (result.success) {
          toast.success(result.message || "Scan triggered successfully!");
        } else {
          toast.error(result.error || "Failed to trigger scan");
        }
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsTriggering(false);
    }
  };
  
  // Calculate duration in seconds, then convert to minutes or seconds
  const duration = (() => {
    if (!latestRun?.startedAt || !latestRun?.completedAt) return null;
    const durationMs = latestRun.completedAt - latestRun.startedAt;
    const durationSeconds = Math.round(durationMs / 1000);
    
    if (durationSeconds < 60) {
      return `${durationSeconds} sec`;
    } else {
      const minutes = Math.round(durationSeconds / 60);
      return `${minutes} min`;
    }
  })();
  
  // Calculate average ranking from keyword results (sum of all valid rankings / count of valid rankings)
  const avgRanking = (() => {
    if (keywordResults.length === 0) return 0;
    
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
  
  // Convert keyword results to simple format for KeywordsTable
  const tableData = (currentScanResults || []).map((result, index) => {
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
    
    // Calculate average for this scan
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
      id: `scan-${index}`,
      keyword: result.keyword,
      currentRanking: currentAverage,
      averageRanking: currentAverage,
      previousRanking: null, // No previous data in scan detail view
      positionChange: undefined, // No position change in scan detail view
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
      case "scheduled": return "status-scheduled";
      case "pending": return "status-pending";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "recurring": return "type-recurring";
      case "one-time": return "type-one-time";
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

  const getPositionChange = (current: number, previous?: number) => {
    if (!previous) return 0;
    return previous - current; // Positive means improvement (went up)
  };

  const getPositionChangeColor = (change: number) => {
    if (change > 0) return "status-positive";
    if (change < 0) return "status-negative";
    return "text-muted-foreground";
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back Button - Above content */}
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
        {/* Mobile Layout */}
        <div className="block sm:hidden space-y-4">
          <div>
            <h1 className="text-lg font-normal">Scan Details</h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge 
                variant="outline" 
                className={`text-xs font-normal ${getStatusColor(latestRun?.status || scan.status)}`}
              >
                {latestRun?.status || scan.status}
              </Badge>
              <Badge variant="outline" className={`text-xs font-normal ${getTypeColor(scan.type)} flex items-center gap-1`}>
                {getTypeIcon(scan.type)}
                {scan.type}
                {scan.recurringInterval && ` (${scan.recurringInterval})`}
              </Badge>
              {scan.testMode && (
                <Badge variant="outline" className="text-xs font-normal test-mode flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground font-normal mt-2">
              Created {formatDate(new Date(scan._creationTime).toISOString())}
              {latestRun?.startedAt && (
                <>
                  <br />
                  Last run {formatDate(new Date(latestRun.startedAt).toISOString())}
                </>
              )}
            </p>
          </div>
          
          <div className="flex gap-2">
            {!isRunning && !scan.testMode && (
              <Button
                variant="default"
                size="sm"
                onClick={handleTriggerScan}
                disabled={isTriggering}
                className="h-8 text-xs flex-1"
              >
                {isTriggering ? (
                  <Loader2 className="h-3 w-3 animate-spin mr-1" />
                ) : (
                  <RotateCcw className="h-3 w-3 mr-1" />
                )}
                {isTriggering ? "Starting..." : "Run Again"}
              </Button>
            )}
            
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="h-8 text-xs flex-1">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Scan</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this scan? This action cannot be undone and will remove all scan history and results.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteScan}
                    disabled={isDeleting}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      "Delete Scan"
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="hidden sm:flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-normal">Scan Details</h1>
              <Badge 
                variant="outline" 
                className={`text-xs font-normal ${getStatusColor(latestRun?.status || scan.status)}`}
              >
                {latestRun?.status || scan.status}
              </Badge>
              <Badge variant="outline" className={`text-xs font-normal ${getTypeColor(scan.type)} flex items-center gap-1`}>
                {getTypeIcon(scan.type)}
                {scan.type}
                {scan.recurringInterval && ` (${scan.recurringInterval})`}
              </Badge>
              {scan.testMode && (
                <Badge variant="outline" className="text-xs font-normal test-mode flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground font-normal">
              Created {formatDate(new Date(scan._creationTime).toISOString())}
              {latestRun?.startedAt && ` • Last run ${formatDate(new Date(latestRun.startedAt).toISOString())}`}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {!isRunning && !scan.testMode && (
              <Button
                variant="default"
                size="sm"
                onClick={handleTriggerScan}
                disabled={isTriggering}
                className="h-8"
              >
                {isTriggering ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <RotateCcw className="h-4 w-4 mr-1" />
                )}
                {isTriggering ? "Starting..." : "Run Again"}
              </Button>
            )}
            
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="h-8">
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Scan</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this scan? This action cannot be undone and will remove all scan history and results.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteScan}
                    disabled={isDeleting}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      "Delete Scan"
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      {/* Progress for running scans */}
      {isRunning && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span>Scan Progress</span>
              <span>{progress}% ({completedKeywords}/{totalKeywords} keywords)</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debug info - Always show to diagnose issue */}
      {/* <Card className="border-yellow-500/20 bg-yellow-500/5">
        <CardContent className="p-4">
          <div className="text-sm text-yellow-700 dark:text-yellow-400">
            <strong>DEBUG INFO:</strong>
            <br />Latest run: {latestRun ? "exists" : "null"}
            <br />Latest run status: {latestRun?.status || "none"}
            <br />Latest run ID: {latestRun?._id || "none"}
            <br />Scan status: {scan.status}
            <br />Scan runs length: {scanRuns?.length || 0}
            <br />Has error message: {latestRun?.errorMessage ? "yes" : "no"}
            <br />Error message: {latestRun?.errorMessage || "none"}
          </div>
        </CardContent>
      </Card> */}

      {/* Error Message Display for Failed Scans */}
      {(latestRun?.status === "failed" || scan.status === "failed") && (
        <Card className="status-failed">
          <CardContent className="p-4">
            <div className="text-sm">
              <strong>Scan Failed:</strong> {latestRun?.errorMessage || "No error message available"}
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
              <p className="text-lg font-normal mt-1">{totalKeywords}</p>
            </div>
            <Hash className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-normal uppercase tracking-normal">Scan Runs</p>
              <p className="text-lg font-normal mt-1">{scanRuns.length}</p>
            </div>
            <Play className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-normal uppercase tracking-normal">Duration</p>
              <p className="text-lg font-normal mt-1">
                {duration || (latestRun?.status === "running" ? "Running..." : "--")}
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
                {keywordResults.length > 0 
                  ? `Detailed results for ${keywordResults.length} keywords across all AI search engines`
                  : isRunning 
                    ? "Scan in progress - results will appear as keywords are processed"
                    : "No results available for this scan"
                }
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
                      (keyword as any).rankings.google_organic?.toString() || '--',
                      keyword.lastUpdated
                    ]);
                  });

                  const csvContent = csvData.map(row => row.join(',')).join('\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                  const link = document.createElement('a');
                  const url = URL.createObjectURL(blob);
                  link.setAttribute('href', url);
                  link.setAttribute('download', `scan-${scanId}-keywords-${new Date().toISOString().split('T')[0]}.csv`);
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
          {latestRun?.status === 'completed' && hasAnyEngineErrors && (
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
              exportFileName={`scan-${scanId}-keywords`}
              projectName={project?.name}
            />
          ) : isRunning ? (
            <div className="text-center py-8">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Processing keywords...</p>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                {scan.testMode ? "This is a test mode scan with sample data" : "No keyword results available"}
              </p>
              {!scan.testMode && (
                <Button variant="default" size="sm" onClick={handleTriggerScan} disabled={isTriggering}>
                  {isTriggering ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <Play className="h-4 w-4 mr-1" />
                  )}
                  {isTriggering ? "Starting..." : "Run Scan"}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Global Keyword Competitor Analysis Drawer */}
      <KeywordCompetitorAnalysisDrawer />
    </div>
  );
}
