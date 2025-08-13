"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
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
  Play,
  BarChart3,
  Activity,
  Target,
  Filter
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line
} from 'recharts';
import { getRankingColor, getSearchEngineColor } from "@/lib/ranking-utils";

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
  positionChange: number;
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
    positionChange: 1,
    searchEngines: { chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "2",
    keyword: "enterprise software solutions",
    currentRanking: 3,
    previousRanking: 3,
    positionChange: 0,
    searchEngines: { chatgpt: 3, perplexity: 4, claude: 2, gemini: 3 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "3",
    keyword: "business process automation",
    currentRanking: 2,
    previousRanking: 4,
    positionChange: 2,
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

// Chart data
const rankingTrendData = [
  { date: 'Jan 1', ranking: 3.2, keywords: 42 },
  { date: 'Jan 8', ranking: 2.8, keywords: 43 },
  { date: 'Jan 15', ranking: 2.5, keywords: 44 },
  { date: 'Jan 22', ranking: 2.3, keywords: 45 },
  { date: 'Jan 29', ranking: 2.1, keywords: 45 },
  { date: 'Feb 5', ranking: 2.3, keywords: 45 },
];

const searchEngineData = [
  { engine: 'ChatGPT', ranking: 2.1, color: '#10b981' },
  { engine: 'Perplexity', ranking: 2.8, color: '#3b82f6' },
  { engine: 'Claude', ranking: 2.0, color: '#f59e0b' },
  { engine: 'Gemini', ranking: 2.3, color: '#8b5cf6' },
];

const rankingDistributionData = [
  { position: '1-3', count: 30, percentage: 67, color: '#10b981' },
  { position: '4-6', count: 11, percentage: 24, color: '#f59e0b' },
  { position: '7-10', count: 4, percentage: 9, color: '#ef4444' },
];

export default function BrandDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [brand] = useState(dummyBrand);
  const [keywords] = useState(dummyKeywords);
  const [scans] = useState(dummyScans);

  const keywordsRef = useRef<HTMLDivElement>(null);
  const scansRef = useRef<HTMLDivElement>(null);
  const analyticsRef = useRef<HTMLDivElement>(null);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getChangeIndicator = (change: number) => {
    if (change > 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "text-green-600", text: `+${change}` };
    if (change < 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "text-red-600", text: `${change}` };
    return { icon: null, color: "text-muted-foreground", text: "—" };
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

      {/* Navigation */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => scrollToSection(keywordsRef)}
                className="h-8 text-sm font-light"
              >
                <Hash className="h-4 w-4 mr-2" />
                Keywords & Rankings
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => scrollToSection(scansRef)}
                className="h-8 text-sm font-light"
              >
                <ScanLine className="h-4 w-4 mr-2" />
                Scans History
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => scrollToSection(analyticsRef)}
                className="h-8 text-sm font-light"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Analytics
              </Button>
            </div>
            <div className="text-sm text-muted-foreground font-light">
              Created {brand.createdAt} • Last scan {brand.lastScan}
            </div>
          </div>
        </CardContent>
      </Card>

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
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={`text-lg font-light px-2 py-1 ${getRankingColor(brand.avgRanking)}`}
                  >
                    #{brand.avgRanking}
                  </Badge>
                  {brand.rankingChange !== 0 && (
                    <div className="flex items-center gap-1">
                      {brand.rankingChange > 0 ? (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                      )}
                      <span className={`text-sm font-light ${
                        brand.rankingChange > 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {brand.rankingChange > 0 ? '+' : ''}{brand.rankingChange}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <Target className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Last Scan</p>
                <p className="text-lg font-light">{brand.lastScan}</p>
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
                <Badge 
                  variant="outline" 
                  className={`text-sm font-light ${
                    brand.status === "active" ? "bg-green-500/10 text-green-600 border-green-500/20" :
                    brand.status === "scanning" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                    "bg-orange-500/10 text-orange-600 border-orange-500/20"
                  }`}
                >
                  {brand.status}
                </Badge>
              </div>
              <Activity className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Keywords & Rankings Section */}
      <div ref={keywordsRef} className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
                  <div className="flex gap-2">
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
                              <Link 
                                href={`/dashboard/keywords/${keyword.id}`}
                                className="hover:text-primary"
                              >
                                {keyword.keyword}
                              </Link>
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
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-light">Top Keywords</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {keywords
                  .sort((a, b) => a.currentRanking - b.currentRanking)
                  .slice(0, 3)
                  .map((keyword, index) => (
                    <div key={keyword.id} className="flex items-center justify-between p-2 bg-muted/30 rounded-md">
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${
                            index === 0 ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                            index === 1 ? 'bg-gray-500/10 text-gray-600 border-gray-500/20' :
                            'bg-orange-500/10 text-orange-600 border-orange-500/20'
                          }`}
                        >
                          #{keyword.currentRanking}
                        </Badge>
                        <p className="text-sm font-light truncate">{keyword.keyword}</p>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-light">Search Engine Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries({
                  chatgpt: { avg: 2.1, label: "ChatGPT" },
                  perplexity: { avg: 2.8, label: "Perplexity" },
                  claude: { avg: 2.0, label: "Claude" },
                  gemini: { avg: 2.3, label: "Gemini" }
                }).map(([engine, data]) => (
                  <div key={engine} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${getSearchEngineColor(engine)}`}
                      >
                        {data.label}
                      </Badge>
                      <span className="text-sm font-light">Avg: #{data.avg}</span>
                    </div>
                    <Progress value={(10 - data.avg) * 10} className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Scans History Section */}
      <div ref={scansRef}>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              History of scans performed for this brand
            </p>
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
                  <TableHead className="font-light">Actions</TableHead>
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
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={`text-xs font-light ${getRankingColor(scan.avgRanking)}`}
                      >
                        #{scan.avgRanking}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-light">{scan.startedAt}</TableCell>
                    <TableCell className="text-muted-foreground font-light">
                      {scan.completedAt ? "15 min" : "Running..."}
                    </TableCell>
                    <TableCell>
                      <Button 
                        asChild
                        variant="outline" 
                        size="sm" 
                        className="h-7 text-xs font-light"
                      >
                        <Link href={`/dashboard/scans/${scan.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Section */}
      <div ref={analyticsRef}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Ranking Performance Trend</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Average ranking over time (lower is better)
              </p>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={rankingTrendData}>
                    <defs>
                      <linearGradient id="rankingGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      domain={[1, 5]}
                      tickFormatter={(value) => `#${value}`}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                      formatter={(value: any) => [`#${value}`, 'Avg Ranking']}
                    />
                    <Area
                      type="monotone"
                      dataKey="ranking"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#rankingGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Search Engine Performance</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Average ranking by AI search engine
              </p>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={searchEngineData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                    <XAxis 
                      dataKey="engine" 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      domain={[1, 4]}
                      tickFormatter={(value) => `#${value}`}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                      formatter={(value: any) => [`#${value}`, 'Avg Ranking']}
                    />
                    <Bar 
                      dataKey="ranking" 
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Ranking Distribution</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Distribution of keyword rankings
              </p>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rankingDistributionData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                    <XAxis 
                      dataKey="position" 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                      formatter={(value: any, name: string) => [
                        name === 'count' ? `${value} keywords` : `${value}%`,
                        name === 'count' ? 'Keywords' : 'Percentage'
                      ]}
                    />
                    <Bar 
                      dataKey="count" 
                      fill={(entry: any) => entry.color}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Keywords Growth</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Number of tracked keywords over time
              </p>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={rankingTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      domain={[40, 46]}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                      formatter={(value: any) => [`${value}`, 'Keywords']}
                    />
                    <Line
                      type="monotone"
                      dataKey="keywords"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}