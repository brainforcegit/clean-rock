"use client";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, TrendingDown } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";

import { Keyword } from "./types";

interface ScanKeywordResult {
  keyword: string;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
  previousPositions?: {
    chatgpt?: number;
    perplexity?: number;
    claude?: number;
    gemini?: number;
  };
}

interface KeywordsTableProps {
  keywords?: Keyword[];
  scanResults?: ScanKeywordResult[];
  showChangeColumn?: boolean;
  showAvgColumn?: boolean;
  maxRows?: number;
  className?: string;
}

export default function KeywordsTable({ 
  keywords, 
  scanResults,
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

  // Determine which data to use
  const isUsingKeywords = keywords && keywords.length > 0;
  const isUsingScanResults = scanResults && scanResults.length > 0;
  
  if (!isUsingKeywords && !isUsingScanResults) {
    return <div>No data available</div>;
  }

  const displayedData = maxRows 
    ? (isUsingKeywords ? keywords!.slice(0, maxRows) : scanResults!.slice(0, maxRows))
    : (isUsingKeywords ? keywords! : scanResults!);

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
              const isKeyword = isUsingKeywords;
              const keyword = isKeyword ? (item as Keyword) : (item as ScanKeywordResult);
              const keywordName = isKeyword ? (item as Keyword).keyword : (item as ScanKeywordResult).keyword;
              
              // Calculate change for keywords or scan results
              const change = isKeyword 
                ? getChangeIndicator((item as Keyword).positionChange)
                : null;
              
              return (
                <TableRow key={isKeyword ? (item as Keyword).id : index} className={index % 2 === 0 ? "bg-muted/10" : ""}>
                  <TableCell className="font-medium sticky left-0 bg-background z-10">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => openDrawer(keywordName)}
                          className="text-left hover:text-primary transition-colors cursor-pointer"
                        >
                          {keywordName}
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
                      {isKeyword && (
                        <Badge 
                          variant="outline" 
                          className="text-xs font-light text-muted-foreground"
                        >
                          -
                        </Badge>
                      )}
                    </TableCell>
                  )}
                  
                  {showChangeColumn && (
                    <TableCell className="text-center">
                      {isKeyword && change && (
                        <div className={`flex items-center justify-center gap-1 ${change.color}`}>
                          {change.icon}
                          <span className="text-xs font-light">{change.text}</span>
                        </div>
                      )}
                    </TableCell>
                  )}
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${keyword.searchEngines.chatgpt === 999 ? 'text-muted-foreground' : getRankingColor(keyword.searchEngines.chatgpt)}`}
                      >
                        {keyword.searchEngines.chatgpt === 999 ? '-' : `#${keyword.searchEngines.chatgpt}`}
                      </Badge>
                      {!isKeyword && (item as ScanKeywordResult).previousPositions?.chatgpt && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(keyword.searchEngines.chatgpt, (item as ScanKeywordResult).previousPositions!.chatgpt)).color}`}>
                          {getChangeIndicator(getPositionChange(keyword.searchEngines.chatgpt, (item as ScanKeywordResult).previousPositions!.chatgpt)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${keyword.searchEngines.perplexity === 999 ? 'text-muted-foreground' : getRankingColor(keyword.searchEngines.perplexity)}`}
                      >
                        {keyword.searchEngines.perplexity === 999 ? '-' : `#${keyword.searchEngines.perplexity}`}
                      </Badge>
                      {!isKeyword && (item as ScanKeywordResult).previousPositions?.perplexity && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(keyword.searchEngines.perplexity, (item as ScanKeywordResult).previousPositions!.perplexity)).color}`}>
                          {getChangeIndicator(getPositionChange(keyword.searchEngines.perplexity, (item as ScanKeywordResult).previousPositions!.perplexity)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${keyword.searchEngines.claude === 999 ? 'text-muted-foreground' : getRankingColor(keyword.searchEngines.claude)}`}
                      >
                        {keyword.searchEngines.claude === 999 ? '-' : `#${keyword.searchEngines.claude}`}
                      </Badge>
                      {!isKeyword && (item as ScanKeywordResult).previousPositions?.claude && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(keyword.searchEngines.claude, (item as ScanKeywordResult).previousPositions!.claude)).color}`}>
                          {getChangeIndicator(getPositionChange(keyword.searchEngines.claude, (item as ScanKeywordResult).previousPositions!.claude)).text}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${keyword.searchEngines.gemini === 999 ? 'text-muted-foreground' : getRankingColor(keyword.searchEngines.gemini)}`}
                      >
                        {keyword.searchEngines.gemini === 999 ? '-' : `#${keyword.searchEngines.gemini}`}
                      </Badge>
                      {!isKeyword && (item as ScanKeywordResult).previousPositions?.gemini && (
                        <span className={`text-xs ${getChangeIndicator(getPositionChange(keyword.searchEngines.gemini, (item as ScanKeywordResult).previousPositions!.gemini)).color}`}>
                          {getChangeIndicator(getPositionChange(keyword.searchEngines.gemini, (item as ScanKeywordResult).previousPositions!.gemini)).text}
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