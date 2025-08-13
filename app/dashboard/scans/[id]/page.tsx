"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, 
  ScanLine, 
  Building2, 
  Hash,
  Calendar,
  Clock,
  Play,
  Pause,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  Timer,
  Globe,
  ExternalLink,
  Users,
  Briefcase,
  Target
} from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";

interface ScanDetails {
  id: string;
  type: "one-time" | "recurring" | "keyword-scan" | "brand-scan";
  status: "completed" | "running" | "failed" | "scheduled" | "paused";
  brand?: {
    id: string;
    name: string;
    logo?: string;
    website: string;
    description: string;
    keywordsCount: number;
    avgRanking: number;
    status: "active" | "paused" | "scanning";
    createdAt: string;
    competitors?: string[];
    industry?: string;
    targetAudience?: string;
  };
  keyword?: string;
  keywordsScanned: number;
  totalKeywords: number;
  avgRanking?: number;
  previousAvgRanking?: number;
  startedAt: string;
  completedAt?: string;
  duration: string;
  nextRun?: string;
  progress: number;
}

interface KeywordResult {
  id: string;
  keyword: string;
  currentRanking: number;
  previousRanking?: number;
  positionChange: number;
  chatgpt: number;
  perplexity: number;
  claude: number;
  gemini: number;
  lastUpdated: string;
}

const dummyScan: ScanDetails = {
  id: "1",
  type: "brand-scan",
  status: "completed",
  brand: {
    id: "1",
    name: "TechCorp",
    website: "techcorp.com",
    description: "Leading technology company specializing in AI automation tools and enterprise software solutions.",
    keywordsCount: 45,
    avgRanking: 1.4,
    status: "active",
    createdAt: "2024-01-15",
    competitors: ["AutomateCorp", "SmartSoft", "TechFlow", "AIVentures"],
    industry: "Enterprise Software & AI",
    targetAudience: "B2B Enterprise & SMB"
  },
  keywordsScanned: 45,
  totalKeywords: 45,
  avgRanking: 2.3,
  previousAvgRanking: 2.8,
  startedAt: "2024-01-20 09:00",
  completedAt: "2024-01-20 09:15",
  duration: "15 minutes",
  progress: 100
};

const dummyResults: KeywordResult[] = [
  {
    id: "1",
    keyword: "AI automation tools",
    currentRanking: 1,
    previousRanking: 2,
    positionChange: 1,
    chatgpt: 1,
    perplexity: 2,
    claude: 1,
    gemini: 1,
    lastUpdated: "2024-01-20 09:15"
  },
  {
    id: "2",
    keyword: "enterprise software solutions",
    currentRanking: 3,
    previousRanking: 3,
    positionChange: 0,
    chatgpt: 3,
    perplexity: 4,
    claude: 2,
    gemini: 3,
    lastUpdated: "2024-01-20 09:15"
  },
  {
    id: "3",
    keyword: "business process automation",
    currentRanking: 2,
    previousRanking: 4,
    positionChange: 2,
    chatgpt: 2,
    perplexity: 1,
    claude: 3,
    gemini: 2,
    lastUpdated: "2024-01-20 09:15"
  },
  {
    id: "4",
    keyword: "machine learning platform",
    currentRanking: 4,
    previousRanking: 3,
    positionChange: -1,
    chatgpt: 5,
    perplexity: 3,
    claude: 4,
    gemini: 4,
    lastUpdated: "2024-01-20 09:15"
  },
  {
    id: "5",
    keyword: "data analytics software",
    currentRanking: 1,
    previousRanking: 5,
    positionChange: 4,
    chatgpt: 1,
    perplexity: 2,
    claude: 1,
    gemini: 1,
    lastUpdated: "2024-01-20 09:15"
  }
];

export default function ScanDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [scan] = useState(dummyScan);
  const [results] = useState(dummyResults);

  const getStatusIcon = (status: ScanDetails["status"]) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "running": return <Timer className="h-5 w-5 text-blue-600" />;
      case "failed": return <AlertCircle className="h-5 w-5 text-red-600" />;
      case "scheduled": return <Calendar className="h-5 w-5 text-yellow-600" />;
      case "paused": return <Pause className="h-5 w-5 text-orange-600" />;
      default: return <ScanLine className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: ScanDetails["status"]) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "running": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "scheduled": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "paused": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };


  const getChangeIndicator = (change: number) => {
    if (change > 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "text-green-600", text: `+${change}` };
    if (change < 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "text-red-600", text: `${change}` };
    return { icon: null, color: "text-muted-foreground", text: "—" };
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
          <div className="flex items-center gap-3">
            {getStatusIcon(scan.status)}
            <div>
              <h1 className="text-2xl font-light">
                {scan.type === "brand-scan" ? `${scan.brand?.name} Brand Scan` : 
                 scan.type === "keyword-scan" ? `${scan.keyword} Keyword Scan` :
                 `${scan.brand?.name} ${scan.type === "recurring" ? "Recurring" : "One-time"} Scan`}
              </h1>
              <div className="flex items-center gap-2">
                <Badge 
                  variant="outline" 
                  className={`text-xs font-light ${getStatusColor(scan.status)}`}
                >
                  {scan.status}
                </Badge>
                <span className="text-sm text-muted-foreground font-light">
                  Scan ID: {scan.id}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {scan.status === "running" && (
            <Button variant="outline" className="h-9 text-sm font-light">
              <Pause className="h-4 w-4 mr-2" />
              Pause
            </Button>
          )}
          {scan.status === "completed" && (
            <Button variant="outline" className="h-9 text-sm font-light">
              <RotateCcw className="h-4 w-4 mr-2" />
              Rerun
            </Button>
          )}
          <Button variant="accent" className="h-9 text-sm font-light">
            <Play className="h-4 w-4 mr-2" />
            Run New Scan
          </Button>
        </div>
      </div>

      {/* Scan Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Progress</p>
                <p className="text-2xl font-light">{scan.progress}%</p>
              </div>
              <div className="w-12 h-12">
                <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-muted stroke-current"
                    fill="none"
                    strokeWidth="3"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-primary stroke-current"
                    fill="none"
                    strokeWidth="3"
                    strokeDasharray={`${scan.progress}, 100`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
                <p className="text-2xl font-light">{scan.keywordsScanned}/{scan.totalKeywords}</p>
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
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-light">{scan.avgRanking}</p>
                  {scan.previousAvgRanking && (
                    <div className="flex items-center gap-1">
                      {scan.avgRanking! < scan.previousAvgRanking ? (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      ) : scan.avgRanking! > scan.previousAvgRanking ? (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                      ) : null}
                      <span className="text-xs text-muted-foreground font-light">
                        {scan.previousAvgRanking}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Duration</p>
                <p className="text-2xl font-light">{scan.duration}</p>
              </div>
              <Clock className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Started</p>
                <p className="text-sm font-light">{scan.startedAt}</p>
                {scan.completedAt && (
                  <p className="text-xs text-muted-foreground font-light">
                    Completed: {scan.completedAt}
                  </p>
                )}
              </div>
              <Calendar className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Brand/Target Info */}
      {scan.brand && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Scan Target Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Brand Header */}
            <div className="flex items-start gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={scan.brand.logo} alt={scan.brand.name} />
                <AvatarFallback className="text-lg font-light bg-primary/10 text-primary">
                  {scan.brand.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <Link 
                  href={`/dashboard/brands/${scan.brand.id}`}
                  className="text-xl font-light hover:text-primary"
                >
                  {scan.brand.name}
                </Link>
                <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground font-light">
                  <Globe className="h-4 w-4" />
                  <a href={`https://${scan.brand.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                    {scan.brand.website}
                  </a>
                  <ExternalLink className="h-3 w-3" />
                </div>
                <p className="text-sm text-muted-foreground font-light mt-2 max-w-2xl">
                  {scan.brand.description}
                </p>
              </div>
              <div className="flex gap-2">
                <Button asChild variant="outline" className="h-9 text-sm font-light">
                  <Link href={`/dashboard/brands/${scan.brand.id}`}>
                    View Brand Details
                  </Link>
                </Button>
              </div>
            </div>

            {/* Brand Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <Hash className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
                  <p className="text-lg font-light">{scan.brand.keywordsCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <TrendingUp className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
                  <p className="text-lg font-light">{scan.brand.avgRanking}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Status</p>
                  <Badge variant="outline" className="text-xs font-light bg-green-500/10 text-green-600 border-green-500/20">
                    {scan.brand.status}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Created</p>
                  <p className="text-sm font-light">{scan.brand.createdAt}</p>
                </div>
              </div>
            </div>

            {/* Additional Brand Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {scan.brand.industry && (
                <div className="flex items-start gap-3 p-4 rounded-lg border">
                  <Briefcase className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium mb-1">Industry</p>
                    <p className="text-sm text-muted-foreground font-light">{scan.brand.industry}</p>
                  </div>
                </div>
              )}
              {scan.brand.targetAudience && (
                <div className="flex items-start gap-3 p-4 rounded-lg border">
                  <Users className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium mb-1">Target Audience</p>
                    <p className="text-sm text-muted-foreground font-light">{scan.brand.targetAudience}</p>
                  </div>
                </div>
              )}
              {scan.brand.competitors && scan.brand.competitors.length > 0 && (
                <div className="flex items-start gap-3 p-4 rounded-lg border">
                  <Target className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium mb-2">Top Competitors</p>
                    <div className="flex flex-wrap gap-1">
                      {scan.brand.competitors.slice(0, 3).map((competitor, index) => (
                        <Badge key={index} variant="secondary" className="text-xs font-light">
                          {competitor}
                        </Badge>
                      ))}
                      {scan.brand.competitors.length > 3 && (
                        <Badge variant="outline" className="text-xs font-light">
                          +{scan.brand.competitors.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
          <p className="text-sm text-muted-foreground font-light">
            Detailed results for each keyword scanned
          </p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="font-medium sticky left-0 bg-muted/30 z-10">Keyword</TableHead>
                  <TableHead className="font-medium text-center">Avg Ranking</TableHead>
                  <TableHead className="font-medium text-center">Change</TableHead>
                  <TableHead className="font-medium text-center">ChatGPT</TableHead>
                  <TableHead className="font-medium text-center">Perplexity</TableHead>
                  <TableHead className="font-medium text-center">Claude</TableHead>
                  <TableHead className="font-medium text-center">Gemini</TableHead>
                  <TableHead className="font-medium">Last Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((result, index) => {
                  const change = getChangeIndicator(result.positionChange);
                  return (
                    <TableRow key={result.id} className={index % 2 === 0 ? "bg-muted/10" : ""}>
                      <TableCell className="font-medium sticky left-0 bg-background z-10">
                        <Link 
                          href={`/dashboard/keywords/${result.id}`}
                          className="hover:text-primary"
                        >
                          {result.keyword}
                        </Link>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(result.currentRanking)}`}
                        >
                          #{result.currentRanking}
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
                          className={`text-xs font-light ${getRankingColor(result.chatgpt)}`}
                        >
                          #{result.chatgpt}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(result.perplexity)}`}
                        >
                          #{result.perplexity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(result.claude)}`}
                        >
                          #{result.claude}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getRankingColor(result.gemini)}`}
                        >
                          #{result.gemini}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-light text-sm">
                        {result.lastUpdated}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Competitor Analysis */}
      {scan.brand?.competitors && scan.brand.competitors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Competitor Analysis</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              How {scan.brand.name} ranks against top competitors in the same space
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {scan.brand.competitors.map((competitor, index) => (
                <div key={competitor} className="p-4 rounded-lg border bg-muted/20">
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs font-light bg-secondary/50 text-secondary-foreground">
                        {competitor.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{competitor}</p>
                      <p className="text-xs text-muted-foreground font-light">Competitor #{index + 1}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground font-light">Avg Ranking vs {scan.brand?.name}</span>
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${
                          index === 0 ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                          index === 1 ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                          'bg-green-500/10 text-green-600 border-green-500/20'
                        }`}
                      >
                        #{(scan.brand?.avgRanking ? scan.brand.avgRanking + (index * 0.7) + 0.3 : index * 0.7 + 0.3).toFixed(1)}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground font-light">Market Position</span>
                      <span className="text-xs font-light">
                        {index === 0 ? 'Strong' : index === 1 ? 'Moderate' : 'Weak'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 p-4 rounded-lg bg-accent/10 border border-accent/20">
              <div className="flex items-start gap-3">
                <Target className="h-5 w-5 text-accent mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-accent mb-1">Competitive Analysis Summary</p>
                  <p className="text-sm text-muted-foreground font-light">
                    {scan.brand.name} currently ranks at position {scan.brand.avgRanking} on average. 
                    Analysis shows {scan.brand.competitors[0]} as the strongest competitor, 
                    while there are opportunities to improve rankings against {scan.brand.competitors[scan.brand.competitors.length - 1]}.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}