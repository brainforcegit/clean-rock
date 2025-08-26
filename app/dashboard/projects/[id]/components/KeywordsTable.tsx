"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, TrendingDown, BarChart3, X, AlertCircle, HelpCircle } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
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
  };
  previousRankings?: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
  };
  searchEngines: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
  };
  // Raw rankings data for tooltips when brand not found
  rawRankings?: {
    chatgpt?: string[];
    perplexity?: string[];
    claude?: string[];
    gemini?: string[];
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
}

export default function KeywordsTable({
  data,
  showChangeColumn = true,
  showAvgColumn = true,
  maxRows,
  className = "",
  isShareMode = false
}: KeywordsTableProps) {
  const { openDrawer } = useKeywordDrawerStore();
  
  const getChangeIndicator = (change: number) => {
    // In ranking context: negative change = improvement (lower rank number is better)  
    // But for display, we want to show positive numbers as good and negative as bad
    if (change < 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "status-positive", text: `${Math.abs(change)}` }; // Improvement - show as positive
    if (change > 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "status-negative", text: `+${change}` }; // Decline
    return { icon: <X className="h-3 w-3" />, color: "text-muted-foreground", text: "" };
  };

  const getPositionChange = (current: number, previous?: number) => {
    if (!previous) return 0;
    return current - previous; // Positive means decline (rank got worse), negative means improvement (rank got better)
  };

  if (!data || data.length === 0) {
    return <div>No data available</div>;
  }

  const displayedData = maxRows ? data.slice(0, maxRows) : data;

  return (
    <div className={`overflow-x-auto ${className}`}>
      <TooltipProvider>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-medium">Keyword</TableHead>
              {showAvgColumn && (
                <TableHead className="font-medium text-center">Avg</TableHead>
              )}
              {showChangeColumn && (
                <TableHead className="font-medium text-center">Change</TableHead>
              )}
              <TableHead className="font-medium text-center">ChatGPT</TableHead>
              <TableHead className="font-medium text-center">Perplexity</TableHead>
              <TableHead className="font-medium text-center">Claude</TableHead>
              <TableHead className="font-medium text-center">Gemini</TableHead>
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
                      <KeywordHistoricalChart keyword={item.keyword} />
                    </div>
                  </TableCell>
                  
                  {showAvgColumn && (
                    <TableCell className="text-center">
                      {item.averageRanking ? (
                        <span className={`text-xs font-normal ${getRankingColor(Math.round(item.averageRanking))}`}>
                          #{Math.round(item.averageRanking)}
                        </span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/60" />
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
                      {item.positionChange !== undefined && change ? (
                        <div className={`flex items-center justify-center gap-1 ${change.color}`}>
                          {change.icon}
                          <span className="text-xs font-normal">{change.text}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <X className="h-3 w-3 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                  )}
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.chatgpt ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.chatgpt)}`}>
                          #{item.rankings.chatgpt}
                        </span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/60" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-primary-foreground">Brand not found in ChatGPT results</p>
                              {item.rawRankings?.chatgpt && item.rawRankings.chatgpt.length > 0 && (
                                <div>
                                  <p className="text-primary-foreground/80 mb-1">ChatGPT rankings for "{item.keyword}":</p>
                                  <ol className="list-decimal list-inside space-y-0.5 text-primary-foreground/70 text-[10px]">
                                    {item.rawRankings.chatgpt.slice(0, 5).map((company, idx) => (
                                      <li key={idx} className="truncate">{company}</li>
                                    ))}
                                    {item.rawRankings.chatgpt.length > 5 && (
                                      <li className="text-primary-foreground/50">...and {item.rawRankings.chatgpt.length - 5} more</li>
                                    )}
                                  </ol>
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
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.perplexity)}`}>
                          #{item.rankings.perplexity}
                        </span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/60" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-primary-foreground">Brand not found in Perplexity results</p>
                              {item.rawRankings?.perplexity && item.rawRankings.perplexity.length > 0 && (
                                <div>
                                  <p className="text-primary-foreground/80 mb-1">Perplexity rankings for "{item.keyword}":</p>
                                  <ol className="list-decimal list-inside space-y-0.5 text-primary-foreground/70 text-[10px]">
                                    {item.rawRankings.perplexity.slice(0, 5).map((company, idx) => (
                                      <li key={idx} className="truncate">{company}</li>
                                    ))}
                                    {item.rawRankings.perplexity.length > 5 && (
                                      <li className="text-primary-foreground/50">...and {item.rawRankings.perplexity.length - 5} more</li>
                                    )}
                                  </ol>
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
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.claude)}`}>
                          #{item.rankings.claude}
                        </span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/60" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-primary-foreground">Brand not found in Claude results</p>
                              {item.rawRankings?.claude && item.rawRankings.claude.length > 0 && (
                                <div>
                                  <p className="text-primary-foreground/80 mb-1">Claude rankings for "{item.keyword}":</p>
                                  <ol className="list-decimal list-inside space-y-0.5 text-primary-foreground/70 text-[10px]">
                                    {item.rawRankings.claude.slice(0, 5).map((company, idx) => (
                                      <li key={idx} className="truncate">{company}</li>
                                    ))}
                                    {item.rawRankings.claude.length > 5 && (
                                      <li className="text-primary-foreground/50">...and {item.rawRankings.claude.length - 5} more</li>
                                    )}
                                  </ol>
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
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.gemini)}`}>
                          #{item.rankings.gemini}
                        </span>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-center cursor-help">
                              <X className="h-3 w-3 text-muted-foreground/60" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <div className="text-xs space-y-2">
                              <p className="font-medium text-primary-foreground">Brand not found in Gemini results</p>
                              {item.rawRankings?.gemini && item.rawRankings.gemini.length > 0 && (
                                <div>
                                  <p className="text-primary-foreground/80 mb-1">Gemini rankings for "{item.keyword}":</p>
                                  <ol className="list-decimal list-inside space-y-0.5 text-primary-foreground/70 text-[10px]">
                                    {item.rawRankings.gemini.slice(0, 5).map((company, idx) => (
                                      <li key={idx} className="truncate">{company}</li>
                                    ))}
                                    {item.rawRankings.gemini.length > 5 && (
                                      <li className="text-primary-foreground/50">...and {item.rawRankings.gemini.length - 5} more</li>
                                    )}
                                  </ol>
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
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TooltipProvider>
    </div>
  );
}
