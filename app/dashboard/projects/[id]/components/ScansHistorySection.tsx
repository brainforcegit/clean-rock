"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ScanCard from "./ScanCard";

import { Scan } from "./types";

interface ScansHistorySectionProps {
  scans: Scan[];
  timeFilter: string;
  setTimeFilter: (value: string) => void;
  isOverviewMode?: boolean;
}

// Mock enhanced scan data with keyword results  
const enhancedMockScans = [
  {
    id: "1",
    type: "recurring" as const,
    status: "completed" as const,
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
    type: "one-time" as const,
    status: "running" as const,
    keywordsScanned: 45,
    startedAt: "2024-01-20 10:30",
    duration: "Running for 12 min",
    progress: 65
  }
];

export default function ScansHistorySection({ scans, timeFilter, setTimeFilter, isOverviewMode = false }: ScansHistorySectionProps) {
  const params = useParams();
  const projectId = params.id as string;
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredScans = enhancedMockScans.filter(scan => {
    if (typeFilter !== "all" && scan.type !== typeFilter) return false;
    if (statusFilter !== "all" && scan.status !== statusFilter) return false;
    return true;
  });

  const displayedScans = isOverviewMode ? filteredScans.slice(0, 3) : filteredScans;

  const handleScanAction = (action: 'pause' | 'retry', scanId: string) => {
    // TODO: Implement scan action handling
    console.log(`${action} scan ${scanId}`);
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
          <div className="flex gap-2">
            {!isOverviewMode && (
              <>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="recurring">Recurring</SelectItem>
                    <SelectItem value="one-time">One-time</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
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
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {displayedScans.map((scan) => (
            <ScanCard
              key={scan.id}
              scan={scan}
              projectId={projectId}
              onAction={handleScanAction}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}