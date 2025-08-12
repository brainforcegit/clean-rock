"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  Globe, 
  TrendingUp, 
  TrendingDown, 
  ScanLine, 
  Hash,
  Calendar,
  Plus,
  ExternalLink,
  Play
} from "lucide-react";

interface BrandDetails {
  id: string;
  name: string;
  website: string;
  logo?: string;
  description: string;
  keywordsCount: number;
  avgRanking: number;
  lastScan: string;
  rankingChange: number;
  status: "active" | "paused" | "scanning";
  createdAt: string;
}

interface Keyword {
  id: string;
  keyword: string;
  currentRanking: number;
  previousRanking?: number;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
  lastUpdated: string;
}

interface Scan {
  id: string;
  type: "one-time" | "recurring";
  status: "completed" | "running" | "failed";
  keywordsScanned: number;
  startedAt: string;
  completedAt?: string;
  avgRanking: number;
}

const dummyBrand: BrandDetails = {
  id: "1",
  name: "TechCorp",
  website: "techcorp.com",
  description: "Leading technology company specializing in AI automation tools and enterprise software solutions.",
  keywordsCount: 45,
  avgRanking: 2.3,
  lastScan: "2 hours ago",
  rankingChange: 0.2,
  status: "active",
  createdAt: "2024-01-15"
};

const dummyKeywords: Keyword[] = [
  {
    id: "1",
    keyword: "AI automation tools",
    currentRanking: 1,
    previousRanking: 2,
    searchEngines: { chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "2",
    keyword: "enterprise software solutions",
    currentRanking: 3,
    previousRanking: 3,
    searchEngines: { chatgpt: 3, perplexity: 4, claude: 2, gemini: 3 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "3",
    keyword: "business process automation",
    currentRanking: 2,
    previousRanking: 4,
    searchEngines: { chatgpt: 2, perplexity: 1, claude: 3, gemini: 2 },
    lastUpdated: "2 hours ago"
  }
];

const dummyScans: Scan[] = [
  {
    id: "1",
    type: "recurring",
    status: "completed",
    keywordsScanned: 45,
    startedAt: "2024-01-20 09:00",
    completedAt: "2024-01-20 09:15",
    avgRanking: 2.3
  },
  {
    id: "2",
    type: "one-time",
    status: "completed",
    keywordsScanned: 45,
    startedAt: "2024-01-19 14:30",
    completedAt: "2024-01-19 14:45",
    avgRanking: 2.5
  }
];

export default function BrandDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [brand] = useState(dummyBrand);
  const [keywords] = useState(dummyKeywords);
  const [scans] = useState(dummyScans);

  const getRankingTrend = (current: number, previous?: number) => {
    if (!previous) return null;
    if (current < previous) return "up";
    if (current > previous) return "down";
    return "same";
  };

  const getSearchEngineColor = (engine: string) => {
    switch (engine) {
      case "chatgpt": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "perplexity": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "claude": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "gemini": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => router.back()}
          className="h-8 w-8 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={brand.logo} alt={brand.name} />
              <AvatarFallback className="text-sm font-light bg-primary/10 text-primary">
                {brand.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-light">{brand.name}</h1>
              <div className="flex items-center gap-2 text-sm text-muted-foreground font-light">
                <Globe className="h-4 w-4" />
                <a href={`https://${brand.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                  {brand.website}
                </a>
                <ExternalLink className="h-3 w-3" />
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-9 text-sm font-light">
            <ScanLine className="h-4 w-4 mr-2" />
            Schedule Scan
          </Button>
          <Button variant="accent" className="h-9 text-sm font-light">
            <Play className="h-4 w-4 mr-2" />
            Run Scan Now
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
                <p className="text-2xl font-light">{brand.keywordsCount}</p>
              </div>
              <Hash className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
                <p className="text-2xl font-light">{brand.avgRanking}</p>
              </div>
              <div className="flex items-center gap-1">
                {brand.rankingChange > 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : brand.rankingChange < 0 ? (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                ) : null}
                <span className={`text-sm font-light ${
                  brand.rankingChange > 0 ? 'text-green-600' : 
                  brand.rankingChange < 0 ? 'text-red-600' : 
                  'text-muted-foreground'
                }`}>
                  {brand.rankingChange > 0 ? '+' : ''}{brand.rankingChange}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Last Scan</p>
                <p className="text-2xl font-light">{brand.lastScan}</p>
              </div>
              <ScanLine className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Status</p>
                <Badge variant="outline" className="text-xs font-light bg-green-500/10 text-green-600 border-green-500/20">
                  {brand.status}
                </Badge>
              </div>
              <Calendar className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="keywords" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="keywords" className="text-sm font-light">Keywords & Rankings</TabsTrigger>
          <TabsTrigger value="scans" className="text-sm font-light">Scans History</TabsTrigger>
          <TabsTrigger value="analytics" className="text-sm font-light">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="keywords">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
                <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                  <Plus className="h-3 w-3 mr-1" />
                  Add Keywords
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-light">Keyword</TableHead>
                    <TableHead className="font-light">Avg Ranking</TableHead>
                    <TableHead className="font-light">Trend</TableHead>
                    <TableHead className="font-light">Search Engines</TableHead>
                    <TableHead className="font-light">Last Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {keywords.map((keyword) => {
                    const trend = getRankingTrend(keyword.currentRanking, keyword.previousRanking);
                    return (
                      <TableRow key={keyword.id}>
                        <TableCell className="font-light">{keyword.keyword}</TableCell>
                        <TableCell className="font-light">#{keyword.currentRanking}</TableCell>
                        <TableCell>
                          {trend === "up" && <TrendingUp className="h-4 w-4 text-green-600" />}
                          {trend === "down" && <TrendingDown className="h-4 w-4 text-red-600" />}
                          {trend === "same" && <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {Object.entries(keyword.searchEngines).map(([engine, ranking]) => (
                              <Badge 
                                key={engine} 
                                variant="outline" 
                                className={`text-xs font-light ${getSearchEngineColor(engine)}`}
                              >
                                {engine}: #{ranking}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground font-light">{keyword.lastUpdated}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scans">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Scan History</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-light">Type</TableHead>
                    <TableHead className="font-light">Status</TableHead>
                    <TableHead className="font-light">Keywords</TableHead>
                    <TableHead className="font-light">Avg Ranking</TableHead>
                    <TableHead className="font-light">Started</TableHead>
                    <TableHead className="font-light">Duration</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scans.map((scan) => (
                    <TableRow key={scan.id}>
                      <TableCell>
                        <Badge variant="outline" className="text-xs font-light">
                          {scan.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${
                            scan.status === "completed" ? "bg-green-500/10 text-green-600 border-green-500/20" :
                            scan.status === "running" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                            "bg-red-500/10 text-red-600 border-red-500/20"
                          }`}
                        >
                          {scan.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-light">{scan.keywordsScanned}</TableCell>
                      <TableCell className="font-light">{scan.avgRanking}</TableCell>
                      <TableCell className="text-muted-foreground font-light">{scan.startedAt}</TableCell>
                      <TableCell className="text-muted-foreground font-light">
                        {scan.completedAt ? "15 min" : "Running..."}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-light">Ranking Distribution</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-light">Position 1-3</span>
                    <span className="font-light">67% (30 keywords)</span>
                  </div>
                  <Progress value={67} className="h-2" />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-light">Position 4-10</span>
                    <span className="font-light">24% (11 keywords)</span>
                  </div>
                  <Progress value={24} className="h-2" />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-light">Position 11+</span>
                    <span className="font-light">9% (4 keywords)</span>
                  </div>
                  <Progress value={9} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-light">Search Engine Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries({
                  chatgpt: { avg: 2.1, count: 45 },
                  perplexity: { avg: 2.8, count: 45 },
                  claude: { avg: 2.0, count: 45 },
                  gemini: { avg: 2.3, count: 45 }
                }).map(([engine, data]) => (
                  <div key={engine} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                    <div className="flex items-center gap-3">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light capitalize ${getSearchEngineColor(engine)}`}
                      >
                        {engine}
                      </Badge>
                      <span className="text-sm font-light">{data.count} keywords</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-light">Avg: #{data.avg}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}