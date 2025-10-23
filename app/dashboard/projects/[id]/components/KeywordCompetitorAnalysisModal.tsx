"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, Users, Globe, Download } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Image from "next/image";


export default function KeywordCompetitorAnalysisModal() {
  const [engineFilter, setEngineFilter] = useState<string>("all");
  const params = useParams();
  const projectId = params.id as Id<"projects">;
  const scanId = params.scanId as Id<"projectScans"> | undefined;
  const runId = params.runId as Id<"projectScanRuns"> | undefined;
  const user = useCurrentConvexUser();
  const { isOpen, selectedKeyword, competitors, closeDrawer } = useKeywordDrawerStore();

  // Reset filter when keyword changes or modal closes
  const handleCloseDrawer = () => {
    setEngineFilter("all");
    closeDrawer();
  };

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
  const isLoading = selectedKeyword && !competitorAnalysis && !competitors;
  const hasNoData = !isLoading && (!competitorData || competitorData.length === 0);

  // Compact trend indicator handled inline in the table

  // Ensure links are clickable and safe even if protocol is missing
  const normalizeUrl = (rawUrl: string) => {
    const u = (rawUrl || "").trim();
    if (!u) return "#";
    return /^https?:\/\//i.test(u) ? u : `https://${u}`;
  };

  // Deduplicate and sort competitors for compact table & CSV
  const getSortedCompetitors = () => {
    if (!competitorData) return [] as any[];
    const unique = new Map<string, any>();
    competitorData.forEach((c: any) => {
      const key = c.company;
      if (!unique.has(key)) unique.set(key, c);
      else {
        const existing = unique.get(key);
        const a1 = c.avgRanking || c.averageRank || 0;
        const a2 = existing.avgRanking || existing.averageRank || 0;
        if (a1 > 0 && (a2 === 0 || a1 < a2)) unique.set(key, c);
      }
    });
    return Array.from(unique.values()).sort((a: any, b: any) => {
      const aAvg = a.avgRanking || a.averageRank || null;
      const bAvg = b.avgRanking || b.averageRank || null;
      if (aAvg === null || aAvg === undefined || aAvg === 0) return 1;
      if (bAvg === null || bAvg === undefined || bAvg === 0) return -1;
      return aAvg - bAvg;
    });
  };

  // CSV export functionality for competitors
  const exportCompetitorsToCSV = () => {
    if (!selectedKeyword) return;
    const rows = getSortedCompetitors();
    if (!rows.length) return;
    const csvData: (string | number)[][] = [];
    csvData.push(['Keyword', 'Competitor', 'Average Rank', 'ChatGPT Rank', 'Perplexity Rank', 'Claude Rank', 'Gemini Rank', 'Google AI Overview Rank', 'Google Organic Rank']);
    rows.forEach((c: any) => {
      const avgRank = c.avgRanking || c.averageRank || 0;
      const engines = c.engines || c;
      csvData.push([
        selectedKeyword,
        `"${c.company.replace(/"/g, '""')}"`,
        avgRank ? Number(avgRank).toFixed(1) : '--',
        engines.chatgpt || '--',
        engines.perplexity || '--',
        engines.claude || '--',
        engines.gemini || '--',
        engines.google_ai_overview || '--',
        engines.google_organic || '--'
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

    // Deduplicate sources by URL across all engines, applying engine filter
    const uniqueSources = new Map();
    competitorAnalysis.sources.forEach((source: any) => {
      // Apply engine filter
      if (engineFilter !== "all" && source.engine !== engineFilter) return;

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
    const filterSuffix = engineFilter !== "all" ? `-${engineFilter}` : "";
    link.setAttribute('download', `keyword-sources-${selectedKeyword}${filterSuffix}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleCloseDrawer}>
      <DialogContent className="!w-[80vw] !h-[80vh] !max-w-[80vw] px-4 sm:px-6 overflow-auto">
        <DialogHeader className="px-0 pb-3 sm:pb-4 border-b">
          <DialogTitle className="text-sm sm:text-base font-medium flex items-center gap-2">
            <Users className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="truncate">"{selectedKeyword}" Rankings</span>
          </DialogTitle>
        </DialogHeader>
        <div className="mt-3 sm:mt-4 space-y-3 pb-4 sm:pb-6">
          
          {isLoading && (
            <div className="space-y-3 sm:space-y-4">
              <div className="text-xs sm:text-sm text-muted-foreground font-normal flex items-center gap-2">
                <Skeleton className="h-3 w-3 sm:h-4 sm:w-4 rounded-full" />
                Loading competitor analysis...
              </div>
              <Skeleton className="h-24 w-full" />
            </div>
          )}

          
          {hasNoData && (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">No competitor data available</p>
              <p className="text-xs text-muted-foreground">
                This keyword may not have been scanned yet or no competitors were found.
              </p>
            </div>
          )}

          
          {competitorData && competitorData.length > 0 && (
            <div className="flex flex-col gap-4">
              <div>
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
                <div className="overflow-auto rounded-md border">
                  <TooltipProvider>
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="font-medium w-48">Competitor</TableHead>
                          <TableHead className="font-medium text-center w-20">Avg</TableHead>
                          <TableHead className="font-medium text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="mx-auto flex h-5 w-5 items-center justify-center">
                                  <Image src="/3.png" alt="ChatGPT" width={20} height={20} className="object-contain dark:invert" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <span className="text-xs">ChatGPT</span>
                              </TooltipContent>
                            </Tooltip>
                          </TableHead>
                          <TableHead className="font-medium text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="mx-auto flex h-5 w-5 items-center justify-center">
                                  <Image src="/perplexity.png" alt="Perplexity" width={20} height={20} className="object-contain dark:invert" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <span className="text-xs">Perplexity</span>
                              </TooltipContent>
                            </Tooltip>
                          </TableHead>
                          <TableHead className="font-medium text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="mx-auto flex h-5 w-5 items-center justify-center">
                                  <Image src="/1.png" alt="Claude" width={20} height={20} className="object-contain dark:invert" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <span className="text-xs">Claude</span>
                              </TooltipContent>
                            </Tooltip>
                          </TableHead>
                          <TableHead className="font-medium text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="mx-auto flex h-5 w-5 items-center justify-center">
                                  <Image src="/2.png" alt="Gemini" width={20} height={20} className="object-contain" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <span className="text-xs">Gemini</span>
                              </TooltipContent>
                            </Tooltip>
                          </TableHead>
                          <TableHead className="font-medium text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="relative mx-auto h-5 w-5">
                                  <Image src="/google.png" alt="Google AI Overview" width={20} height={20} className="object-contain" />
                                  <Image src="/2.png" alt="Gemini" width={16} height={16} className="absolute -top-2 -right-2 rotate-[12deg] object-contain" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <span className="text-xs">Google AI Overview</span>
                              </TooltipContent>
                            </Tooltip>
                          </TableHead>
                          <TableHead className="font-medium text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="mx-auto flex h-5 w-5 items-center justify-center">
                                  <Image src="/google.png" alt="Google Organic" width={20} height={20} className="object-contain" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <span className="text-xs">Google Organic</span>
                              </TooltipContent>
                            </Tooltip>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getSortedCompetitors().map((c: any, idx: number) => {
                          const avg = c.avgRanking || c.averageRank || null;
                          const engines = c.engines || c;
                          return (
                            <TableRow key={`${c.company}-${idx}`} className={idx % 2 === 0 ? "bg-muted/10" : ""}>
                              <TableCell className="font-medium">
                                <span className="truncate" title={c.company}>{c.company}</span>
                              </TableCell>
                              <TableCell className="text-center">
                                {avg ? (
                                  <Badge variant="outline" className={`text-xs ${getRankingColor(Math.round(avg))}`}>
                                    #{Math.round(avg)}
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-muted-foreground">--</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">{engines.chatgpt ? <span className={`text-xs ${getRankingColor(engines.chatgpt)}`}>{engines.chatgpt}</span> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                              <TableCell className="text-center">{engines.perplexity ? <span className={`text-xs ${getRankingColor(engines.perplexity)}`}>{engines.perplexity}</span> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                              <TableCell className="text-center">{engines.claude ? <span className={`text-xs ${getRankingColor(engines.claude)}`}>{engines.claude}</span> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                              <TableCell className="text-center">{engines.gemini ? <span className={`text-xs ${getRankingColor(engines.gemini)}`}>{engines.gemini}</span> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                              <TableCell className="text-center">{engines.google_ai_overview ? <span className={`text-xs ${getRankingColor(engines.google_ai_overview)}`}>{engines.google_ai_overview}</span> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                              <TableCell className="text-center">{engines.google_organic ? <span className={`text-xs ${getRankingColor(engines.google_organic)}`}>{engines.google_organic}</span> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TooltipProvider>
                </div>
                </div>

              
              {competitorAnalysis?.sources && competitorAnalysis.sources.length > 0 && (
                <div className="space-y-2 pt-3 border-t">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="text-xs sm:text-sm text-muted-foreground font-normal flex items-center gap-2">
                      <Globe className="h-3 w-3 sm:h-4 sm:w-4" />
                      Data Sources ({(() => {
                        // Deduplicate sources across all engines and filter by selected engine
                        const uniqueSources = new Set();
                        competitorAnalysis.sources.forEach((source: any) => {
                          if (source.url) {
                            // Apply engine filter
                            if (engineFilter === "all" || source.engine === engineFilter) {
                              uniqueSources.add(source.url);
                            }
                          }
                        });
                        return uniqueSources.size;
                      })()})
                    </div>

                    <div className="flex items-center gap-2">
                      <Select value={engineFilter} onValueChange={setEngineFilter}>
                        <SelectTrigger className="h-6 text-xs w-[140px]">
                          <SelectValue placeholder="All Engines" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Engines</SelectItem>
                          <SelectItem value="chatgpt">ChatGPT</SelectItem>
                          <SelectItem value="perplexity">Perplexity</SelectItem>
                          <SelectItem value="claude">Claude</SelectItem>
                          <SelectItem value="gemini">Gemini</SelectItem>
                          <SelectItem value="google_ai_overview">Google AI Overview</SelectItem>
                          <SelectItem value="google_organic">Google Organic</SelectItem>
                        </SelectContent>
                      </Select>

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
                  </div>
                  
                  <div className="overflow-auto rounded-md border">
                    {(() => {
                      // Deduplicate to unique sources with domain and engines list, applying engine filter
                      const unique = new Map();
                      competitorAnalysis.sources.forEach((s: any) => {
                        // Apply engine filter
                        if (engineFilter !== "all" && s.engine !== engineFilter) return;

                        if (s.url && !unique.has(s.url)) {
                          const domain = (() => { try { return new URL(s.url).hostname.replace('www.', ''); } catch { return s.url; }})();
                          unique.set(s.url, { url: s.url, title: s.title || s.url, domain, engines: [s.engine], lastScanned: s.lastScanned || s.timestamp });
                        } else if (s.url && unique.has(s.url)) {
                          const ex = unique.get(s.url);
                          if (!ex.engines.includes(s.engine)) ex.engines.push(s.engine);
                        }
                      });
                      const rows = Array.from(unique.values());

                      if (rows.length === 0) {
                        return (
                          <div className="text-center py-8">
                            <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">No sources found for the selected engine</p>
                          </div>
                        );
                      }

                      return (
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/30">
                              <TableHead className="font-medium">Citation</TableHead>
                              <TableHead className="font-medium">Domain</TableHead>
                              <TableHead className="font-medium">URL</TableHead>
                              <TableHead className="font-medium text-right">Scanned</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {rows.map((src: any, i: number) => (
                              <TableRow key={`${src.url}-${i}`} className={i % 2 === 0 ? "bg-muted/10" : ""}>
                                <TableCell className="max-w-[260px]">
                                  <div className="truncate" title={src.title}>{src.title}</div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                    {src.engines.map((e: string) => (
                                      <Badge key={e} variant="secondary" className="text-[10px] px-1.5 py-0.5 h-auto bg-muted/50 text-muted-foreground border-0">
                                        {e}
                                      </Badge>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell className="text-muted-foreground">{src.domain}</TableCell>
                                <TableCell className="max-w-[260px] truncate">
                                  <a href={normalizeUrl(src.url)} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline underline-offset-2">{src.url}</a>
                                </TableCell>
                                <TableCell className="text-right text-xs text-muted-foreground">
                                  {src.lastScanned ? new Date(src.lastScanned).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      );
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
      </DialogContent>
    </Dialog>
  );
}
