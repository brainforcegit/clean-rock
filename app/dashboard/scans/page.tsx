"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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

const formatHumanTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  // Format time as "7:30am"
  const timeFormat = date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit', 
    hour12: true 
  }).toLowerCase();

  // Format date as "Jan 12th"
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = monthNames[date.getMonth()];
  const day = date.getDate();
  const dayWithSuffix = day + (day % 10 === 1 && day !== 11 ? 'st' : 
                              day % 10 === 2 && day !== 12 ? 'nd' : 
                              day % 10 === 3 && day !== 13 ? 'rd' : 'th');

  if (diffInDays === 0) {
    if (diffInHours === 0) {
      return diffInMinutes <= 1 ? 'Just now' : `${diffInMinutes}m ago`;
    }
    return `${diffInHours}h ago`;
  } else if (diffInDays === 1) {
    return `Yesterday ${timeFormat}`;
  } else if (diffInDays < 7) {
    return `${diffInDays} days ago`;
  } else {
    return `${month} ${dayWithSuffix} ${timeFormat}`;
  }
};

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
  // Currently Running Scans
  {
    id: "1",
    type: "brand-scan",
    status: "running",
    brand: { id: "1", name: "TechCorp", logo: "/brands/techcorp.png" },
    keywordsCount: 45,
    startedAt: "2025-01-13T14:30:00Z",
    duration: "Running for 25 min"
  },
  {
    id: "2",
    type: "recurring",
    status: "running",
    brand: { id: "2", name: "CloudNinja" },
    keywordsCount: 128,
    startedAt: "2025-01-13T14:45:00Z",
    duration: "Running for 10 min"
  },
  
  // Recently Completed Scans
  {
    id: "3",
    type: "brand-scan",
    status: "completed",
    brand: { id: "3", name: "StartupAI" },
    keywordsCount: 23,
    avgRanking: 2.1,
    previousRanking: 2.8,
    startedAt: "2025-01-13T13:00:00Z",
    completedAt: "2025-01-13T13:18:00Z",
    duration: "18 min",
    topKeywords: [
      { keyword: "AI automation tools", chatgpt: 1, perplexity: 2, claude: 1, gemini: 2, avg: 1.5 },
      { keyword: "machine learning platform", chatgpt: 2, perplexity: 1, claude: 3, gemini: 1, avg: 1.8 },
      { keyword: "enterprise AI solutions", chatgpt: 3, perplexity: 3, claude: 2, gemini: 3, avg: 2.8 },
      { keyword: "business intelligence AI", chatgpt: 4, perplexity: 2, claude: 4, gemini: 2, avg: 3.0 },
      { keyword: "workflow automation", chatgpt: 1, perplexity: 4, claude: 1, gemini: 3, avg: 2.3 }
    ]
  },
  {
    id: "4",
    type: "keyword-scan",
    status: "completed",
    keyword: "AI automation tools",
    keywordsCount: 1,
    avgRanking: 1.3,
    previousRanking: 1.8,
    startedAt: "2025-01-13T12:30:00Z",
    completedAt: "2025-01-13T12:35:00Z",
    duration: "5 min",
    topKeywords: [
      { keyword: "AI automation tools", chatgpt: 1, perplexity: 2, claude: 1, gemini: 1, avg: 1.3 }
    ]
  },
  {
    id: "5",
    type: "recurring",
    status: "completed",
    brand: { id: "4", name: "DataFlow Solutions" },
    keywordsCount: 67,
    avgRanking: 3.2,
    previousRanking: 3.5,
    startedAt: "2025-01-13T11:00:00Z",
    completedAt: "2025-01-13T11:45:00Z",
    duration: "45 min",
    nextRun: "2025-01-14T11:00:00Z",
    topKeywords: [
      { keyword: "data analytics platform", chatgpt: 2, perplexity: 3, claude: 4, gemini: 3, avg: 3.0 },
      { keyword: "business intelligence", chatgpt: 3, perplexity: 2, claude: 3, gemini: 4, avg: 3.0 },
      { keyword: "data visualization tools", chatgpt: 4, perplexity: 4, claude: 2, gemini: 3, avg: 3.3 },
      { keyword: "ETL solutions", chatgpt: 5, perplexity: 3, claude: 5, gemini: 2, avg: 3.8 }
    ]
  },
  
  // Scheduled Scans
  {
    id: "6",
    type: "recurring",
    status: "scheduled",
    brand: { id: "5", name: "InnovateLabs" },
    keywordsCount: 156,
    startedAt: "2025-01-14T09:00:00Z",
    nextRun: "2025-01-14T09:00:00Z",
    duration: "Scheduled for tomorrow 9:00am"
  },
  {
    id: "7",
    type: "brand-scan",
    status: "scheduled",
    brand: { id: "6", name: "AgriTech Pro" },
    keywordsCount: 34,
    startedAt: "2025-01-13T18:00:00Z",
    duration: "Scheduled for 6:00pm today"
  },
  
  // Failed Scans
  {
    id: "8",
    type: "one-time",
    status: "failed",
    brand: { id: "7", name: "FinanceFlow" },
    keywordsCount: 89,
    startedAt: "2025-01-13T10:00:00Z",
    duration: "Failed after 12 min"
  },
  {
    id: "9",
    type: "keyword-scan",
    status: "failed",
    keyword: "blockchain solutions",
    keywordsCount: 1,
    startedAt: "2025-01-13T09:30:00Z",
    duration: "Failed after 3 min"
  },
  
  // Paused Scans
  {
    id: "10",
    type: "brand-scan",
    status: "paused",
    brand: { id: "8", name: "HealthTech Solutions" },
    keywordsCount: 201,
    startedAt: "2025-01-13T08:00:00Z",
    duration: "Paused after 30 min"
  },
  {
    id: "11",
    type: "recurring",
    status: "paused",
    brand: { id: "9", name: "EduPlatform" },
    keywordsCount: 92,
    startedAt: "2025-01-13T07:30:00Z",
    duration: "Paused after 15 min"
  },
  
  // More Completed Examples
  {
    id: "12",
    type: "one-time",
    status: "completed",
    brand: { id: "10", name: "RetailGenius" },
    keywordsCount: 56,
    avgRanking: 2.7,
    previousRanking: 3.1,
    startedAt: "2025-01-12T16:00:00Z",
    completedAt: "2025-01-12T16:28:00Z",
    duration: "28 min",
    topKeywords: [
      { keyword: "e-commerce platform", chatgpt: 2, perplexity: 3, claude: 2, gemini: 3, avg: 2.5 },
      { keyword: "retail automation", chatgpt: 3, perplexity: 2, claude: 4, gemini: 2, avg: 2.8 },
      { keyword: "inventory management", chatgpt: 4, perplexity: 3, claude: 3, gemini: 1, avg: 2.8 }
    ]
  },
  {
    id: "13",
    type: "keyword-scan",
    status: "completed",
    keyword: "sustainable technology",
    keywordsCount: 1,
    avgRanking: 4.2,
    previousRanking: 4.8,
    startedAt: "2025-01-12T14:20:00Z",
    completedAt: "2025-01-12T14:25:00Z",
    duration: "5 min",
    topKeywords: [
      { keyword: "sustainable technology", chatgpt: 5, perplexity: 4, claude: 4, gemini: 4, avg: 4.2 }
    ]
  },
  
  // Historical Data
  {
    id: "14",
    type: "recurring",
    status: "completed",
    brand: { id: "11", name: "LogisticsPro" },
    keywordsCount: 73,
    avgRanking: 1.9,
    previousRanking: 2.2,
    startedAt: "2025-01-11T10:00:00Z",
    completedAt: "2025-01-11T10:35:00Z",
    duration: "35 min",
    nextRun: "2025-01-18T10:00:00Z",
    topKeywords: [
      { keyword: "supply chain management", chatgpt: 1, perplexity: 2, claude: 2, gemini: 2, avg: 1.8 },
      { keyword: "logistics software", chatgpt: 2, perplexity: 1, claude: 3, gemini: 1, avg: 1.8 },
      { keyword: "warehouse automation", chatgpt: 3, perplexity: 2, claude: 1, gemini: 3, avg: 2.3 }
    ]
  },
  {
    id: "15",
    type: "brand-scan",
    status: "completed",
    brand: { id: "12", name: "CyberSecure" },
    keywordsCount: 112,
    avgRanking: 2.4,
    previousRanking: 2.6,
    startedAt: "2025-01-10T15:00:00Z",
    completedAt: "2025-01-10T15:55:00Z",
    duration: "55 min",
    topKeywords: [
      { keyword: "cybersecurity solutions", chatgpt: 2, perplexity: 2, claude: 3, gemini: 2, avg: 2.3 },
      { keyword: "threat detection", chatgpt: 1, perplexity: 3, claude: 2, gemini: 3, avg: 2.3 },
      { keyword: "data encryption", chatgpt: 3, perplexity: 1, claude: 4, gemini: 2, avg: 2.5 },
      { keyword: "network security", chatgpt: 4, perplexity: 2, claude: 1, gemini: 4, avg: 2.8 }
    ]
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
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredScans.map((scan) => (
                <Card 
                  key={scan.id} 
                  className="cursor-pointer hover:shadow-md transition-shadow duration-200 relative overflow-hidden border-[1px] border-accent/20 hover:border-accent/70 border-dashed"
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
                              <span>
                                {scan.status === "running" || scan.status === "paused" ? 
                                  scan.duration : 
                                  formatHumanTime(scan.completedAt || scan.startedAt)
                                }
                              </span>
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
                      <div className="border-t border-border px-2">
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

                   

                    
                  </CardContent>
                  {/* Gradient blur effect across entire card */}
                    {scan.topKeywords && scan.topKeywords.length > 3 && (
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background/95 via-background/60 to-transparent" />
                      </div>
                    )}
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