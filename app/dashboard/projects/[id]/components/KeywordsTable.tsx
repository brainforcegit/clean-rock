"use client";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, TrendingDown } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import { UnifiedKeywordData } from "../logic/keywordDataTransformers";

interface KeywordsTableProps {
  data: UnifiedKeywordData[];
  showChangeColumn?: boolean;
  showAvgColumn?: boolean;
  maxRows?: number;
  className?: string;
}

export default function KeywordsTable({ 
  data,
  showChangeColumn = true, 
  showAvgColumn = true,
  maxRows,
  className = ""
}: KeywordsTableProps) {
  const { openDrawer } = useKeywordDrawerStore();
  
  const getChangeIndicator = (change: number) => {
    if (change > 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "text-emerald-500", text: `+${change}` };
    if (change < 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "text-rose-500", text: `${change}` };
    return { icon: null, color: "text-muted-foreground", text: "—" };
  };

  const getPositionChange = (current: number, previous?: number) => {
    if (!previous) return 0;
    return previous - current; // Positive means improvement (went up)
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
              <TableHead className="font-medium sticky left-0 bg-muted/30 z-10">Keyword</TableHead>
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
                  <TableCell className="font-medium sticky left-0 bg-background z-10">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => openDrawer(item.keyword)}
                          className="text-left hover:text-primary transition-colors cursor-pointer"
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
                  </TableCell>
                  
                  {showAvgColumn && (
                    <TableCell className="text-center">
                      {item.averageRanking ? (
                        <Badge variant="outline" className={`text-xs font-light ${getRankingColor(Math.round(item.averageRanking))}`}>
                          #{Math.round(item.averageRanking)}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  )}
                  
                  {showChangeColumn && (
                    <TableCell className="text-center">
                      {item.positionChange !== undefined && change ? (
                        <div className={`flex items-center justify-center gap-1 ${change.color}`}>
                          {change.icon}
                          <span className="text-xs font-light">{change.text}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  )}
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {item.rankings.chatgpt ? (
                        <Badge variant="outline" className={`text-xs font-light ${getRankingColor(item.rankings.chatgpt)}`}>
                          #{item.rankings.chatgpt}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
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
                        <Badge variant="outline" className={`text-xs font-light ${getRankingColor(item.rankings.perplexity)}`}>
                          #{item.rankings.perplexity}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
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
                        <Badge variant="outline" className={`text-xs font-light ${getRankingColor(item.rankings.claude)}`}>
                          #{item.rankings.claude}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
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
                        <Badge variant="outline" className={`text-xs font-light ${getRankingColor(item.rankings.gemini)}`}>
                          #{item.rankings.gemini}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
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