"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Clock, Target, Hash, Play, Calendar, Pause, RotateCcw } from "lucide-react";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";

import { Scan } from "./types";

interface ScansHistorySectionProps {
  scans: Scan[];
  timeFilter: string;
  setTimeFilter: (value: string) => void;
}

// Mock enhanced scan data with keyword results  
const enhancedMockScans = [
  {
    id: "1",
    type: "recurring",
    status: "completed",
    keywordsScanned: 45,
    avgRanking: 1.4,
    startedAt: "2024-01-20 09:00",
    completedAt: "2024-01-20 09:15",
    duration: "15 min",
    topKeywords: [
      { keyword: "AI automation tools", chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
      { keyword: "enterprise software solutions", chatgpt: 1, perplexity: 3, claude: 2, gemini: 2 },
      { keyword: "business process automation", chatgpt: 2, perplexity: 1, claude: 1, gemini: 1 },
    ]
  },
  {
    id: "2",
    type: "one-time",
    status: "running",
    keywordsScanned: 45,
    startedAt: "2024-01-20 10:30",
    duration: "Running for 12 min",
    progress: 65
  }
];

export default function ScansHistorySection({ scans, timeFilter, setTimeFilter }: ScansHistorySectionProps) {
  const params = useParams();
  const projectId = params.id as string;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "running": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "scheduled": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "paused": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "recurring": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "one-time": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <Card className="">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              History of scans performed for this project
            </p>
          </div>
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {enhancedMockScans.map((scan) => (
            <Card 
              key={scan.id} 
              className="cursor-pointer hover:shadow-md transition-shadow duration-200 relative overflow-hidden border-[1px] border-accent/50 hover:border-accent/90 border-dashed"
              onClick={() => window.location.href = `/dashboard/projects/${projectId}/scans/${scan.id}`}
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
                          {scan.type}
                        </Badge>
                      </div>
                      
                      {/* Description */}
                      <div className="mb-3">
                        <p className="text-sm text-muted-foreground font-light">
                          Scan executed for project
                        </p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                          <span>{scan.keywordsScanned} keywords</span>
                          {scan.avgRanking && <span>Avg rank #{scan.avgRanking}</span>}
                          <span>{scan.duration}</span>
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
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Pause className="h-4 w-4" />
                        </Button>
                      )}
                      {(scan.status === "completed" || scan.status === "failed") && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 w-8 p-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Progress bar for running scans */}
                  {scan.status === "running" && scan.progress && (
                    <div className="mb-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span>Progress</span>
                        <span>{scan.progress}%</span>
                      </div>
                      <Progress value={scan.progress} className="h-1" />
                    </div>
                  )}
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
                {scan.topKeywords && scan.topKeywords.length > 0 && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background/95 via-background/60 to-transparent" />
                  </div>
                )}
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}