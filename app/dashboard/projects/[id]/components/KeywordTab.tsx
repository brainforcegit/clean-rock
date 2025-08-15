"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Filter, TrendingUp, TrendingDown, Edit3, Upload, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getRankingColor } from "@/lib/ranking-utils";
import KeywordsTable from "./KeywordsTable";
import { transformKeywordToUnified } from "../logic/keywordDataTransformers";
import { useProjectKeywords } from "../logic/useProjectKeywords";
import { Id } from "../../../../../convex/_generated/dataModel";

interface KeywordTabProps {
  isOverviewMode?: boolean;
}


export default function KeywordTab({ isOverviewMode = false }: KeywordTabProps) {
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  
  const { 
    keywordsData, 
    isLoading, 
    addKeywords, 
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
    const existingKeywords = keywordsData?.map(item => item.keyword).join('\n') || '';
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

  const handleRemoveKeyword = async (keyword: string) => {
    try {
      await removeKeywords([keyword]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove keyword");
    }
  };

  const getChangeIndicator = (change: number) => {
    if (change > 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "text-emerald-500", text: `+${change}` };
    if (change < 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "text-rose-500", text: `${change}` };
    return { icon: null, color: "text-muted-foreground", text: "—" };
  };

  // Transform Convex data to match the expected format
  const transformedKeywords = keywordsData?.map((item, index) => {
    // Calculate overall average ranking for this keyword
    const validRankings = [
      item.searchEngines.chatgpt,
      item.searchEngines.perplexity,
      item.searchEngines.claude,
      item.searchEngines.gemini
    ].filter((rank): rank is number => rank !== null);
    
    const averageRanking = validRankings.length > 0 
      ? validRankings.reduce((sum, rank) => sum + rank, 0) / validRankings.length 
      : undefined;

    return {
      id: `${projectId}-${index}`,
      keyword: item.keyword,
      currentRanking: averageRanking,
      previousRanking: undefined,
      positionChange: undefined, // No change data for aggregated view
      searchEngines: {
        chatgpt: item.searchEngines.chatgpt,
        perplexity: item.searchEngines.perplexity,
        claude: item.searchEngines.claude,
        gemini: item.searchEngines.gemini,
      },
      lastUpdated: item.scanCount > 0 ? `${item.scanCount} scans` : "No data",
      hasRankingData: item.hasRankingData
    };
  }) || [];

  const displayedKeywords = isOverviewMode ? transformedKeywords.slice(0, 10) : transformedKeywords;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Loading Keywords...</CardTitle>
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
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-light">
              Project Keywords ({transformedKeywords.length})
            </CardTitle>
            <div className="flex gap-2">
              {!isOverviewMode && (
                <>
                  <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                    <Filter className="h-3 w-3 mr-1" />
                    Filter
                  </Button>
                  <Dialog open={editingKeywords} onOpenChange={setEditingKeywords}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 text-xs font-light" onClick={handleOpenModal}>
                        <Edit3 className="h-3 w-3 mr-1" />
                        Edit Keywords
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="text-xl font-light">Edit Keywords</DialogTitle>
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
        <CardContent>
          {transformedKeywords.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground space-y-2">
                <p className="text-lg font-light">No keywords added yet</p>
                <p className="text-sm">Add keywords to start tracking your rankings across AI search engines</p>
                {!isOverviewMode && (
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={handleOpenModal}
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    Add Your First Keywords
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <KeywordsTable 
              data={displayedKeywords.map(keyword => transformKeywordToUnified(keyword))}
              maxRows={isOverviewMode ? 10 : undefined}
            />
          )}
        </CardContent>
      </Card>
      
      {transformedKeywords.length > 0 && transformedKeywords.some(k => k.hasRankingData) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-light">Top Performing Keywords</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {(() => {
              // Get keywords with ranking data and sort by average ranking (lower is better)
              const keywordsWithRankings = transformedKeywords
                .filter(k => k.hasRankingData && k.currentRanking)
                .sort((a, b) => (a.currentRanking || Infinity) - (b.currentRanking || Infinity))
                .slice(0, 3);

              if (keywordsWithRankings.length === 0) {
                return (
                  <div className="text-center py-4 text-muted-foreground">
                    <p className="text-sm">No ranking data available</p>
                    <p className="text-xs">Run a scan to see keyword performance</p>
                  </div>
                );
              }

              return keywordsWithRankings.map((keyword, index) => (
                <div key={keyword.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-b-0">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-xs font-medium text-primary">#{index + 1}</span>
                    </div>
                    <span className="text-sm font-medium truncate max-w-[200px]">{keyword.keyword}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-xs font-light ${getRankingColor(Math.round(keyword.currentRanking || 0))}`}>
                      Avg #{Math.round(keyword.currentRanking || 0)}
                    </Badge>
                  </div>
                </div>
              ));
            })()}
          </CardContent>
        </Card>
      )}

    </div>
  );
}