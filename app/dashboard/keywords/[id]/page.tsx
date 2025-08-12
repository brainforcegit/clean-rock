"use client";

import { useState } from "react";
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
  Hash, 
  TrendingUp, 
  TrendingDown, 
  Building2,
  ScanLine,
  Globe
} from "lucide-react";

interface KeywordDetails {
  id: string;
  keyword: string;
  group: string;
  avgRanking: number;
  previousRanking?: number;
  totalBrands: number;
  lastUpdated: string;
}

interface BrandRanking {
  id: string;
  name: string;
  website: string;
  logo?: string;
  currentRanking: number;
  previousRanking?: number;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
}

const dummyKeyword: KeywordDetails = {
  id: "1",
  keyword: "AI automation tools",
  group: "AI Tools",
  avgRanking: 1.8,
  previousRanking: 2.1,
  totalBrands: 5,
  lastUpdated: "2 hours ago"
};

const dummyBrandRankings: BrandRanking[] = [
  {
    id: "1",
    name: "TechCorp",
    website: "techcorp.com",
    currentRanking: 1,
    previousRanking: 2,
    searchEngines: { chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 }
  },
  {
    id: "2",
    name: "StartupAI",
    website: "startupai.io",
    currentRanking: 2,
    previousRanking: 1,
    searchEngines: { chatgpt: 2, perplexity: 1, claude: 3, gemini: 2 }
  },
  {
    id: "3",
    name: "DataFlow Solutions",
    website: "dataflow.com",
    currentRanking: 3,
    previousRanking: 4,
    searchEngines: { chatgpt: 3, perplexity: 4, claude: 2, gemini: 3 }
  },
  {
    id: "4",
    name: "CloudTech",
    website: "cloudtech.co",
    currentRanking: 4,
    previousRanking: 3,
    searchEngines: { chatgpt: 5, perplexity: 3, claude: 4, gemini: 4 }
  },
  {
    id: "5",
    name: "InnovateLabs",
    website: "innovatelabs.com",
    currentRanking: 5,
    previousRanking: 5,
    searchEngines: { chatgpt: 4, perplexity: 6, claude: 5, gemini: 5 }
  }
];

export default function KeywordDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [keyword] = useState(dummyKeyword);
  const [brandRankings] = useState(dummyBrandRankings);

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

  const trend = getRankingTrend(keyword.avgRanking, keyword.previousRanking);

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
            <Hash className="h-6 w-6 text-muted-foreground" />
            <div>
              <h1 className="text-2xl font-light">{keyword.keyword}</h1>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs font-light">
                  {keyword.group}
                </Badge>
                <span className="text-sm text-muted-foreground font-light">
                  Last updated {keyword.lastUpdated}
                </span>
              </div>
            </div>
          </div>
        </div>
        <Button variant="accent" className="h-9 text-sm font-light">
          <ScanLine className="h-4 w-4 mr-2" />
          Run Scan
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
                <p className="text-2xl font-light">#{keyword.avgRanking}</p>
              </div>
              <div className="flex items-center gap-1">
                {trend === "up" && <TrendingUp className="h-4 w-4 text-green-600" />}
                {trend === "down" && <TrendingDown className="h-4 w-4 text-red-600" />}
                {keyword.previousRanking && (
                  <span className={`text-sm font-light ${
                    trend === "up" ? 'text-green-600' : 
                    trend === "down" ? 'text-red-600' : 
                    'text-muted-foreground'
                  }`}>
                    {keyword.previousRanking}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Tracking Brands</p>
                <p className="text-2xl font-light">{keyword.totalBrands}</p>
              </div>
              <Building2 className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Top Position</p>
                <p className="text-2xl font-light">#1</p>
              </div>
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Competition</p>
                <p className="text-2xl font-light">High</p>
              </div>
              <Hash className="h-5 w-5 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Brand Rankings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-light">Brand Rankings</CardTitle>
          <p className="text-sm text-muted-foreground font-light">
            How brands rank for "{keyword.keyword}" across AI search engines
          </p>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-light">Rank</TableHead>
                <TableHead className="font-light">Brand</TableHead>
                <TableHead className="font-light">Trend</TableHead>
                <TableHead className="font-light">Search Engines</TableHead>
                <TableHead className="font-light">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brandRankings.map((brand, index) => {
                const trend = getRankingTrend(brand.currentRanking, brand.previousRanking);
                return (
                  <TableRow key={brand.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${
                            index === 0 ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                            index === 1 ? 'bg-gray-500/10 text-gray-600 border-gray-500/20' :
                            index === 2 ? 'bg-orange-500/10 text-orange-600 border-orange-500/20' :
                            'bg-muted text-muted-foreground'
                          }`}
                        >
                          #{brand.currentRanking}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={brand.logo} alt={brand.name} />
                          <AvatarFallback className="text-xs font-light bg-primary/10 text-primary">
                            {brand.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-light">{brand.name}</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground font-light">
                            <Globe className="h-3 w-3" />
                            {brand.website}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {trend === "up" && <TrendingUp className="h-4 w-4 text-green-600" />}
                        {trend === "down" && <TrendingDown className="h-4 w-4 text-red-600" />}
                        {trend === "same" && <span className="text-muted-foreground">—</span>}
                        {brand.previousRanking && (
                          <span className={`text-xs font-light ${
                            trend === "up" ? 'text-green-600' : 
                            trend === "down" ? 'text-red-600' : 
                            'text-muted-foreground'
                          }`}>
                            #{brand.previousRanking}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {Object.entries(brand.searchEngines).map(([engine, ranking]) => (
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
                    <TableCell>
                      <Button 
                        asChild
                        variant="outline" 
                        size="sm" 
                        className="h-7 text-xs font-light"
                      >
                        <Link href={`/dashboard/brands/${brand.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Search Engine Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Search Engine Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries({
              chatgpt: { avg: 2.2, topBrand: "TechCorp" },
              perplexity: { avg: 3.2, topBrand: "StartupAI" },
              claude: { avg: 2.8, topBrand: "DataFlow Solutions" },
              gemini: { avg: 2.6, topBrand: "TechCorp" }
            }).map(([engine, data]) => (
              <div key={engine} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge 
                    variant="outline" 
                    className={`text-xs font-light capitalize ${getSearchEngineColor(engine)}`}
                  >
                    {engine}
                  </Badge>
                  <span className="text-sm font-light">Avg: #{data.avg}</span>
                </div>
                <Progress value={(10 - data.avg) * 10} className="h-2" />
                <p className="text-xs text-muted-foreground font-light">
                  Top: {data.topBrand}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Ranking Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-light">Position 1-3</span>
                <span className="font-light">60% (3 brands)</span>
              </div>
              <Progress value={60} className="h-2" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-light">Position 4-6</span>
                <span className="font-light">40% (2 brands)</span>
              </div>
              <Progress value={40} className="h-2" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-light">Position 7+</span>
                <span className="font-light">0% (0 brands)</span>
              </div>
              <Progress value={0} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}