"use client";

import { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Edit3, Upload, AlertCircle, Clock, Download, CheckCircle, Hash } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import KeywordsTable from "./KeywordsTable";
import { useProjectData } from "../logic/useProjectData";
import { useProjectKeywords } from "../logic/useProjectKeywords";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";

interface KeywordsSectionProps {
  isOverviewMode?: boolean;
  isShareMode?: boolean;
}


export default function KeywordsSection({ isOverviewMode = false, isShareMode = false }: KeywordsSectionProps) {
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const user = useCurrentConvexUser();

  // Get live project data directly for immediate keyword updates
  const project = useQuery(
    api.projects.getProject,
    isShareMode
      ? { projectId, isShareMode: true }
      : user?._id
        ? { projectId, userId: user._id }
        : "skip"
  );

  // Get ranking data from consolidated hook - pass isShareMode to bypass auth in share mode
  const { keywordDataWithRankings, lastScanDate, hasAnyEngineErrors } = useProjectData(projectId, isShareMode);

  // Get latest scan run data to access raw rankings
  const latestScanData = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    isShareMode
      ? { scanRunId: "latest", projectId: projectId, isShareMode: true }
      : user?._id
        ? { scanRunId: "latest", projectId: projectId, userId: user._id }
        : "skip"
  );

  // Still need the mutations from useProjectKeywords
  const {
    removeKeywords,
    updateKeywords,
    parseCSVKeywords,
    downloadDemoCSV
  } = useProjectKeywords(projectId);

  const [editingKeywords, setEditingKeywords] = useState(false);
  const [keywordText, setKeywordText] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Populate textarea with existing keywords when modal opens
  const handleOpenModal = () => {
    const existingKeywords = project?.keywords?.join('\n') || '';
    setKeywordText(existingKeywords);
    setEditingKeywords(true);
    setError(null);
    setCsvFile(null);
  };

  const handleKeywordSave = async () => {
    if (!keywordText.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const textKeywords = keywordText
        .split('\n')
        .map(k => k.trim())
        .filter(k => k.length > 0);

      if (textKeywords.length > 0) {
        await updateKeywords(textKeywords); // Replace all keywords
      }

      setEditingKeywords(false);
      setKeywordText("");
      setCsvFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save keywords");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCsvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setCsvFile(file);

      try {
        const content = await file.text();
        const csvKeywords = parseCSVKeywords(content);

        // Add CSV keywords to existing text (each on new line)
        const existingLines = keywordText.split('\n').filter(line => line.trim());
        const allKeywords = [...existingLines, ...csvKeywords];
        const uniqueKeywords = [...new Set(allKeywords)]; // Remove duplicates

        setKeywordText(uniqueKeywords.join('\n'));

        // Clear the file input
        event.target.value = '';
        setCsvFile(null);
      } catch (err) {
        setError("Failed to process CSV file");
      }
    }
  };

  // CSV export functionality for keywords
  const exportKeywordsToCSV = () => {
    console.log('Export clicked, keywords:', transformedKeywords?.length);
    if (!transformedKeywords || transformedKeywords.length === 0) return;

    const csvData = [];
    csvData.push(['Keyword', 'Average Rank', 'ChatGPT Rank', 'Perplexity Rank', 'Claude Rank', 'Gemini Rank', 'Google AI Overview Rank', 'Position Change', 'Scan Date']);

    transformedKeywords.forEach((keyword) => {
      const change = keyword.positionChange;
      const changeText = change > 0 ? `+${change}` : change < 0 ? `${Math.abs(change)}` : '';

      csvData.push([
        `"${keyword.keyword.replace(/"/g, '""')}"`, // Escape quotes in CSV
        keyword.averageRanking ? keyword.averageRanking.toFixed(1) : '--',
        keyword.rankings.chatgpt || '--',
        keyword.rankings.perplexity || '--',
        keyword.rankings.claude || '--',
        keyword.rankings.gemini || '--',
        keyword.rankings.google_ai_overview || '--',
        changeText,
        keyword.lastUpdated
      ]);
    });

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `project-keywords-${project?.name?.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Transform data by merging live project keywords with ranking data for real-time updates
  const transformedKeywords = useMemo(() => {
    if (!project?.keywords) return [];

    // Use live project keywords as the source of truth for immediate updates
    return project.keywords.map((keyword, index) => {
      // Find matching ranking data for this keyword
      const rankingData = keywordDataWithRankings?.find(data => data.keyword === keyword);

      // Get raw rankings from latest scan data
      const scanData = latestScanData?.find(scan => scan.keyword === keyword);
      const rawRankings = scanData ? {
        chatgpt: scanData.engines.chatgpt?.rankings || [],
        perplexity: scanData.engines.perplexity?.rankings || [],
        claude: scanData.engines.claude?.rankings || [],
        gemini: scanData.engines.gemini?.rankings || [],
        google_ai_overview: scanData.engines.google_ai_overview?.rankings || [],
        google_organic: scanData.engines.google_organic?.rankings || [],
      } : undefined;

      return {
        id: `${projectId}-${index}`,
        keyword: keyword,
        currentRanking: rankingData?.currentScanAverage || null, // Current scan average
        averageRanking: rankingData?.currentScanAverage || null, // For KeywordsTable compatibility
        previousRanking: rankingData?.previousScanAverage || null,
        positionChange: rankingData?.positionChange || 0, // Keep original: negative = improvement (lower rank number)
        rankings: rankingData?.currentRankings || { chatgpt: null, perplexity: null, claude: null, gemini: null, google_ai_overview: null, google_organic: null },
        searchEngines: rankingData?.currentRankings || { chatgpt: null, perplexity: null, claude: null, gemini: null, google_ai_overview: null, google_organic: null },
        rawRankings, // Add raw rankings for tooltips
        lastUpdated: rankingData?.lastScanned ? new Date(rankingData.lastScanned).toLocaleDateString() : "No data",
        hasRankingData: (rankingData?.currentScanAverage !== null) || false,
        hasError: rankingData?.hasError || false,
        errorEngines: rankingData?.errorEngines || [],
      };
    }).sort((a, b) => {
      // Sort by ranking: best rank (lowest number) first
      // Keywords with no ranking data go to the end
      if (!a.currentRanking && !b.currentRanking) return 0;
      if (!a.currentRanking) return 1;
      if (!b.currentRanking) return -1;
      return a.currentRanking - b.currentRanking;
    });
  }, [project?.keywords, keywordDataWithRankings, projectId, latestScanData]);

  const displayedKeywords = isOverviewMode ? transformedKeywords.slice(0, 10) : transformedKeywords;
  const isLoading = project === undefined;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-normal">Loading Keywords...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
              <div className="h-4 bg-muted rounded w-2/3"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        {/* Verification Badge - Only show in non-share mode */}
        {!isShareMode && (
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
        )}
        <CardHeader className="-mt-2">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-0">
              <CardTitle className="text-lg font-normal whitespace-nowrap">
                Project Keywords ({transformedKeywords.length})
              </CardTitle>
              {!isShareMode && (
                <div className="text-xs text-muted-foreground">
                  (latest scan results)
                </div>
              )}
              {isShareMode && lastScanDate && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Scan Time: {lastScanDate}</span>
                </div>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              {!isOverviewMode && !isShareMode && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs bg-white hover:bg-gray-50 border-gray-300 font-medium"
                    onClick={exportKeywordsToCSV}
                    disabled={!transformedKeywords || transformedKeywords.length === 0}
                    title={!transformedKeywords || transformedKeywords.length === 0 ? "No keywords to export" : `Export ${transformedKeywords.length} keywords`}
                  >
                    <Download className="h-3 w-3 mr-1" />
                    Export CSV
                  </Button>
                  <Dialog open={editingKeywords} onOpenChange={setEditingKeywords}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleOpenModal}>
                        <Edit3 className="h-3 w-3 mr-1" />
                        Edit Keywords
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-screen overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="text-xl font-normal">Edit Keywords</DialogTitle>
                      </DialogHeader>

                      <div className="space-y-6">
                        {error && (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                          </Alert>
                        )}

                        {/* Upload Section */}
                        <Card className="border-2 border-dashed border-muted-foreground/25 bg-muted/10">
                          <CardContent className="p-6">
                            <div className="text-center space-y-4">
                              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Upload className="h-6 w-6 text-primary" />
                              </div>
                              <div>
                                <h3 className="font-medium">Upload CSV File</h3>
                                <p className="text-sm text-muted-foreground">
                                  Upload a CSV file with keywords (one per line)
                                </p>
                              </div>

                              <div className="space-y-2">
                                <Input
                                  type="file"
                                  accept=".csv"
                                  onChange={handleCsvUpload}
                                  className="max-w-xs mx-auto"
                                />
                                <div className="flex gap-2 justify-center">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={downloadDemoCSV}
                                    className="text-xs"
                                  >
                                    Download demo CSV
                                  </Button>
                                </div>
                              </div>

                              <p className="text-xs text-muted-foreground">
                                Supported format: one keyword per line or comma-separated
                              </p>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Manual Entry Section */}
                        <div className="space-y-3">
                          <div>
                            <Label htmlFor="keywords" className="text-base font-medium">
                              Keywords
                            </Label>
                            <p className="text-sm text-muted-foreground">
                              Enter keywords manually (one per line)
                            </p>
                          </div>

                          <Textarea
                            id="keywords"
                            placeholder={`AI automation tools
enterprise software solutions
business process automation
workflow optimization
digital transformation`}
                            value={keywordText}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setKeywordText(e.target.value)}
                            rows={12}
                            className="resize-none font-mono text-sm"
                          />

                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>One keyword per line</span>
                            <span>{keywordText.split('\n').filter(line => line.trim()).length} keywords</span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3 pt-4 border-t">
                          <Button
                            onClick={handleKeywordSave}
                            className="flex-1"
                            disabled={isSubmitting || !keywordText.trim()}
                          >
                            {isSubmitting ? "Saving..." : "Save Keywords"}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setEditingKeywords(false);
                              setError(null);
                              setKeywordText("");
                              setCsvFile(null);
                            }}
                            className="flex-1"
                            disabled={isSubmitting}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="">
          {hasAnyEngineErrors && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Some engine results failed in the latest scan. Affected keywords are marked with an icon. If credits were insufficient, results may be incomplete.
              </AlertDescription>
            </Alert>
          )}
          {transformedKeywords.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Hash className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-medium mb-2">No keywords added yet</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                Add keywords to start tracking your AI search rankings across ChatGPT, Perplexity, Claude, Gemini, and more
              </p>
              {!isOverviewMode && (
                <Button
                  variant="default"
                  className="mt-2"
                  onClick={handleOpenModal}
                >
                  <Edit3 className="h-4 w-4 mr-2" />
                  Add Your First Keywords
                </Button>
              )}
            </div>
          ) : (
            <KeywordsTable
              data={displayedKeywords}
              maxRows={isOverviewMode ? 10 : undefined}
              isShareMode={isShareMode}
              projectName={project?.name}
              showExportButton={false}
              exportFileName={`project-${project?.name?.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-keywords`}
            />
          )}
        </CardContent>
      </Card>

    </div>
  );
}
