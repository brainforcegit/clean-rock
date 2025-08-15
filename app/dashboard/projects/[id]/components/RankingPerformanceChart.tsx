"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { BarChart3, TrendingUp } from "lucide-react";

interface RankingPerformanceChartProps {
  timeFilter: string;
  setTimeFilter: (value: string) => void;
  rankingTrendData: Array<{
    date: string;
    ChatGPT: number | null;
    Perplexity: number | null;
    Claude: number | null;
    Gemini: number | null;
    keywords: number;
  }>;
  availableEngines: string[];
  yAxisRange: { min: number; max: number };
  isLoading?: boolean;
  hasData?: boolean;
}

const chartConfig = {
  ChatGPT: {
    label: "ChatGPT",
    color: "hsl(210 40% 75%)", // Soft blue-gray
  },
  Perplexity: {
    label: "Perplexity", 
    color: "hsl(270 30% 65%)", // Muted purple
  },
  Claude: {
    label: "Claude",
    color: "hsl(45 50% 70%)", // Soft amber
  },
  Gemini: {
    label: "Gemini",
    color: "hsl(340 35% 65%)", // Muted pink
  },
}

export default function RankingPerformanceChart({ 
  timeFilter, 
  setTimeFilter, 
  rankingTrendData,
  availableEngines,
  yAxisRange,
  isLoading = false,
  hasData = false
}: RankingPerformanceChartProps) {
  const [chartType, setChartType] = useState<"bar" | "line">("bar");
  return (
    <Card>
      <CardHeader>
        <div className="space-y-4">
          <div>
            <CardTitle className="text-lg sm:text-xl font-light">Search Engine Rankings Over Time</CardTitle>
            <p className="text-xs sm:text-sm text-muted-foreground font-light mt-1">
              Track your brand's ranking performance across different AI search engines ({chartType === "bar" ? "higher bars = better rankings" : "lower points = better rankings"})
            </p>
          </div>
          
          {/* Mobile Layout */}
          <div className="flex flex-col sm:hidden gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Chart Type:</span>
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                <Button
                  variant={chartType === "bar" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setChartType("bar")}
                  className="h-7 px-2"
                >
                  <BarChart3 className="h-3 w-3" />
                </Button>
                <Button
                  variant={chartType === "line" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setChartType("line")}
                  className="h-7 px-2"
                >
                  <TrendingUp className="h-3 w-3" />
                </Button>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Time Period:</span>
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="w-36">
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

          {/* Desktop Layout */}
          <div className="hidden sm:flex items-center justify-between">
            <div></div>
            <div className="flex items-center gap-3">
              {/* Chart Type Toggle */}
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                <Button
                  variant={chartType === "bar" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setChartType("bar")}
                  className="h-8 px-3"
                >
                  <BarChart3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={chartType === "line" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setChartType("line")}
                  className="h-8 px-3"
                >
                  <TrendingUp className="h-4 w-4" />
                </Button>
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
          </div>
        </div>
      </CardHeader>
      <CardContent className="pl-0">
        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center">
            <div className="text-center">
              <div className="animate-pulse">
                <div className="h-4 bg-muted rounded w-32 mx-auto mb-2"></div>
                <div className="h-3 bg-muted rounded w-24 mx-auto"></div>
              </div>
            </div>
          </div>
        ) : !hasData ? (
          <div className="h-[300px] flex items-center justify-center">
            <div className="text-center">
              <p className="text-muted-foreground mb-2">No ranking data available</p>
              <p className="text-sm text-muted-foreground">Run some scans to see ranking trends</p>
            </div>
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[250px] sm:h-[300px] aspect-auto">
          {chartType === "bar" ? (
            <BarChart 
              data={rankingTrendData} 
              margin={{ top: 20, right: 5, left: 5, bottom: 20 }}
            >
              <defs>
                {/* Subtle diagonal pattern for texture */}
                <pattern id="diagonalHatch" patternUnits="userSpaceOnUse" width="4" height="4">
                  <path d="M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2" stroke="currentColor" strokeWidth="0.3" opacity="0.1"/>
                </pattern>
                
                <linearGradient id="gradientChatGPT" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(210 40% 75%)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="hsl(210 40% 75%)" stopOpacity={0.3} />
                </linearGradient>
                <linearGradient id="gradientPerplexity" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(270 30% 65%)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="hsl(270 30% 65%)" stopOpacity={0.3} />
                </linearGradient>
                <linearGradient id="gradientClaude" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(45 50% 70%)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="hsl(45 50% 70%)" stopOpacity={0.3} />
                </linearGradient>
                <linearGradient id="gradientGemini" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(340 35% 65%)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="hsl(340 35% 65%)" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis 
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={10}
                interval="preserveStartEnd"
              />
              <YAxis 
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={10}
                domain={[0, yAxisRange.max]}
                tickFormatter={(value) => {
                  if (value === 0) return '';
                  // Convert inverted value back to ranking for display
                  const ranking = 21 - value;
                  return ranking > 0 ? `#${ranking}` : '';
                }}
              />
              <ChartTooltip 
                cursor={false}
                content={
                  <ChartTooltipContent 
                    formatter={(value, name, props) => {
                      // Get the raw ranking value for display
                      const rawKey = `${name}_raw` as keyof typeof props.payload;
                      const rawValue = props.payload?.[rawKey];
                      return [
                        rawValue ? `#${Number(rawValue).toFixed(1)}` : 'No data', 
                        `   ${chartConfig[name as keyof typeof chartConfig]?.label || name}`
                      ];
                    }}
                  />
                } 
              />
              {availableEngines.includes("ChatGPT") && (
                <Bar 
                  dataKey="ChatGPT" 
                  fill="url(#gradientChatGPT)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={18}
                />
              )}
              {availableEngines.includes("Perplexity") && (
                <Bar 
                  dataKey="Perplexity" 
                  fill="url(#gradientPerplexity)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={18}
                />
              )}
              {availableEngines.includes("Claude") && (
                <Bar 
                  dataKey="Claude" 
                  fill="url(#gradientClaude)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={18}
                />
              )}
              {availableEngines.includes("Gemini") && (
                <Bar 
                  dataKey="Gemini" 
                  fill="url(#gradientGemini)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={18}
                />
              )}
            </BarChart>
          ) : (
            <LineChart 
              data={rankingTrendData} 
              margin={{ top: 20, right: 5, left: 5, bottom: 20 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
              <XAxis 
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={10}
                interval="preserveStartEnd"
              />
              <YAxis 
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={10}
                domain={[1, 20]}
                tickFormatter={(value) => `#${Math.round(value)}`}
                reversed={true}
              />
              <ChartTooltip 
                content={
                  <ChartTooltipContent 
                    formatter={(value, name) => [
                      value ? `#${Number(value).toFixed(1)}` : 'No data', 
                      `   ${chartConfig[name as keyof typeof chartConfig]?.label || name}`
                    ]}
                  />
                } 
              />
              {availableEngines.includes("ChatGPT") && (
                <Line 
                  dataKey="ChatGPT_raw" 
                  stroke="hsl(210 40% 75%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(210 40% 75%)", strokeWidth: 0, r: 4 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  connectNulls={false}
                />
              )}
              {availableEngines.includes("Perplexity") && (
                <Line 
                  dataKey="Perplexity_raw" 
                  stroke="hsl(270 30% 65%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(270 30% 65%)", strokeWidth: 0, r: 4 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  connectNulls={false}
                />
              )}
              {availableEngines.includes("Claude") && (
                <Line 
                  dataKey="Claude_raw" 
                  stroke="hsl(45 50% 70%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(45 50% 70%)", strokeWidth: 0, r: 4 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  connectNulls={false}
                />
              )}
              {availableEngines.includes("Gemini") && (
                <Line 
                  dataKey="Gemini_raw" 
                  stroke="hsl(340 35% 65%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(340 35% 65%)", strokeWidth: 0, r: 4 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  connectNulls={false}
                />
              )}
            </LineChart>
          )}
          </ChartContainer>
        )}
        
        {/* Dynamic Legend - Only show engines with data */}
        {hasData && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 pt-3">
            {availableEngines.includes("ChatGPT") && (
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "hsl(210 40% 75%)" }}></div>
                <span className="text-xs text-muted-foreground">ChatGPT</span>
              </div>
            )}
            {availableEngines.includes("Perplexity") && (
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "hsl(270 30% 65%)" }}></div>
                <span className="text-xs text-muted-foreground">Perplexity</span>
              </div>
            )}
            {availableEngines.includes("Claude") && (
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "hsl(45 50% 70%)" }}></div>
                <span className="text-xs text-muted-foreground">Claude</span>
              </div>
            )}
            {availableEngines.includes("Gemini") && (
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "hsl(340 35% 65%)" }}></div>
                <span className="text-xs text-muted-foreground">Gemini</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}