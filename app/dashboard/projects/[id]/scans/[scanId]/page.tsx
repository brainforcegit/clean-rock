"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Target, Hash } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";
import KeywordCompetitorAnalysisDrawer from "../../components/KeywordCompetitorAnalysisDrawer";
import KeywordsTable from "../../components/KeywordsTable";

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
      previousPositions: { chatgpt: 3, perplexity: 4, claude: 2, gemini: 3 }
    },
    {
      keyword: "enterprise software solutions",
      searchEngines: { chatgpt: 1, perplexity: 3, claude: 2, gemini: 2 },
      previousPositions: { chatgpt: 2, perplexity: 5, claude: 3, gemini: 4 }
    },
    {
      keyword: "business process automation",
      searchEngines: { chatgpt: 2, perplexity: 1, claude: 1, gemini: 1 },
      previousPositions: { chatgpt: 5, perplexity: 3, claude: 4, gemini: 2 }
    }
  ]
};

export default function ScanDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const scanId = params.scanId as string;
  const [scan] = useState(mockScanDetail);
  const { openDrawer } = useKeywordDrawerStore();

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
          onClick={() => router.back()}
          className="h-8 w-8 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-light">{scan.projectName} - Scan Results</h1>
          <p className="text-sm text-muted-foreground font-light">
            {scan.type} scan • {scan.status} • {formatDate(scan.startedAt)}
          </p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
          <KeywordsTable 
            scanResults={scan.results}
            showAvgColumn={false}
            showChangeColumn={false}
          />
        </CardContent>
      </Card>

      {/* Global Keyword Competitor Analysis Drawer */}
      <KeywordCompetitorAnalysisDrawer />
    </div>
  );
}