"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, TrendingUp, TrendingDown, Minus, Users, ExternalLink, Globe, Download } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";


export default function KeywordCompetitorAnalysisDrawer() {
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const scanId = params.scanId as Id<"projectScans"> | undefined;
  const runId = params.runId as Id<"projectScanRuns"> | undefined;
  const user = useCurrentConvexUser();
  const { isOpen, selectedKeyword, competitors, closeDrawer } = useKeywordDrawerStore();

  // Fetch live competitor analysis from Convex
  const competitorAnalysis = useQuery(
    api.keywordEngineScans.getKeywordCompetitorAnalysis,
    selectedKeyword && projectId && user?._id
      ? { 
          keyword: selectedKeyword, 
          projectId, 
          userId: user._id,
          scanId: scanId || undefined,
          runId: runId || undefined
        }
      : "skip"
  );

  // Use provided competitors from store or live data from Convex
  const competitorData = competitors || competitorAnalysis?.competitors;
  const projectRank = competitorAnalysis?.projectRank;
  const isLoading = selectedKeyword && !competitorAnalysis && !competitors;
  const hasNoData = !isLoading && (!competitorData || competitorData.length === 0);

  const getRankTrend = (rank: number | null) => {
    if (!rank) return null;
    if (rank <= 3) return <TrendingUp className="h-3 w-3 status-positive" />;
    if (rank <= 7) return <Minus className="h-3 w-3 status-warning" />;
    return <TrendingDown className="h-3 w-3 status-negative" />;
  };

  // Ensure links are clickable and safe even if protocol is missing
  const normalizeUrl = (rawUrl: string) => {
    const u = (rawUrl || "").trim();
    if (!u) return "#";
    return /^https?:\/\//i.test(u) ? u : `https://${u}`;
  };

  // CSV export functionality for competitors
  const exportCompetitorsToCSV = () => {
    if (!competitorData || !selectedKeyword) return;

    const csvData = [];
    csvData.push(['Keyword', 'Competitor', 'Average Rank', 'ChatGPT Rank', 'Perplexity Rank', 'Claude Rank', 'Gemini Rank', 'Google AI Overview Rank', 'Google Organic Rank']);

    // Deduplicate and sort competitors (same logic as in the component)
    const uniqueCompetitors = new Map();
    competitorData.forEach((competitor: any) => {
      const companyName = competitor.company;
      if (!uniqueCompetitors.has(companyName)) {
        uniqueCompetitors.set(companyName, competitor);
      } else {
        // Merge data if duplicate found - keep the one with better average ranking
        const existing = uniqueCompetitors.get(companyName);
        const avgRank1 = competitor.avgRanking || competitor.averageRank || 0;
        const avgRank2 = existing.avgRanking || existing.averageRank || 0;
        if (avgRank1 > 0 && (avgRank2 === 0 || avgRank1 < avgRank2)) {
          uniqueCompetitors.set(companyName, competitor);
        }
      }
    });

    // Sort by average rank ascending (lower is better)
    const sortedCompetitors = Array.from(uniqueCompetitors.values()).sort((a: any, b: any) => {
      const aAvg = a.avgRanking || a.averageRank || null;
      const bAvg = b.avgRanking || b.averageRank || null;
      if (aAvg === null || aAvg === undefined || aAvg === 0) return 1;
      if (bAvg === null || bAvg === undefined || bAvg === 0) return -1;
      return aAvg - bAvg;
    });

    sortedCompetitors.forEach((competitor: any) => {
      const avgRank = competitor.avgRanking || competitor.averageRank || 0;
      const chatgptRank = competitor.chatgpt || competitor.engines?.chatgpt;
      const perplexityRank = competitor.perplexity || competitor.engines?.perplexity;
      const claudeRank = competitor.claude || competitor.engines?.claude;
      const geminiRank = competitor.gemini || competitor.engines?.gemini;
      const googleAiOverviewRank = competitor.google_ai_overview || competitor.engines?.google_ai_overview;
      const googleOrganicRank = competitor.google_organic || competitor.engines?.google_organic;

      csvData.push([
        selectedKeyword,
        `"${competitor.company.replace(/"/g, '""')}"`, // Escape quotes in CSV
        avgRank ? avgRank.toFixed(1) : '--',
        chatgptRank || '--',
        perplexityRank || '--',
        claudeRank || '--',
        geminiRank || '--',
        googleAiOverviewRank || '--',
        googleOrganicRank || '--'
      ]);
    });

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `keyword-competitors-${selectedKeyword}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV export functionality for sources
  const exportSourcesToCSV = () => {
    if (!competitorAnalysis?.sources || !selectedKeyword) return;

    // Extract domain from URL
    const extractDomain = (url: string) => {
      try {
        return new URL(url).hostname.replace('www.', '');
      } catch {
        return url;
      }
    };

    // Deduplicate sources by URL across all engines
    const uniqueSources = new Map();
    competitorAnalysis.sources.forEach((source: any) => {
      if (source.url && !uniqueSources.has(source.url)) {
        uniqueSources.set(source.url, {
          url: source.url,
          title: source.title || source.url,
          domain: extractDomain(source.url),
          engines: [source.engine],
          lastScanned: source.lastScanned || source.timestamp
        });
      } else if (source.url && uniqueSources.has(source.url)) {
        // Add engine to existing source if not already present
        const existing = uniqueSources.get(source.url);
        if (!existing.engines.includes(source.engine)) {
          existing.engines.push(source.engine);
        }
      }
    });

    const csvData = [];
    csvData.push(['Keyword', 'Citation', 'Domain', 'Citation URL', 'AI Platforms That Cited This', 'Scan Date']);

    Array.from(uniqueSources.values()).forEach((source: any) => {
      csvData.push([
        selectedKeyword,
        `"${source.title.replace(/"/g, '""')}"`, // Escape quotes in CSV
        source.domain,
        source.url,
        `"${source.engines.join(', ')}"`, // Join engines as comma-separated string
        source.lastScanned ? new Date(source.lastScanned).toLocaleDateString() : ''
      ]);
    });

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `keyword-sources-${selectedKeyword}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Sheet open={isOpen} onOpenChange={closeDrawer}>
      <SheetContent className="w-[90vw] sm:w-[60vw] lg:w-[45vw] sm:max-w-none px-4 sm:px-6 overflow-y-auto overflow-x-hidden max-h-screen">
        <SheetHeader className="px-0 pb-3 sm:pb-4 border-b">
          <SheetTitle className="text-sm sm:text-base font-medium flex items-center gap-2">
            <Users className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="truncate">"{selectedKeyword}" Rankings</span>
          </SheetTitle>
        </SheetHeader>
        <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-3 pb-4 sm:pb-6 flex flex-col flex-1 min-h-0 h-full">
          {/* Project Ranking Summary - Compressed */}
          {projectRank && (
            <Card className="p-2 sm:p-3 bg-primary/5 border-primary/20 shrink-0">
              <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
                <div className="flex-1">
                  <p className="text-xs font-medium mb-1">Your Project's Rankings</p>
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-6 text-xs text-muted-foreground">
                    <span>ChatGPT: #{projectRank.chatgpt || '--'}</span>
                    <span>Perplexity: #{projectRank.perplexity || '--'}</span>
                    <span>Claude: #{projectRank.claude || '--'}</span>
                    <span>Gemini: #{projectRank.gemini || '--'}</span>
                    <span>Google AI: #{projectRank.google_ai_overview || '--'}</span>
                    <span>Google Organic: #{(projectRank as any).google_organic || '--'}</span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-muted-foreground mb-1">Avg. Rank</p>
                  {(() => {
                    const ranks = [projectRank.chatgpt, projectRank.perplexity, projectRank.claude, projectRank.gemini, projectRank.google_ai_overview, (projectRank as any).google_organic].filter(rank => rank !== null && rank !== undefined);
                    if (ranks.length > 0) {
                      const avgRank = Math.round(ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length);
                      return (
                        <Badge variant="outline" className={`${getRankingColor(avgRank)}`}>
                          #{avgRank}
                        </Badge>
                      );
                    } else {
                      return <span className="text-sm text-muted-foreground">--</span>;
                    }
                  })()}
                </div>
              </div>
            </Card>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="space-y-3 sm:space-y-4">
              <div className="text-xs sm:text-sm text-muted-foreground font-normal flex items-center gap-2">
                <Skeleton className="h-3 w-3 sm:h-4 sm:w-4 rounded-full" />
                Loading competitor analysis...
              </div>
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-3 sm:p-4">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Skeleton className="w-6 h-6 sm:w-8 sm:h-8 rounded-full" />
                      <div>
                        <Skeleton className="h-3 sm:h-4 w-20 sm:w-24 mb-1" />
                        <Skeleton className="h-2 sm:h-3 w-12 sm:w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-5 sm:h-6 w-10 sm:w-12" />
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {[1, 2, 3, 4].map(j => (
                      <div key={j} className="text-center">
                        <Skeleton className="h-2 sm:h-3 w-8 sm:w-12 mx-auto mb-1 sm:mb-2" />
                        <Skeleton className="h-4 sm:h-6 w-6 sm:w-8 mx-auto" />
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* No Data State */}
          {hasNoData && (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">No competitor data available</p>
              <p className="text-xs text-muted-foreground">
                This keyword may not have been scanned yet or no competitors were found.
              </p>
            </div>
          )}

          {/* Competitor Data */}
          {competitorData && competitorData.length > 0 && (
            <div className="flex flex-col min-h-0 h-full gap-3 sm:gap-4">
              {/* Top 20 Competitors Section (Top Half - 50%) */}
              <div className="flex flex-col min-h-0 flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                  <div className="text-xs sm:text-sm text-muted-foreground font-normal flex items-center gap-2">
                    <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                    {(() => {
                      // Deduplicate competitors by company name
                      const uniqueCompetitors = new Map();
                      competitorData.forEach((competitor: any) => {
                        const companyName = competitor.company;
                        if (!uniqueCompetitors.has(companyName)) {
                          uniqueCompetitors.set(companyName, competitor);
                        } else {
                          // Merge data if duplicate found
                          const existing = uniqueCompetitors.get(companyName);
                          const avgRank1 = competitor.avgRanking || competitor.averageRank || 0;
                          const avgRank2 = existing.avgRanking || existing.averageRank || 0;
                          // Keep the better (lower) average ranking
                          if (avgRank1 > 0 && (avgRank2 === 0 || avgRank1 < avgRank2)) {
                            uniqueCompetitors.set(companyName, competitor);
                          }
                        }
                      });
                      return `Top ${uniqueCompetitors.size} competitors (excluding your project)`;
                    })()} 
                  </div>
                  
                  <Button
                    onClick={exportCompetitorsToCSV}
                    variant="outline"
                    size="sm"
                    className="text-xs h-6 px-2"
                  >
                    <Download className="h-3 w-3 mr-1" />
                    Export CSV
                  </Button>
                </div>
                <div className="space-y-2 sm:space-y-3 overflow-y-auto overflow-x-hidden pr-1 sm:pr-2 flex-1">
                {(() => {
                  // Deduplicate and sort competitors
                  const uniqueCompetitors = new Map();
                  competitorData.forEach((competitor: any) => {
                    const companyName = competitor.company;
                    if (!uniqueCompetitors.has(companyName)) {
                      uniqueCompetitors.set(companyName, competitor);
                    } else {
                      // Merge data if duplicate found - keep the one with better average ranking
                      const existing = uniqueCompetitors.get(companyName);
                      const avgRank1 = competitor.avgRanking || competitor.averageRank || 0;
                      const avgRank2 = existing.avgRanking || existing.averageRank || 0;
                      if (avgRank1 > 0 && (avgRank2 === 0 || avgRank1 < avgRank2)) {
                        uniqueCompetitors.set(companyName, competitor);
                      }
                    }
                  });
                  // Sort by average rank ascending (lower is better). Items without average go last.
                  const sortedCompetitors = Array.from(uniqueCompetitors.values()).sort((a: any, b: any) => {
                    const aAvg = a.avgRanking || a.averageRank || null;
                    const bAvg = b.avgRanking || b.averageRank || null;
                    if (aAvg === null || aAvg === undefined || aAvg === 0) return 1;
                    if (bAvg === null || bAvg === undefined || bAvg === 0) return -1;
                    return aAvg - bAvg;
                  });
                  
                  return sortedCompetitors.map((competitor: any, idx: number) => {
                    // Handle both store format and Convex format
                    const avgRank = competitor.avgRanking || competitor.averageRank || 0;
                    const chatgptRank = competitor.chatgpt || competitor.engines?.chatgpt;
                    const perplexityRank = competitor.perplexity || competitor.engines?.perplexity;
                    const claudeRank = competitor.claude || competitor.engines?.claude;
                    const geminiRank = competitor.gemini || competitor.engines?.gemini;
                    const googleAiOverviewRank = competitor.google_ai_overview || competitor.engines?.google_ai_overview;
                    const googleOrganicRank = competitor.google_organic || competitor.engines?.google_organic;
                  
                    return (
                      <Card key={`${competitor.company}-${idx}`} className="p-3 sm:p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-xs font-medium text-primary">
                              {competitor.company.slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1 sm:gap-2">
                              <p className="text-sm sm:text-base font-medium truncate">{competitor.company}</p>
                              {getRankTrend(avgRank)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Avg. Ranking: #{avgRank ? avgRank.toFixed(1) : '--'}
                            </p>
                          </div>
                        </div>
                        <Badge 
                          variant="outline" 
                          className={`text-xs shrink-0 ${avgRank ? getRankingColor(Math.round(avgRank)) : 'bg-muted text-muted-foreground'}`}
                        >
                          #{avgRank ? Math.round(avgRank) : '--'}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-6 gap-1 sm:gap-2 text-xs">
                        <div className="text-center">
                          <p className="text-muted-foreground mb-1 sm:mb-2 font-normal text-xs">ChatGPT</p>
                          {chatgptRank ? (
                            <Badge variant="outline" className={`text-xs font-normal px-1 sm:px-2 py-1 ${getRankingColor(chatgptRank)}`}>
                              #{chatgptRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-1 sm:mb-2 font-normal text-xs">Perplexity</p>
                          {perplexityRank ? (
                            <Badge variant="outline" className={`text-xs font-normal px-1 sm:px-2 py-1 ${getRankingColor(perplexityRank)}`}>
                              #{perplexityRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-1 sm:mb-2 font-normal text-xs">Claude</p>
                          {claudeRank ? (
                            <Badge variant="outline" className={`text-xs font-normal px-1 sm:px-2 py-1 ${getRankingColor(claudeRank)}`}>
                              #{claudeRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-1 sm:mb-2 font-normal text-xs">Gemini</p>
                          {geminiRank ? (
                            <Badge variant="outline" className={`text-xs font-normal px-1 sm:px-2 py-1 ${getRankingColor(geminiRank)}`}>
                              #{geminiRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-1 sm:mb-2 font-normal text-xs">Google AI</p>
                          {googleAiOverviewRank ? (
                            <Badge variant="outline" className={`text-xs font-normal px-1 sm:px-2 py-1 ${getRankingColor(googleAiOverviewRank)}`}>
                              #{googleAiOverviewRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-1 sm:mb-2 font-normal text-xs">Google Organic</p>
                          {googleOrganicRank ? (
                            <Badge variant="outline" className={`text-xs font-normal px-1 sm:px-2 py-1 ${getRankingColor(googleOrganicRank)}`}>
                              #{googleOrganicRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        </div>
                      </Card>
                    );
                  });
                })()} 
                </div>
              </div>

              {/* Sources Data Section (Bottom Half - 50%) */}
              {competitorAnalysis?.sources && competitorAnalysis.sources.length > 0 && (
                <div className="flex flex-col min-h-0 flex-1 space-y-2 pt-3 border-t">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="text-xs sm:text-sm text-muted-foreground font-normal flex items-center gap-2">
                      <Globe className="h-3 w-3 sm:h-4 sm:w-4" />
                      Data Sources ({(() => {
                        // Deduplicate sources across all engines
                        const uniqueSources = new Set();
                        competitorAnalysis.sources.forEach((source: any) => {
                          if (source.url) {
                            uniqueSources.add(source.url);
                          }
                        });
                        return uniqueSources.size;
                      })()})
                    </div>
                    
                    <Button
                      onClick={exportSourcesToCSV}
                      variant="outline"
                      size="sm"
                      className="text-xs h-6 px-2"
                    >
                      <Download className="h-3 w-3 mr-1" />
                      Export CSV
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-2 overflow-y-auto overflow-x-hidden pr-1 sm:pr-2 flex-1">
                    {(() => {
                      // Deduplicate sources by URL across all engines
                      const uniqueSources = new Map();
                      competitorAnalysis.sources.forEach((source: any) => {
                        if (source.url && !uniqueSources.has(source.url)) {
                          uniqueSources.set(source.url, {
                            url: source.url,
                            title: source.title || source.url,
                            engines: [source.engine],
                            lastScanned: source.lastScanned || source.timestamp
                          });
                        } else if (source.url && uniqueSources.has(source.url)) {
                          // Add engine to existing source if not already present
                          const existing = uniqueSources.get(source.url);
                          if (!existing.engines.includes(source.engine)) {
                            existing.engines.push(source.engine);
                          }
                        }
                      });
                      
                      return Array.from(uniqueSources.values()).map((source: any, idx: number) => (
                        <Card key={idx} className="p-3 sm:p-4 bg-muted/10 hover:bg-muted/20 transition-colors shrink-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0 overflow-hidden">
                              <div className="flex items-center gap-2 mb-1">
                                <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
                                <a
                                  href={normalizeUrl(source.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-medium text-primary truncate hover:underline underline-offset-2"
                                  title={source.url}
                                >
                                  {source.title}
                                </a>
                              </div>
                              <a
                                href={normalizeUrl(source.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-muted-foreground truncate mb-2 hover:underline underline-offset-2"
                                title={source.url}
                              >
                                {source.url}
                              </a>
                              <div className="flex flex-wrap items-center gap-1">
                                {source.engines.map((engine: string) => (
                                  <Badge
                                    key={engine}
                                    variant="outline"
                                    className="text-xs px-1.5 py-0.5 h-auto bg-primary/5 text-primary/80 border-primary/20"
                                  >
                                    {engine}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            {source.lastScanned && (
                              <div className="text-right shrink-0">
                                <p className="text-xs text-muted-foreground">
                                  {new Date(source.lastScanned).toLocaleDateString('en-US', { 
                                    month: 'short', 
                                    day: 'numeric' 
                                  })}
                                </p>
                              </div>
                            )}
                          </div>
                        </Card>
                      ));
                    })()}
                  </div>
                  
                  <div className="text-xs text-muted-foreground text-center">
                    Sources are deduplicated across all AI search engines for this keyword
                  </div>
                </div>
              )}
              
              {competitorAnalysis?.lastUpdated && (
                <div className="text-xs text-muted-foreground text-center pt-2 border-t">
                  Last updated: {new Date(competitorAnalysis.lastUpdated).toLocaleString()}
                </div>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
