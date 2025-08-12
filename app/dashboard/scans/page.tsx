"use client";

import { useState } from "react";
import Link from "next/link";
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
    nextRun: "2024-01-21 08:00"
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
    duration: "5 min"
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
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">
                {activeTab === "all" && "All Scans"}
                {activeTab === "running" && "Active Scans"}
                {activeTab === "completed" && "Completed Scans"}
                {activeTab === "failed" && "Scans with Issues"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-light">Type</TableHead>
                    <TableHead className="font-light">Target</TableHead>
                    <TableHead className="font-light">Status</TableHead>
                    <TableHead className="font-light">Keywords</TableHead>
                    <TableHead className="font-light">Results</TableHead>
                    <TableHead className="font-light">Duration</TableHead>
                    <TableHead className="font-light">Next Run</TableHead>
                    <TableHead className="font-light">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredScans.map((scan) => (
                    <TableRow key={scan.id}>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getTypeColor(scan.type)}`}
                        >
                          <span className="flex items-center gap-1">
                            {getTypeIcon(scan.type)}
                            {scan.type.replace('-', ' ')}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {scan.brand ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={scan.brand.logo} alt={scan.brand.name} />
                              <AvatarFallback className="text-xs font-light bg-primary/10 text-primary">
                                {scan.brand.name.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <Link 
                              href={`/dashboard/brands/${scan.brand.id}`}
                              className="text-sm font-light hover:text-primary"
                            >
                              {scan.brand.name}
                            </Link>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Hash className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-light">{scan.keyword}</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={`text-xs font-light ${getStatusColor(scan.status)}`}
                        >
                          {scan.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-light">{scan.keywordsCount}</TableCell>
                      <TableCell>
                        {scan.avgRanking ? (
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-light">#{scan.avgRanking}</span>
                            {scan.previousRanking && (
                              <span className={`text-xs font-light ${
                                scan.avgRanking < scan.previousRanking ? 'text-green-600' : 
                                scan.avgRanking > scan.previousRanking ? 'text-red-600' : 
                                'text-muted-foreground'
                              }`}>
                                (#{scan.previousRanking})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground font-light">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-light">
                        {scan.duration || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-light">
                        {scan.nextRun || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {scan.status === "running" && (
                            <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                              <Pause className="h-3 w-3" />
                            </Button>
                          )}
                          {scan.status === "paused" && (
                            <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                              <Play className="h-3 w-3" />
                            </Button>
                          )}
                          {(scan.status === "completed" || scan.status === "failed") && (
                            <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                              <RotateCcw className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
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