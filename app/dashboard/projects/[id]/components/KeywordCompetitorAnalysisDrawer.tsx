"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, TrendingUp, TrendingDown, Minus, Users } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";


export default function KeywordCompetitorAnalysisDrawer() {
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const user = useCurrentConvexUser();
  const { isOpen, selectedKeyword, competitors, closeDrawer } = useKeywordDrawerStore();

  // Fetch live competitor analysis from Convex
  const competitorAnalysis = useQuery(
    api.keywordScans.getKeywordCompetitorAnalysis,
    selectedKeyword && projectId && user?._id
      ? { keyword: selectedKeyword, projectId, userId: user._id }
      : "skip"
  );

  // Use provided competitors from store or live data from Convex
  const competitorData = competitors || competitorAnalysis?.competitors;
  const projectRank = competitorAnalysis?.projectRank;
  const isLoading = selectedKeyword && !competitorAnalysis && !competitors;
  const hasNoData = !isLoading && (!competitorData || competitorData.length === 0);

  const getRankTrend = (rank: number | null) => {
    if (!rank) return null;
    if (rank <= 3) return <TrendingUp className="h-3 w-3 text-green-500" />;
    if (rank <= 7) return <Minus className="h-3 w-3 text-yellow-500" />;
    return <TrendingDown className="h-3 w-3 text-red-500" />;
  };

  return (
    <Sheet open={isOpen} onOpenChange={closeDrawer}>
      <SheetContent className="w-[45vw] sm:max-w-none px-6 overflow-y-auto max-h-screen">
        <SheetHeader className="px-0 pb-4 border-b">
          <SheetTitle className="text-base font-medium flex items-center gap-2">
            <Users className="h-4 w-4" />
            "{selectedKeyword}" Rankings
          </SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-3 pb-6">
          {/* Project Ranking Summary */}
          {projectRank && (
            <Card className="p-4 bg-primary/5 border-primary/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium mb-1">Your Project's Rankings</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>ChatGPT: #{projectRank.chatgpt || '--'}</span>
                    <span>Perplexity: #{projectRank.perplexity || '--'}</span>
                    <span>Claude: #{projectRank.claude || '--'}</span>
                    <span>Gemini: #{projectRank.gemini || '--'}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground mb-1">Avg. Rank</p>
                  {projectRank.chatgpt && projectRank.perplexity && projectRank.claude && projectRank.gemini ? (
                    <Badge variant="outline" className={`${getRankingColor(Math.round((projectRank.chatgpt + projectRank.perplexity + projectRank.claude + projectRank.gemini) / 4))}`}>
                      #{Math.round((projectRank.chatgpt + projectRank.perplexity + projectRank.claude + projectRank.gemini) / 4)}
                    </Badge>
                  ) : (
                    <span className="text-sm text-muted-foreground">--</span>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground font-light flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded-full" />
                Loading competitor analysis...
              </div>
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div>
                        <Skeleton className="h-4 w-24 mb-1" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-12" />
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map(j => (
                      <div key={j} className="text-center">
                        <Skeleton className="h-3 w-12 mx-auto mb-2" />
                        <Skeleton className="h-6 w-8 mx-auto" />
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
            <>
              <div className="text-sm text-muted-foreground font-light flex items-center gap-2">
                <Users className="h-4 w-4" />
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
                  return `Top ${uniqueCompetitors.size} competitors across all AI search engines`;
                })()} 
              </div>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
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
                  
                  // Convert to array and sort by average ranking
                  const sortedCompetitors = Array.from(uniqueCompetitors.values()).sort((a, b) => {
                    const avgA = a.avgRanking || a.averageRank || 999;
                    const avgB = b.avgRanking || b.averageRank || 999;
                    return avgA - avgB;
                  });
                  
                  return sortedCompetitors.map((competitor: any, idx: number) => {
                    // Handle both store format and Convex format
                    const avgRank = competitor.avgRanking || competitor.averageRank || 0;
                    const chatgptRank = competitor.chatgpt || competitor.engines?.chatgpt;
                    const perplexityRank = competitor.perplexity || competitor.engines?.perplexity;
                    const claudeRank = competitor.claude || competitor.engines?.claude;
                    const geminiRank = competitor.gemini || competitor.engines?.gemini;
                  
                    return (
                      <Card key={`${competitor.company}-${idx}`} className="p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-primary">
                              {competitor.company.slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{competitor.company}</p>
                              {getRankTrend(avgRank)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Avg. Ranking: #{avgRank ? avgRank.toFixed(1) : '--'}
                              {competitor.appearances && (
                                <span className="ml-2">• {competitor.appearances}/4 engines</span>
                              )}
                            </p>
                          </div>
                        </div>
                        <Badge 
                          variant="outline" 
                          className={`${avgRank ? getRankingColor(Math.round(avgRank)) : 'bg-muted text-muted-foreground'}`}
                        >
                          #{avgRank ? Math.round(avgRank) : '--'}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-3 text-xs">
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">ChatGPT</p>
                          {chatgptRank ? (
                            <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(chatgptRank)}`}>
                              #{chatgptRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">Perplexity</p>
                          {perplexityRank ? (
                            <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(perplexityRank)}`}>
                              #{perplexityRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">Claude</p>
                          {claudeRank ? (
                            <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(claudeRank)}`}>
                              #{claudeRank}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">Gemini</p>
                          {geminiRank ? (
                            <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(geminiRank)}`}>
                              #{geminiRank}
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
              
              {competitorAnalysis?.lastUpdated && (
                <div className="text-xs text-muted-foreground text-center pt-2 border-t">
                  Last updated: {new Date(competitorAnalysis.lastUpdated).toLocaleString()}
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}