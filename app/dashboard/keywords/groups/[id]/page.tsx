"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  ArrowLeft,
  Search, 
  Plus, 
  Hash, 
  TrendingUp, 
  TrendingDown,
  Building2,
  Calendar,
  BarChart3,
  Filter,
  Upload
} from "lucide-react";
import { getRankingColor, getSearchEngineColor } from "@/lib/ranking-utils";

interface Keyword {
  id: string;
  keyword: string;
  group: string;
  avgRanking: number;
  previousRanking?: number;
  brandsTracking: number;
  lastUpdated: string;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
}

interface KeywordGroup {
  id: string;
  name: string;
  keywordsCount: number;
  createdAt: string;
  avgRanking: number;
}

// Mock data for the group
const dummyGroups: KeywordGroup[] = [
  {
    id: "1",
    name: "AI Tools",
    keywordsCount: 45,
    createdAt: "2024-01-15",
    avgRanking: 2.3
  },
  {
    id: "2", 
    name: "Enterprise Software",
    keywordsCount: 67,
    createdAt: "2024-01-10",
    avgRanking: 3.1
  },
  {
    id: "3",
    name: "Marketing Automation",
    keywordsCount: 23,
    createdAt: "2024-01-20",
    avgRanking: 1.8
  }
];

const dummyKeywords: Keyword[] = [
  {
    id: "1",
    keyword: "AI automation tools",
    group: "AI Tools",
    avgRanking: 1.8,
    previousRanking: 2.1,
    brandsTracking: 3,
    lastUpdated: "2 hours ago",
    searchEngines: { chatgpt: 1, perplexity: 2, claude: 2, gemini: 2 }
  },
  {
    id: "2",
    keyword: "machine learning platform",
    group: "AI Tools",
    avgRanking: 2.2,
    previousRanking: 2.5,
    brandsTracking: 4,
    lastUpdated: "3 hours ago",
    searchEngines: { chatgpt: 2, perplexity: 1, claude: 3, gemini: 3 }
  },
  {
    id: "3",
    keyword: "business process automation",
    group: "AI Tools",
    avgRanking: 2.5,
    previousRanking: 3.2,
    brandsTracking: 2,
    lastUpdated: "3 hours ago",
    searchEngines: { chatgpt: 2, perplexity: 1, claude: 4, gemini: 3 }
  }
];

export default function KeywordGroupPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;
  
  const [searchQuery, setSearchQuery] = useState("");
  const [keywords, setKeywords] = useState(dummyKeywords);
  const [isAddKeywordsOpen, setIsAddKeywordsOpen] = useState(false);
  const [newKeywords, setNewKeywords] = useState("");

  // Find the group
  const group = dummyGroups.find(g => g.id === groupId);
  
  if (!group) {
    return (
      <div className="p-6 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-light">Group Not Found</h1>
          <p className="text-muted-foreground font-light">The keyword group you're looking for doesn't exist.</p>
          <Button asChild className="mt-4">
            <Link href="/dashboard/keywords">Back to Keywords</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Filter keywords by group and search query
  const groupKeywords = keywords.filter(keyword => 
    keyword.group === group.name &&
    keyword.keyword.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRankingTrend = (current: number, previous?: number) => {
    if (!previous) return null;
    if (current < previous) return "up";
    if (current > previous) return "down";
    return "same";
  };

  const handleAddKeywords = () => {
    if (newKeywords.trim()) {
      const keywordsList = newKeywords
        .split('\n')
        .map(k => k.trim())
        .filter(k => k.length > 0);

      const newKeywordObjects: Keyword[] = keywordsList.map((keyword, index) => ({
        id: String(keywords.length + index + 1),
        keyword,
        group: group.name,
        avgRanking: 0, // Will be updated when tracking starts
        brandsTracking: 0,
        lastUpdated: "Just added",
        searchEngines: { chatgpt: 0, perplexity: 0, claude: 0, gemini: 0 }
      }));

      setKeywords([...keywords, ...newKeywordObjects]);
      setNewKeywords("");
      setIsAddKeywordsOpen(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()} className="h-8 w-8 p-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-light">{group.name}</h1>
            <p className="text-sm text-muted-foreground font-light">
              {groupKeywords.length} keywords • Created {group.createdAt}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="h-8 text-xs font-light">
            <Link href="/dashboard/keywords/upload">
              <Upload className="h-3 w-3 mr-1" />
              Upload CSV
            </Link>
          </Button>
          <Dialog open={isAddKeywordsOpen} onOpenChange={setIsAddKeywordsOpen}>
            <DialogTrigger asChild>
              <Button variant="accent" size="sm" className="h-8 text-xs font-light">
                <Plus className="h-3 w-3 mr-1" />
                Add Keywords
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-lg font-light">Add Keywords to {group.name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="keywords" className="text-sm font-light">Keywords</Label>
                  <Textarea
                    id="keywords"
                    placeholder="Enter keywords (one per line)&#10;AI automation tools&#10;machine learning platform&#10;business intelligence"
                    value={newKeywords}
                    onChange={(e) => setNewKeywords(e.target.value)}
                    className="min-h-[120px] text-sm font-light"
                    rows={6}
                  />
                  <p className="text-xs text-muted-foreground font-light">
                    Enter one keyword per line. Stats will start showing up once tracking begins.
                  </p>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setIsAddKeywordsOpen(false)}
                    className="h-8 text-xs font-light"
                  >
                    Cancel
                  </Button>
                  <Button 
                    variant="accent" 
                    size="sm" 
                    onClick={handleAddKeywords}
                    disabled={!newKeywords.trim()}
                    className="h-8 text-xs font-light"
                  >
                    Add Keywords
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Total Keywords</p>
                <p className="text-2xl font-light">{groupKeywords.length}</p>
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
                <p className="text-2xl font-light">#{group.avgRanking}</p>
              </div>
              <BarChart3 className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Active Brands</p>
                <p className="text-2xl font-light">{groupKeywords.reduce((sum, k) => sum + k.brandsTracking, 0)}</p>
              </div>
              <Building2 className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Last Updated</p>
                <p className="text-2xl font-light">2h</p>
              </div>
              <Calendar className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Keywords Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-light">Keywords in {group.name}</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                <Filter className="h-3 w-3 mr-1" />
                Filter
              </Button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-9 text-sm font-light"
            />
          </div>
        </CardHeader>
        <CardContent>
          {groupKeywords.length === 0 ? (
            <div className="text-center py-8">
              <Hash className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-light mb-2">No keywords yet</h3>
              <p className="text-sm text-muted-foreground font-light mb-4">
                Add keywords to start tracking their performance across AI search engines.
              </p>
              <Button onClick={() => setIsAddKeywordsOpen(true)} variant="accent" size="sm" className="h-8 text-xs font-light">
                <Plus className="h-3 w-3 mr-1" />
                Add Keywords
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-light">Keyword</TableHead>
                  <TableHead className="font-light">Avg Ranking</TableHead>
                  <TableHead className="font-light">Trend</TableHead>
                  <TableHead className="font-light">Brands</TableHead>
                  <TableHead className="font-light">Search Engines</TableHead>
                  <TableHead className="font-light">Last Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groupKeywords.map((keyword) => {
                  const trend = getRankingTrend(keyword.avgRanking, keyword.previousRanking);
                  return (
                    <TableRow key={keyword.id} className="cursor-pointer hover:bg-muted/30">
                      <TableCell className="font-light">
                        <Link href={`/dashboard/keywords/${keyword.id}`} className="hover:text-primary">
                          {keyword.keyword}
                        </Link>
                      </TableCell>
                      <TableCell className="font-light">
                        {keyword.avgRanking === 0 ? (
                          <Badge variant="outline" className="text-xs font-light">
                            Not tracked
                          </Badge>
                        ) : (
                          `#${keyword.avgRanking}`
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {trend === "up" && <TrendingUp className="h-4 w-4 text-green-600" />}
                          {trend === "down" && <TrendingDown className="h-4 w-4 text-red-600" />}
                          {trend === "same" && <span className="text-muted-foreground">—</span>}
                          {keyword.previousRanking && (
                            <span className={`text-xs font-light ${
                              trend === "up" ? 'text-green-600' : 
                              trend === "down" ? 'text-red-600' : 
                              'text-muted-foreground'
                            }`}>
                              {keyword.previousRanking}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-light">{keyword.brandsTracking}</TableCell>
                      <TableCell>
                        {keyword.avgRanking === 0 ? (
                          <Badge variant="outline" className="text-xs font-light">
                            Pending
                          </Badge>
                        ) : (
                          <div className="flex gap-1">
                            {Object.entries(keyword.searchEngines).slice(0, 2).map(([engine, ranking]) => (
                              <Badge 
                                key={engine} 
                                variant="outline" 
                                className={`text-xs font-light ${getSearchEngineColor(engine)}`}
                              >
                                #{ranking}
                              </Badge>
                            ))}
                            {Object.keys(keyword.searchEngines).length > 2 && (
                              <Badge variant="outline" className="text-xs font-light">
                                +{Object.keys(keyword.searchEngines).length - 2}
                              </Badge>
                            )}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-light">{keyword.lastUpdated}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}