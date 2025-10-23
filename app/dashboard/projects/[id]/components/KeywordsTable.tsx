"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, TrendingDown, BarChart3, X, AlertCircle, HelpCircle, Eye, Download, CheckCircle, Star, ChevronRight, Search, ExternalLink } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import Image from "next/image";
// Interface for keyword data used by KeywordsTable
interface KeywordTableData {
  id: string;
  keyword: string;
  currentRanking?: number | null;
  previousRanking?: number | null;
  positionChange?: number;
  averageRanking?: number | null;
  rankings: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
    google_ai_overview: number | null;
    google_organic: number | null;
  };
  previousRankings?: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
    google_ai_overview: number | null;
    google_organic: number | null;
  };
  searchEngines: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
    google_ai_overview: number | null;
    google_organic: number | null;
  };
  // Raw rankings data for tooltips when brand not found
  rawRankings?: {
    chatgpt?: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
    perplexity?: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
    claude?: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
    gemini?: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
    google_ai_overview?: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
    google_organic?: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
  };
  lastUpdated: string;
  hasRankingData: boolean;
  hasError?: boolean;
  errorEngines?: string[];
}
import KeywordHistoricalChart from "./KeywordHistoricalChart";

interface KeywordsTableProps {
  data: KeywordTableData[];
  showChangeColumn?: boolean;
  showAvgColumn?: boolean;
  maxRows?: number;
  className?: string;
  isShareMode?: boolean;
  projectName?: string;
  showExportButton?: boolean;
  exportFileName?: string;
}

export default function KeywordsTable({
  data,
  showChangeColumn = true,
  showAvgColumn = true,
  maxRows,
  className = "",
  isShareMode = false,
  projectName,
  showExportButton = true,
  exportFileName = "keywords"
}: KeywordsTableProps) {
  const { openDrawer } = useKeywordDrawerStore();
  
  const getChangeIndicator = (change: number) => {
    // In ranking context: negative change = improvement (lower rank number is better)  
    // But for display, we want to show positive numbers as good and negative as bad
    if (change < 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "status-positive", text: `${Math.abs(change)}` }; // Improvement - show as positive
    if (change > 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "status-negative", text: `${change}` }; // Decline
    return { icon: <X className="h-3 w-3 text-muted-foreground/30" />, color: "text-muted-foreground/30", text: "" };
  };

  const getPositionChange = (current: number, previous?: number) => {
    if (!previous) return 0;
    return current - previous; // Positive means decline (rank got worse), negative means improvement (rank got better)
  };

  // Helper function to remove project name from rankings list and return with correct positions
  const getFilteredRankings = (
    rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>,
    projectName?: string,
    currentRank?: number
  ): Array<{position: number, company: string, url?: string, title?: string}> => {
    if (!rankings || rankings.length === 0) return [];

    // Check if this is exact_url format (object[]) or broad_mention format (string[])
    const firstItem = rankings[0];
    const isExactUrl = typeof firstItem === 'object' && 'position' in firstItem;

    if (isExactUrl) {
      // Exact URL format - already has positions
      const urlRankings = rankings as Array<{position: number, company: string, url?: string, title?: string}>;
      if (!projectName || !currentRank) return urlRankings;

      // Filter out the project's position
      return urlRankings.filter(item => item.position !== currentRank);
    } else {
      // Broad mention format - string[]
      const stringRankings = rankings as string[];
      if (!projectName || !currentRank) return stringRankings.map((company, idx) => ({ company, position: idx + 1, url: undefined, title: undefined }));

      // Create a copy and remove the project at the specified position (1-based index)
      const filtered = [...stringRankings];
      filtered.splice(currentRank - 1, 1);

      // Map to include correct positions (accounting for the skipped user project)
      return filtered.map((company, idx) => {
        const position = idx + 1;
        // If the position is >= currentRank, add 1 to account for the skipped user project
        const adjustedPosition = position >= currentRank ? position + 1 : position;
        return { company, position: adjustedPosition, url: undefined, title: undefined };
      });
    }
  };

  // CSV export functionality
  const exportToCSV = () => {
    if (!displayedData || displayedData.length === 0) return;

    const csvData = [];
    const headers = ['Keyword', 'Average Rank'];
    
    if (showChangeColumn) headers.push('Trend');
    headers.push('ChatGPT Rank', 'Perplexity Rank', 'Claude Rank', 'Gemini Rank', 'Google AI Overview Rank', 'Google Organic Rank', 'Scan Date');
    
    csvData.push(headers);

    displayedData.forEach((keyword) => {
      const row = [
        `"${keyword.keyword.replace(/"/g, '""')}"`, // Escape quotes in CSV
        keyword.averageRanking ? keyword.averageRanking.toFixed(1) : '--'
      ];
      
      if (showChangeColumn) {
        const change = keyword.positionChange;
        const changeText = change ? (change > 0 ? `${change}` : `${Math.abs(change)}`) : '';
        row.push(changeText);
      }
      
      row.push(
        keyword.rankings.chatgpt?.toString() || '--',
        keyword.rankings.perplexity?.toString() || '--',
        keyword.rankings.claude?.toString() || '--',
        keyword.rankings.gemini?.toString() || '--',
        keyword.rankings.google_ai_overview?.toString() || '--',
        keyword.rankings.google_organic?.toString() || '--',
        keyword.lastUpdated
      );
      
      csvData.push(row);
    });

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${exportFileName}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!data || data.length === 0) {
    return <div>No data available</div>;
  }

  const displayedData = maxRows ? data.slice(0, maxRows) : data;

  return (
    <div className={className}>

      {showExportButton && !isShareMode && displayedData.length > 0 && (
        <div className="flex justify-end mb-4">
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 text-xs" 
            onClick={exportToCSV}
            title={`Export ${displayedData.length} keywords`}
          >
            <Download className="h-3 w-3 mr-1" />
            Export CSV
          </Button>
        </div>
      )}
      
      <div className="overflow-x-auto">
        <TooltipProvider>
          <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-medium">Keyword</TableHead>
              {showAvgColumn && (
                <TableHead className="font-medium text-center">Avg</TableHead>
              )}
               {showChangeColumn && (
                 <TableHead className="font-medium text-center">Trend</TableHead>
               )}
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
              {!isShareMode && (
                <TableHead className="font-medium text-center"></TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedData.map((item, index) => {
              const change = item.positionChange ? getChangeIndicator(item.positionChange) : null;
              
              return (
                <TableRow key={item.id || index} className={index % 2 === 0 ? "bg-muted/10" : ""}>
                  <TableCell className="font-medium flex justify-start items-center">
                    <div className="flex items-center gap-2">
                      {isShareMode ? (
                        <span className="text-left flex-1">{item.keyword}</span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => openDrawer(item.keyword)}
                              className="text-left hover-accent transition-colors cursor-pointer flex-1"
                            >
                              {item.keyword}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="text-xs space-y-1">
                              <p className="font-medium">Click to see all competitors</p>
                              <p>Companies ranking for this keyword</p>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.hasError && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="shrink-0 text-destructive">
                              <AlertCircle className="h-4 w-4" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="text-xs space-y-1">
                              <p className="font-medium">Some engines failed</p>
                              {item.errorEngines && item.errorEngines.length > 0 && (
                                <p>Engines: {item.errorEngines.join(", ")}</p>
                              )}
                              <p>Results may be incomplete.</p>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      <KeywordHistoricalChart keyword={item.keyword} isShareMode={isShareMode} />
                    </div>
                  </TableCell>
                  
                  {showAvgColumn && (
                    <TableCell className="text-center">
                      {item.averageRanking ? (
                        <span className={`text-xs font-normal ${getRankingColor(Math.round(item.averageRanking))}`}>
                          {Math.round(item.averageRanking)}
                        </span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">No ranking data available</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </TableCell>
                  )}
                  
                  {showChangeColumn && (
                    <TableCell className="text-center">
                      {item.positionChange !== undefined && change && change.text ? (
                        <div className="flex items-center justify-center">
                          <Badge
                            variant="outline"
                            className={`inline-flex items-center gap-1 text-xs font-medium border ${
                              item.positionChange < 0
                                ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950 dark:border-green-800 dark:text-green-400'
                                : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-400'
                            }`}
                          >
                            {change.icon}
                            <span>{item.positionChange < 0 ? '+' : '-'}{change.text}</span>
                          </Badge>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <X className="h-3 w-3 text-muted-foreground/30" />
                        </div>
                      )}
                    </TableCell>
                  )}
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.chatgpt ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={`text-xs font-normal cursor-help ${getRankingColor(item.rankings.chatgpt)}`}>
                              {item.rankings.chatgpt}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>found at position {item.rankings.chatgpt} in ChatGPT</span>
                              </p>
                              {item.rawRankings?.chatgpt && item.rawRankings.chatgpt.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Other ChatGPT rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.chatgpt, projectName, item.rankings.chatgpt).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex flex-col gap-0.5">
                                        <div className="flex gap-1">
                                          <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                          <span className="truncate">{rankingItem.company}</span>
                                        </div>
                                        {rankingItem.url && (
                                          <div className="text-[9px] text-white/50 dark:text-black/50 pl-4 truncate max-w-[200px]">
                                            {rankingItem.url}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.chatgpt, projectName, item.rankings.chatgpt).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.chatgpt, projectName, item.rankings.chatgpt).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>not found in ChatGPT results</span>
                              </p>
                              {item.rawRankings?.chatgpt && item.rawRankings.chatgpt.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">ChatGPT rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.chatgpt, projectName).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.chatgpt, projectName).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.chatgpt, projectName).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.previousRankings?.chatgpt && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(item.rankings.chatgpt || 0, item.previousRankings.chatgpt)).color}`}>
                          {getChangeIndicator(getPositionChange(item.rankings.chatgpt || 0, item.previousRankings.chatgpt)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.perplexity ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={`text-xs font-normal cursor-help ${getRankingColor(item.rankings.perplexity)}`}>
                              {item.rankings.perplexity}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>found at position {item.rankings.perplexity} in Perplexity</span>
                              </p>
                              {item.rawRankings?.perplexity && item.rawRankings.perplexity.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Other Perplexity rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.perplexity, projectName, item.rankings.perplexity).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.perplexity, projectName, item.rankings.perplexity).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.perplexity, projectName, item.rankings.perplexity).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>not found in Perplexity results</span>
                              </p>
                              {item.rawRankings?.perplexity && item.rawRankings.perplexity.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Perplexity rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.perplexity, projectName).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.perplexity, projectName).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.perplexity, projectName).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.previousRankings?.perplexity && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(item.rankings.perplexity || 0, item.previousRankings.perplexity)).color}`}>
                          {getChangeIndicator(getPositionChange(item.rankings.perplexity || 0, item.previousRankings.perplexity)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.claude ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={`text-xs font-normal cursor-help ${getRankingColor(item.rankings.claude)}`}>
                              {item.rankings.claude}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>found at position {item.rankings.claude} in Claude</span>
                              </p>
                              {item.rawRankings?.claude && item.rawRankings.claude.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Other Claude rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.claude, projectName, item.rankings.claude).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.claude, projectName, item.rankings.claude).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.claude, projectName, item.rankings.claude).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>not found in Claude results</span>
                              </p>
                              {item.rawRankings?.claude && item.rawRankings.claude.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Claude rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.claude, projectName).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.claude, projectName).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.claude, projectName).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.previousRankings?.claude && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(item.rankings.claude || 0, item.previousRankings.claude)).color}`}>
                          {getChangeIndicator(getPositionChange(item.rankings.claude || 0, item.previousRankings.claude)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.gemini ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={`text-xs font-normal cursor-help ${getRankingColor(item.rankings.gemini)}`}>
                              {item.rankings.gemini}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>found at position {item.rankings.gemini} in Gemini</span>
                              </p>
                              {item.rawRankings?.gemini && item.rawRankings.gemini.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Other Gemini rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.gemini, projectName, item.rankings.gemini).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.gemini, projectName, item.rankings.gemini).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.gemini, projectName, item.rankings.gemini).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>not found in Gemini results</span>
                              </p>
                              {item.rawRankings?.gemini && item.rawRankings.gemini.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Gemini rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.gemini, projectName).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.gemini, projectName).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.gemini, projectName).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.previousRankings?.gemini && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(item.rankings.gemini || 0, item.previousRankings.gemini)).color}`}>
                          {getChangeIndicator(getPositionChange(item.rankings.gemini || 0, item.previousRankings.gemini)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.google_ai_overview ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={`text-xs font-normal cursor-help ${getRankingColor(item.rankings.google_ai_overview)}`}>
                              {item.rankings.google_ai_overview}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>found at position {item.rankings.google_ai_overview} in Google AI Overview</span>
                              </p>
                              {item.rawRankings?.google_ai_overview && item.rawRankings.google_ai_overview.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Other Google AI Overview rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.google_ai_overview, projectName, item.rankings.google_ai_overview).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.google_ai_overview, projectName, item.rankings.google_ai_overview).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.google_ai_overview, projectName, item.rankings.google_ai_overview).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              {item.rawRankings?.google_ai_overview && item.rawRankings.google_ai_overview.length > 0 ? (
                                <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                  <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                  <span>not found in Google AI Overview for this keyword</span>
                                </p>
                              ) : (
                                <p className="font-medium text-white dark:text-black">
                                  Google AI Overview was not generated for this keyword
                                </p>
                              )}
                              {item.rawRankings?.google_ai_overview && item.rawRankings.google_ai_overview.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Google AI Overview rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.google_ai_overview, projectName).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.google_ai_overview, projectName).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.google_ai_overview, projectName).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.previousRankings?.google_ai_overview && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(item.rankings.google_ai_overview || 0, item.previousRankings.google_ai_overview)).color}`}>
                          {getChangeIndicator(getPositionChange(item.rankings.google_ai_overview || 0, item.previousRankings.google_ai_overview)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.google_organic ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={`text-xs font-normal cursor-help ${getRankingColor(item.rankings.google_organic)}`}>
                              {item.rankings.google_organic}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>found at position {item.rankings.google_organic} in Google Organic</span>
                              </p>
                              {item.rawRankings?.google_organic && item.rawRankings.google_organic.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Google Organic rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.google_organic, projectName, item.rankings.google_organic).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.google_organic, projectName, item.rankings.google_organic).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.google_organic, projectName, item.rankings.google_organic).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/30" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-white dark:text-black flex items-start gap-1">
                                <span className="truncate max-w-[120px] shrink-0">{projectName}</span>
                                <span>not found in Google Organic</span>
                              </p>
                              {item.rawRankings?.google_organic && item.rawRankings.google_organic.length > 0 && (
                                <div>
                                  <p className="text-white/80 dark:text-black/80 mb-1">Google Organic rankings for "{item.keyword}":</p>
                                  <div className="space-y-0.5 text-white/70 dark:text-black/70 text-[10px]">
                                    {getFilteredRankings(item.rawRankings.google_organic, projectName).slice(0, 5).map((rankingItem, idx) => (
                                      <div key={idx} className="flex gap-1">
                                        <span className="text-white/50 dark:text-black/50">{rankingItem.position}.</span>
                                        <span className="truncate">{rankingItem.company}</span>
                                      </div>
                                    ))}
                                    {getFilteredRankings(item.rawRankings.google_organic, projectName).length > 5 && (
                                      <div className="text-white/50 dark:text-black/50">...and {getFilteredRankings(item.rawRankings.google_organic, projectName).length - 5} more</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {item.previousRankings?.google_organic && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(item.rankings.google_organic || 0, item.previousRankings.google_organic)).color}`}>
                          {getChangeIndicator(getPositionChange(item.rankings.google_organic || 0, item.previousRankings.google_organic)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  {!isShareMode && (
                    <TableCell className="text-center">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary transition-colors"
                            onClick={() => openDrawer(item.keyword)}
                          >
                            <ExternalLink className="h-4 w-4 text-foreground" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="text-xs">
                            <p className="font-medium text-white dark:text-black">View competitor analysis</p>
                            <p className="text-white/80 dark:text-black/80">See all companies ranking for "{item.keyword}"</p>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TooltipProvider>
      </div>
    </div>
  );
}
