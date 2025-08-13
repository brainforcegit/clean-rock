"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Plus, 
  ScanLine, 
  Building2, 
  Hash,
  Calendar,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Filter
} from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";

interface Scan {
  id: string;
  type: "one-time" | "recurring" | "keyword-scan" | "brand-scan";
  status: "completed" | "running" | "failed" | "scheduled" | "paused";
  brand?: {
    id: string;
    name: string;
    logo?: string;
  };
  keyword?: string;
  keywordsCount: number;
  avgRanking?: number;
  previousRanking?: number;
  startedAt: string;
  completedAt?: string;
  duration?: string;
  nextRun?: string;
  topKeywords?: {
    keyword: string;
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
    avg: number;
  }[];
}

const dummyScans: Scan[] = [
  {
    id: "1",
    type: "brand-scan",
    status: "running",
    brand: { id: "1", name: "TechCorp" },
    keywordsCount: 45,
    startedAt: "2024-01-20 09:00",
    duration: "Running for 15 min"
  },
  {
    id: "2",
    type: "recurring",
    status: "completed",
    brand: { id: "2", name: "StartupAI" },
    keywordsCount: 23,
    avgRanking: 3.7,
    previousRanking: 3.9,
    startedAt: "2024-01-20 08:00",
    completedAt: "2024-01-20 08:15",
    duration: "15 min",
    nextRun: "2024-01-21 08:00",
    topKeywords: [
      { keyword: "AI automation tools", chatgpt: 1, perplexity: 2, claude: 1, gemini: 1, avg: 1.3 },
      { keyword: "enterprise software", chatgpt: 3, perplexity: 4, claude: 2, gemini: 3, avg: 3.0 },
      { keyword: "business automation", chatgpt: 2, perplexity: 1, claude: 3, gemini: 2, avg: 2.0 },
      { keyword: "ML platform", chatgpt: 5, perplexity: 3, claude: 4, gemini: 4, avg: 4.0 }
    ]
  },
  {
    id: "3",
    type: "keyword-scan",
    status: "completed",
    keyword: "AI automation tools",
    keywordsCount: 1,
    avgRanking: 1.8,
    previousRanking: 2.1,
    startedAt: "2024-01-20 07:30",
    completedAt: "2024-01-20 07:35",
    duration: "5 min",
    topKeywords: [
      { keyword: "AI automation tools", chatgpt: 1, perplexity: 2, claude: 1, gemini: 1, avg: 1.3 }
    ]
  },
  {
    id: "4",
    type: "one-time",
    status: "failed",
    brand: { id: "3", name: "DataFlow Solutions" },
    keywordsCount: 67,
    startedAt: "2024-01-20 06:00",
    duration: "Failed after 10 min"
  },
  {
    id: "5",
    type: "recurring",
    status: "scheduled",
    brand: { id: "4", name: "CloudTech" },
    keywordsCount: 34,
    nextRun: "2024-01-20 14:00"
  },
  {
    id: "6",
    type: "brand-scan",
    status: "paused",
    brand: { id: "5", name: "InnovateLabs" },
    keywordsCount: 78,
    startedAt: "2024-01-20 05:00",
    duration: "Paused after 5 min"
  }
];

export default function ScansPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [scans] = useState(dummyScans);
  const [activeTab, setActiveTab] = useState("all");

  const filteredScans = scans.filter(scan => {
    const matchesSearch = 
      scan.brand?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scan.keyword?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scan.type.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTab = activeTab === "all" || 
      (activeTab === "running" && (scan.status === "running" || scan.status === "scheduled")) ||
      (activeTab === "completed" && scan.status === "completed") ||
      (activeTab === "failed" && (scan.status === "failed" || scan.status === "paused"));
    
    return matchesSearch && matchesTab;
  });

  const getStatusColor = (status: Scan["status"]) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "running": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "scheduled": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "paused": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeColor = (type: Scan["type"]) => {
    switch (type) {
      case "recurring": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "one-time": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "keyword-scan": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "brand-scan": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeIcon = (type: Scan["type"]) => {
    switch (type) {
      case "recurring": return <RotateCcw className="h-3 w-3" />;
      case "one-time": return <Play className="h-3 w-3" />;
      case "keyword-scan": return <Hash className="h-3 w-3" />;
      case "brand-scan": return <Building2 className="h-3 w-3" />;
      default: return <ScanLine className="h-3 w-3" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-light">Scans</h1>
          <p className="text-sm text-muted-foreground font-light">
            Monitor all scanning activities across brands and keywords
          </p>
        </div>
        <Button asChild variant="accent" className="h-9 text-sm font-light">
          <Link href="/dashboard/scans/new">
            <Plus className="h-4 w-4 mr-2" />
            Schedule Scan
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Total Scans</p>
                <p className="text-2xl font-light">{scans.length}</p>
              </div>
              <ScanLine className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Running</p>
                <p className="text-2xl font-light">
                  {scans.filter(s => s.status === "running").length}
                </p>
              </div>
              <Play className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Scheduled</p>
                <p className="text-2xl font-light">
                  {scans.filter(s => s.status === "scheduled").length}
                </p>
              </div>
              <Calendar className="h-5 w-5 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Completed Today</p>
                <p className="text-2xl font-light">
                  {scans.filter(s => s.status === "completed").length}
                </p>
              </div>
              <Clock className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search scans..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9 text-sm font-light"
          />
        </div>
        <Button variant="outline" size="sm" className="h-9 text-sm font-light">
          <Filter className="h-4 w-4 mr-1" />
          Filter
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all" className="text-sm font-light">All Scans</TabsTrigger>
          <TabsTrigger value="running" className="text-sm font-light">Active</TabsTrigger>
          <TabsTrigger value="completed" className="text-sm font-light">Completed</TabsTrigger>
          <TabsTrigger value="failed" className="text-sm font-light">Issues</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-light">
                {activeTab === "all" && "All Scans"}
                {activeTab === "running" && "Active Scans"}
                {activeTab === "completed" && "Completed Scans"}
                {activeTab === "failed" && "Scans with Issues"}
              </h2>
              <p className="text-sm text-muted-foreground font-light">
                {filteredScans.length} {filteredScans.length === 1 ? 'scan' : 'scans'}
              </p>
            </div>
            
            <div className="space-y-4 max-w-4xl">
              {filteredScans.map((scan) => (
                <Card 
                  key={scan.id} 
                  className="cursor-pointer hover:shadow-md transition-shadow duration-200 relative overflow-hidden"
                  onClick={() => router.push(`/dashboard/scans/${scan.id}`)}
                >
                  <CardContent className="p-0 relative">
                    <div className="p-4">
                      <div className="flex items-start justify-between">
                        {/* Left section - Main info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge 
                              variant="outline" 
                              className={`text-xs font-light ${getStatusColor(scan.status)}`}
                            >
                              {scan.status}
                            </Badge>
                            <Badge 
                              variant="outline" 
                              className={`text-xs font-light ${getTypeColor(scan.type)}`}
                            >
                              {getTypeIcon(scan.type)}
                            </Badge>
                          </div>
                          
                          {/* Simple description */}
                          <div className="mb-3">
                            <p className="text-sm text-muted-foreground font-light">
                              {scan.brand ? `Scan executed for brand` : `Scan executed for keyword`}
                            </p>
                            <h3 className="font-medium text-lg mb-1">
                              {scan.brand ? scan.brand.name : scan.keyword}
                            </h3>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>{scan.keywordsCount} keywords</span>
                              {scan.avgRanking && <span>Avg rank #{scan.avgRanking}</span>}
                              <span>{scan.duration || scan.startedAt}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right section - Action button */}
                        <div className="ml-4">
                          {scan.status === "running" && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 w-8 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                            >
                              <Pause className="h-4 w-4" />
                            </Button>
                          )}
                          {scan.status === "paused" && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 w-8 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                            >
                              <Play className="h-4 w-4" />
                            </Button>
                          )}
                          {(scan.status === "completed" || scan.status === "failed") && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 w-8 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Table preview */}
                    {scan.topKeywords && scan.topKeywords.length > 0 && (
                      <div className="border-t border-border">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/30">
                              <TableHead className="h-8 text-xs font-medium">Keyword</TableHead>
                              <TableHead className="h-8 text-xs font-medium text-center w-20">ChatGPT</TableHead>
                              <TableHead className="h-8 text-xs font-medium text-center w-20">Perplexity</TableHead>
                              <TableHead className="h-8 text-xs font-medium text-center w-20">Claude</TableHead>
                              <TableHead className="h-8 text-xs font-medium text-center w-20">Gemini</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {scan.topKeywords.slice(0, 3).map((keyword, index) => (
                              <TableRow key={index} className="border-b border-border/50">
                                <TableCell className="py-2 text-xs font-medium">
                                  <span className="truncate block max-w-[250px]">
                                    {keyword.keyword}
                                  </span>
                                </TableCell>
                                <TableCell className="py-2 text-center">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.chatgpt)}`}
                                  >
                                    {keyword.chatgpt}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-2 text-center">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.perplexity)}`}
                                  >
                                    {keyword.perplexity}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-2 text-center">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.claude)}`}
                                  >
                                    {keyword.claude}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-2 text-center">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs px-1.5 py-0.5 ${getRankingColor(keyword.gemini)}`}
                                  >
                                    {keyword.gemini}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* Next run info for scheduled scans */}
                    {scan.nextRun && (
                      <div className="px-4 py-2 border-t border-border bg-muted/20">
                        <p className="text-xs text-muted-foreground">
                          Next run: <span className="font-medium">{scan.nextRun}</span>
                        </p>
                      </div>
                    )}

                    {/* Gradient blur effect across entire card */}
                    {scan.topKeywords && scan.topKeywords.length > 3 && (
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background/95 via-background/60 via-background/30 to-transparent" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {filteredScans.length === 0 && (
        <div className="text-center py-12">
          <ScanLine className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-light text-muted-foreground">No scans found</h3>
          <p className="text-sm text-muted-foreground font-light mb-4">
            {searchQuery ? 'Try adjusting your search terms' : 'Start by scheduling your first scan'}
          </p>
          <Button asChild variant="accent" className="h-9 text-sm font-light">
            <Link href="/dashboard/scans/new">
              <Plus className="h-4 w-4 mr-2" />
              Schedule Scan
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}