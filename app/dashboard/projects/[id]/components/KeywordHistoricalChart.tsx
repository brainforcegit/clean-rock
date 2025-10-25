"use client";

import React, { useState, useRef, useEffect } from "react";
import { useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { TrendingUp, Calendar, X } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useKeywordHistory, useProjectData } from "../logic/useProjectData";

interface KeywordHistoricalChartProps {
  keyword: string;
  projectId?: string;
  isShareMode?: boolean;
}

const chartConfig = {
  chatgpt: {
    label: "ChatGPT",
    color: "hsl(var(--chart-1))",
  },
  perplexity: {
    label: "Perplexity", 
    color: "hsl(var(--chart-2))",
  },
  claude: {
    label: "Claude",
    color: "hsl(var(--chart-3))",
  },
  gemini: {
    label: "Gemini",
    color: "hsl(var(--chart-4))",
  },
  google_ai_overview: {
    label: "AI Overview",
    color: "hsl(var(--chart-5))",
  },
  google_organic: {
    label: "Google Organic",
    color: "#4285f4", // Google's signature blue
  },
};

export default function KeywordHistoricalChart({ keyword, projectId, isShareMode = false }: KeywordHistoricalChartProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const params = useParams();
  const user = useCurrentConvexUser();
  
  const actualProjectId = (projectId || params.id) as Id<"projects">;
  
  // Fetch real historical data from Convex - support share mode
  const keywordHistory = useQuery(
    api.keywordEngineScans.getKeywordHistory,
    isShareMode
      ? actualProjectId && keyword
        ? { keyword, projectId: actualProjectId, isShareMode: true, limit: 30 }
        : "skip"
      : user?._id && actualProjectId && keyword
        ? { keyword, projectId: actualProjectId, userId: user._id, limit: 30 }
        : "skip"
  );

  // Get all keyword data and find this specific keyword - pass share mode
  const { keywordDataWithRankings: allKeywordData } = useProjectData(actualProjectId, isShareMode);
  const keywordMetrics = allKeywordData?.find(k => k.keyword === keyword);
  
  // Use simple historical data system - pass share mode
  const historicalData = useKeywordHistory(actualProjectId, keyword, 30, isShareMode);
  
  // Filter historical data for chart display
  const chartData = React.useMemo(() => {
    if (!historicalData || historicalData.length === 0) {
      return [];
    }
    
    return historicalData
      .filter(item => 
        item.chatgpt !== null || 
        item.perplexity !== null || 
        item.claude !== null || 
        item.gemini !== null ||
        item.google_ai_overview !== null ||
        item.google_organic !== null
      );
  }, [historicalData]);
  
  // Simple metrics calculation - SAME source as keywords table
  const calculations = React.useMemo(() => {
    if (!keywordMetrics) {
      return {
        change: 0,
        comprehensiveAverage: 0,
        bestRank: 0,
        totalDataPoints: 0,
        totalScans: 0,
        hasData: false
      };
    }

    return {
      change: keywordMetrics.positionChange, // Keep original: negative = improvement (lower rank number)
      comprehensiveAverage: keywordMetrics.comprehensiveAverage || 0,
      bestRank: keywordMetrics.bestRank || 0,
      totalDataPoints: chartData.length,
      totalScans: keywordMetrics.totalScans,
      hasData: keywordMetrics.currentScanAverage !== null,
      // Additional data for display
      latestRankings: keywordMetrics.currentRankings,
      currentScanAverage: keywordMetrics.currentScanAverage,
      previousScanAverage: keywordMetrics.previousScanAverage
    };
  }, [chartData, keywordMetrics]);

  // Calculate position for tooltip
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;
      
      setPosition({
        top: buttonRect.top + scrollY - 320, // Position above button
        left: Math.max(16, buttonRect.left + scrollX - 200), // Center horizontally with padding
      });
    }
  }, [isOpen]);

  // Close tooltip when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isOpen && 
          tooltipRef.current && 
          !tooltipRef.current.contains(event.target as Node) &&
          buttonRef.current &&
          !buttonRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="sm"
        className="h-6 w-6 p-0 hover:bg-accent hover:text-accent-foreground cursor-pointer"
        title={`View historical trend for "${keyword}"`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <TrendingUp className="h-3 w-3" />
      </Button>

      {isOpen && (
        <div
          ref={tooltipRef}
          className="fixed z-50 w-96 bg-background border-2 border-primary/20 rounded-lg shadow-xl shadow-primary/10"
          style={{
            top: position.top + 48,
            left: position.left,
          }}
        >
          <Card className="border-0 shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  "{keyword}"
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              {/* Data Source Notice */}
              <div className="flex items-center justify-center py-2 px-3 bg-muted/30 rounded-md border border-muted">
                <p className="text-xs text-muted-foreground text-center break-words">
                  <span className="font-medium">Note:</span> Stats below show comprehensive averages across all scans, not just the latest scan
                </p>
              </div>

              {/* Loading State */}
              {keywordMetrics === undefined && (
                <div className="text-center py-6">
                  <div className="animate-pulse space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4 mx-auto"></div>
                    <div className="h-3 bg-muted rounded w-1/2 mx-auto"></div>
                  </div>
                </div>
              )}
              
              {/* No Data State */}
              {keywordMetrics !== undefined && chartData.length === 0 && (
                <div className="text-center py-6">
                  <p className="text-sm text-muted-foreground">No historical data available</p>
                  <p className="text-xs text-muted-foreground mt-1">Run more scans to see trends</p>
                </div>
              )}
              
              {/* Historical Data Display */}
              {chartData.length > 0 && (
                <>
                  {/* Live Summary Stats - SAME source as keywords table */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-2 bg-muted/20 rounded">
                      <p className="text-xs text-muted-foreground">Change</p>
                      <p className={`text-sm font-semibold ${calculations.change < 0 ? 'status-positive' : calculations.change > 0 ? 'status-negative' : 'text-muted-foreground'}`}>
                        {calculations.change < 0 ? Math.abs(calculations.change) : calculations.change > 0 ? `+${calculations.change}` : '—'}
                      </p>
                      <p className="text-xs text-muted-foreground">vs previous scan</p>
                    </div>
                    <div className="text-center p-2 bg-muted/20 rounded">
                      <p className="text-xs text-muted-foreground">Comprehensive Avg</p>
                      <p className="text-sm font-semibold text-foreground">
                        {calculations.hasData ? `#${Math.round(calculations.comprehensiveAverage * 10) / 10}` : '—'}
                      </p>
                      <p className="text-xs text-muted-foreground">all scans</p>
                    </div>
                  </div>
                  
                  {calculations.hasData && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="text-center p-2 bg-muted/10 rounded">
                          <p className="text-xs text-muted-foreground">Total Scans</p>
                          <p className="text-sm font-medium text-foreground">
                            {calculations.totalScans}
                          </p>
                          <p className="text-xs text-muted-foreground">across all engines</p>
                        </div>
                        <div className="text-center p-2 bg-muted/10 rounded">
                          <p className="text-xs text-muted-foreground">Best Ever</p>
                          <p className="text-sm font-medium status-positive">
                            #{calculations.bestRank}
                          </p>
                          <p className="text-xs text-muted-foreground">lowest rank</p>
                        </div>
                      </div>
                     
                    </>
                  )}

              {/* Compact Chart */}
              <div className="h-40">
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: 25, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="2 2" className="stroke-muted/50" />
                      <XAxis 
                        tick={false}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis 
                        domain={[1, 20]}
                        reversed={true}
                        tickFormatter={(value) => `#${value}`}
                        tick={{ fontSize: 10 }}
                        width={20}
                        axisLine={false}
                      />
                      <ChartTooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload) return null;
                          
                          return (
                            <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
                              <div className="text-sm font-medium text-foreground mb-2">Rankings</div>
                              <div className="space-y-1">
                                {Object.entries(chartConfig).map(([key, config]) => {
                                  const dataPoint = payload.find(p => p.dataKey === key);
                                  const value = dataPoint?.value;
                                  
                                  return (
                                    <div key={key} className="flex items-center gap-2">
                                      <div 
                                        className="w-2 h-2 rounded-full flex-shrink-0" 
                                        style={{ backgroundColor: config.color }}
                                      ></div>
                                      <span className="font-mono text-foreground text-xs">
                                        {value ? `#${value}` : '--'}
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        {config.label}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="chatgpt"
                        stroke={chartConfig.chatgpt.color}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="perplexity"
                        stroke={chartConfig.perplexity.color}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="claude"
                        stroke={chartConfig.claude.color}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="gemini"
                        stroke={chartConfig.gemini.color}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="google_ai_overview"
                        stroke={chartConfig.google_ai_overview.color}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="google_organic"
                        stroke={chartConfig.google_organic.color}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>

              {/* Compact Legend */}
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {Object.entries(chartConfig).map(([key, config]) => (
                  <div key={key} className="flex items-center gap-1 whitespace-nowrap">
                    <div 
                      className="w-2 h-2 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: config.color }}
                    ></div>
                    <span className="text-xs text-muted-foreground">{config.label}</span>
                  </div>
                ))}
              </div>
              
                  <p className="text-xs text-muted-foreground text-center">
                    Trends across {chartData.length} scans • Higher on chart = better rank
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
