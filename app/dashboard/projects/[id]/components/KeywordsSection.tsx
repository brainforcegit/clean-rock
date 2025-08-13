"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, Filter, TrendingUp, TrendingDown } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";

import { Keyword } from "./types";

interface KeywordsSectionProps {
  keywords: Keyword[];
  timeFilter: string;
  setTimeFilter: (value: string) => void;
}

// Mock data for keyword competitors (same as scan detail)
const mockKeywordCompetitors = {
  "AI automation tools": [
    { company: "TechCorp", avgRanking: 1.2, chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
    { company: "AutomateAI", avgRanking: 2.8, chatgpt: 3, perplexity: 2, claude: 3, gemini: 3 },
    { company: "FlowTech", avgRanking: 4.1, chatgpt: 4, perplexity: 5, claude: 4, gemini: 3 },
    { company: "SmartSys", avgRanking: 5.2, chatgpt: 6, perplexity: 4, claude: 5, gemini: 6 },
  ],
  "enterprise software solutions": [
    { company: "TechCorp", avgRanking: 2.0, chatgpt: 1, perplexity: 3, claude: 2, gemini: 2 },
    { company: "EnterprisePro", avgRanking: 1.5, chatgpt: 2, perplexity: 1, claude: 1, gemini: 2 },
    { company: "BusinessFlow", avgRanking: 3.2, chatgpt: 3, perplexity: 4, claude: 3, gemini: 3 },
  ],
};

export default function KeywordsSection({ keywords, timeFilter, setTimeFilter }: KeywordsSectionProps) {
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);
  
  const getChangeIndicator = (change: number) => {
    if (change > 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "text-emerald-500", text: `+${change}` };
    if (change < 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "text-rose-500", text: `${change}` };
    return { icon: null, color: "text-muted-foreground", text: "—" };
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
            <div className="flex gap-2">
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                  <SelectItem value="1y">Last year</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                <Filter className="h-3 w-3 mr-1" />
                Filter
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                <Plus className="h-3 w-3 mr-1" />
                Add Keywords
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <TooltipProvider>
              <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="font-medium sticky left-0 bg-muted/30 z-10">Keyword</TableHead>
                  <TableHead className="font-medium text-center">Avg</TableHead>
                  <TableHead className="font-medium text-center">Change</TableHead>
                  <TableHead className="font-medium text-center">ChatGPT</TableHead>
                  <TableHead className="font-medium text-center">Perplexity</TableHead>
                  <TableHead className="font-medium text-center">Claude</TableHead>
                  <TableHead className="font-medium text-center">Gemini</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keywords.map((keyword, index) => {
                  const change = getChangeIndicator(keyword.positionChange);
                  return (
                    <TableRow key={keyword.id} className={index % 2 === 0 ? "bg-muted/10" : ""}>
                      <TableCell className="font-medium sticky left-0 bg-background z-10">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => setSelectedKeyword(keyword.keyword)}
                              className="text-left hover:text-primary transition-colors cursor-pointer"
                            >
                              {keyword.keyword}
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
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(keyword.currentRanking)}`}
                        >
                          #{keyword.currentRanking}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className={`flex items-center justify-center gap-1 ${change.color}`}>
                          {change.icon}
                          <span className="text-xs font-light">{change.text}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(keyword.searchEngines.chatgpt)}`}
                        >
                          #{keyword.searchEngines.chatgpt}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(keyword.searchEngines.perplexity)}`}
                        >
                          #{keyword.searchEngines.perplexity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(keyword.searchEngines.claude)}`}
                        >
                          #{keyword.searchEngines.claude}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(keyword.searchEngines.gemini)}`}
                        >
                          #{keyword.searchEngines.gemini}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TooltipProvider>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-light">Top Performing Keywords</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {keywords
            .sort((a, b) => a.currentRanking - b.currentRanking)
            .slice(0, 5)
            .map((keyword, index) => (
              <div key={keyword.id} className="flex items-center justify-between p-2.5 bg-muted/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge 
                    variant="outline" 
                    className={`text-xs font-light ${
                      index === 0 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      index === 1 ? 'bg-slate-500/10 text-slate-400 border-slate-500/20' :
                      index === 2 ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                      getRankingColor(keyword.currentRanking)
                    }`}
                  >
                    #{keyword.currentRanking}
                  </Badge>
                  <p className="text-sm font-light">{keyword.keyword}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {getChangeIndicator(keyword.positionChange).icon}
                  <span>{getChangeIndicator(keyword.positionChange).text}</span>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>

      {/* Keyword Competitors Drawer */}
      <Sheet open={!!selectedKeyword} onOpenChange={() => setSelectedKeyword(null)}>
        <SheetContent className="w-[50vw] sm:max-w-none px-10">
          <SheetHeader className="px-0">
            <SheetTitle className="text-lg font-light">
              Companies ranking for "{selectedKeyword}"
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            {selectedKeyword && mockKeywordCompetitors[selectedKeyword as keyof typeof mockKeywordCompetitors] && (
              <>
                <div className="text-sm text-muted-foreground font-light">
                  Average rankings across all AI search engines
                </div>
                <div className="space-y-3">
                  {mockKeywordCompetitors[selectedKeyword as keyof typeof mockKeywordCompetitors].map((competitor, idx) => (
                    <Card key={idx} className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-primary">
                              {competitor.company.slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{competitor.company}</p>
                            <p className="text-xs text-muted-foreground">
                              Avg. Ranking: #{competitor.avgRanking}
                            </p>
                          </div>
                        </div>
                        <Badge 
                          variant="outline" 
                          className={`${getRankingColor(competitor.avgRanking)}`}
                        >
                          #{competitor.avgRanking}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-3 text-xs">
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">ChatGPT</p>
                          <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.chatgpt)}`}>
                            #{competitor.chatgpt}
                          </Badge>
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">Perplexity</p>
                          <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.perplexity)}`}>
                            #{competitor.perplexity}
                          </Badge>
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">Claude</p>
                          <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.claude)}`}>
                            #{competitor.claude}
                          </Badge>
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground mb-2 font-light">Gemini</p>
                          <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.gemini)}`}>
                            #{competitor.gemini}
                          </Badge>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}