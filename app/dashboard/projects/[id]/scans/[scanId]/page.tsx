"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowLeft, Clock, Target, Hash } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";

interface ScanDetail {
  id: string;
  projectId: string;
  projectName: string;
  type: "one-time" | "recurring";
  status: "completed" | "running" | "failed";
  keywordsScanned: number;
  startedAt: string;
  completedAt?: string;
  avgRanking: number;
  results: {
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
  }[];
}

const mockScanDetail: ScanDetail = {
  id: "scan_1",
  projectId: "1",
  projectName: "TechCorp",
  type: "recurring",
  status: "completed",
  keywordsScanned: 45,
  startedAt: "2024-01-20 09:00",
  completedAt: "2024-01-20 09:15",
  avgRanking: 1.4,
  results: [
    {
      keyword: "AI automation tools",
      searchEngines: { chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
      previousPositions: { chatgpt: 3, perplexity: 3, claude: 2, gemini: 2 }
    },
    {
      keyword: "enterprise software solutions",
      searchEngines: { chatgpt: 1, perplexity: 3, claude: 2, gemini: 2 },
      previousPositions: { chatgpt: 2, perplexity: 4, claude: 3, gemini: 3 }
    },
    {
      keyword: "business process automation",
      searchEngines: { chatgpt: 2, perplexity: 1, claude: 1, gemini: 1 },
      previousPositions: { chatgpt: 5, perplexity: 2, claude: 3, gemini: 4 }
    },
  ]
};

// Mock data for keyword competitors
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

export default function ScanDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const scanId = params.scanId as string;
  const [scan] = useState(mockScanDetail);
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);

  const getPositionChange = (current: number, previous?: number) => {
    if (!previous) return 0;
    return previous - current; // Positive means improvement (went up)
  };

  const getPositionChangeColor = (change: number) => {
    if (change > 0) return "text-emerald-500";
    if (change < 0) return "text-rose-500";
    return "text-muted-foreground";
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => router.push(`/dashboard/projects/${projectId}`)}
          className="h-8 w-8 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-light">Scan Details</h1>
          <p className="text-sm text-muted-foreground font-light">
            {scan.projectName} • {formatDate(scan.startedAt)}
          </p>
        </div>
      </div>

      {/* Scan Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Status</p>
              <Badge 
                variant="outline" 
                className={`text-sm font-light mt-1 ${
                  scan.status === "completed" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                  scan.status === "running" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                  "bg-rose-500/10 text-rose-400 border-rose-500/20"
                }`}
              >
                {scan.status}
              </Badge>
            </div>
            <Target className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords Scanned</p>
              <p className="text-lg font-light mt-1">{scan.keywordsScanned}</p>
            </div>
            <Hash className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Duration</p>
              <p className="text-lg font-light mt-1">15 min</p>
            </div>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
              <Badge 
                variant="outline" 
                className={`text-sm font-light mt-1 ${getRankingColor(scan.avgRanking)}`}
              >
                #{scan.avgRanking}
              </Badge>
            </div>
            <Target className="h-4 w-4 text-muted-foreground" />
          </div>
        </Card>
      </div>

      {/* Detailed Results */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
          <p className="text-sm text-muted-foreground font-light">
            Detailed results for each keyword across all AI search engines
          </p>
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-light">Keyword</TableHead>
                  <TableHead className="font-light text-center">ChatGPT</TableHead>
                  <TableHead className="font-light text-center">Perplexity</TableHead>
                  <TableHead className="font-light text-center">Claude</TableHead>
                  <TableHead className="font-light text-center">Gemini</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scan.results.map((result, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-light">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => setSelectedKeyword(result.keyword)}
                            className="text-left hover:text-primary transition-colors cursor-pointer"
                          >
                            {result.keyword}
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
                  
                  {/* ChatGPT */}
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${getRankingColor(result.searchEngines.chatgpt)}`}
                      >
                        #{result.searchEngines.chatgpt}
                      </Badge>
                      {result.previousPositions?.chatgpt && (
                        <span className={`text-xs font-light ${
                          getPositionChangeColor(getPositionChange(result.searchEngines.chatgpt, result.previousPositions.chatgpt))
                        }`}>
                          {getPositionChange(result.searchEngines.chatgpt, result.previousPositions.chatgpt) > 0 ? '+' : ''}
                          {getPositionChange(result.searchEngines.chatgpt, result.previousPositions.chatgpt)}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Perplexity */}
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${getRankingColor(result.searchEngines.perplexity)}`}
                      >
                        #{result.searchEngines.perplexity}
                      </Badge>
                      {result.previousPositions?.perplexity && (
                        <span className={`text-xs font-light ${
                          getPositionChangeColor(getPositionChange(result.searchEngines.perplexity, result.previousPositions.perplexity))
                        }`}>
                          {getPositionChange(result.searchEngines.perplexity, result.previousPositions.perplexity) > 0 ? '+' : ''}
                          {getPositionChange(result.searchEngines.perplexity, result.previousPositions.perplexity)}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Claude */}
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${getRankingColor(result.searchEngines.claude)}`}
                      >
                        #{result.searchEngines.claude}
                      </Badge>
                      {result.previousPositions?.claude && (
                        <span className={`text-xs font-light ${
                          getPositionChangeColor(getPositionChange(result.searchEngines.claude, result.previousPositions.claude))
                        }`}>
                          {getPositionChange(result.searchEngines.claude, result.previousPositions.claude) > 0 ? '+' : ''}
                          {getPositionChange(result.searchEngines.claude, result.previousPositions.claude)}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Gemini */}
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${getRankingColor(result.searchEngines.gemini)}`}
                      >
                        #{result.searchEngines.gemini}
                      </Badge>
                      {result.previousPositions?.gemini && (
                        <span className={`text-xs font-light ${
                          getPositionChangeColor(getPositionChange(result.searchEngines.gemini, result.previousPositions.gemini))
                        }`}>
                          {getPositionChange(result.searchEngines.gemini, result.previousPositions.gemini) > 0 ? '+' : ''}
                          {getPositionChange(result.searchEngines.gemini, result.previousPositions.gemini)}
                        </span>
                      )}
                    </div>
                  </TableCell>

                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TooltipProvider>
        </CardContent>
      </Card>

      {/* Keyword Competitors Drawer */}
      <Sheet open={!!selectedKeyword} onOpenChange={() => setSelectedKeyword(null)}>
        <SheetContent className="w-[50vw] px-10 sm:max-w-none">
          <SheetHeader className="px-0">
            <SheetTitle className="px-0 text-lg font-light">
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