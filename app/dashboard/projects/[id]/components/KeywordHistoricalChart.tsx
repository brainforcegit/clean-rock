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
import { useProjectKeywordData, useKeywordHistoricalData } from "../logic/useProjectKeywordData";

interface KeywordHistoricalChartProps {
  keyword: string;
  projectId?: string;
}

const chartConfig = {
  chatgpt: {
    label: "ChatGPT",
    color: "hsl(210 40% 75%)",
  },
  perplexity: {
    label: "Perplexity", 
    color: "hsl(270 30% 65%)",
  },
  claude: {
    label: "Claude",
    color: "hsl(45 50% 70%)",
  },
  gemini: {
    label: "Gemini",
    color: "hsl(340 35% 65%)",
  },
};

export default function KeywordHistoricalChart({ keyword, projectId }: KeywordHistoricalChartProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const params = useParams();
  const user = useCurrentConvexUser();
  
  const actualProjectId = (projectId || params.id) as Id<"projects">;
  
  // Fetch real historical data from Convex
  const keywordHistory = useQuery(
    api.keywordEngineScans.getKeywordHistory,
    user?._id && actualProjectId && keyword
      ? { keyword, projectId: actualProjectId, userId: user._id, limit: 30 }
      : "skip"
  );

  // Get all keyword data and find this specific keyword
  const allKeywordData = useProjectKeywordData(actualProjectId);
  const keywordMetrics = allKeywordData?.find(k => k.keyword === keyword);
  
  // Use simple historical data system  
  const historicalData = useKeywordHistoricalData(actualProjectId, keyword);
  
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
        item.gemini !== null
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
        className="h-6 w-6 p-0 hover:bg-muted"
        title={`View historical trend for "${keyword}"`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <TrendingUp className="h-3 w-3 text-muted-foreground" />
      </Button>

      {isOpen && (
        <div
          ref={tooltipRef}
          className="fixed z-50 w-96 bg-background border border-border rounded-lg shadow-xl"
          style={{
            top: position.top,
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
                      <p className={`text-sm font-semibold ${calculations.change < 0 ? 'text-green-600' : calculations.change > 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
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
                          <p className="text-sm font-medium text-green-600">
                            #{calculations.bestRank}
                          </p>
                          <p className="text-xs text-muted-foreground">lowest rank</p>
                        </div>
                      </div>
                      
                      {keywordMetrics && (calculations.currentScanAverage || calculations.previousScanAverage) && (
                        <div className="grid grid-cols-2 gap-3 mt-2">
                          <div className="text-center p-2 bg-muted/10 rounded">
                            <p className="text-xs text-muted-foreground">Previous Scan</p>
                            <p className="text-sm font-medium text-blue-600">
                              {calculations.previousScanAverage ? `#${Math.round(calculations.previousScanAverage * 10) / 10}` : '—'}
                            </p>
                            <p className="text-xs text-muted-foreground">baseline</p>
                          </div>
                          <div className="text-center p-2 bg-muted/10 rounded">
                            <p className="text-xs text-muted-foreground">Current Scan</p>
                            <p className="text-sm font-medium text-orange-600">
                              {calculations.currentScanAverage ? `#${Math.round(calculations.currentScanAverage * 10) / 10}` : '—'}
                            </p>
                            <p className="text-xs text-muted-foreground">latest</p>
                          </div>
                        </div>
                      )}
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
                        content={
                          <ChartTooltipContent
                            formatter={(value, name) => [
                              `#${value}`,
                              chartConfig[name as keyof typeof chartConfig]?.label || name
                            ]}
                          />
                        }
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
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>

              {/* Compact Legend */}
              <div className="flex items-center justify-center gap-3">
                {Object.entries(chartConfig).map(([key, config]) => (
                  <div key={key} className="flex items-center gap-1">
                    <div 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: config.color }}
                    ></div>
                    <span className="text-xs text-muted-foreground">{config.label}</span>
                  </div>
                ))}
              </div>
              
                  <p className="text-xs text-muted-foreground text-center">
                    Trends across {chartData.length} scans • Lower on chart = better rank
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