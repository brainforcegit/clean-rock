"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';

interface AnalyticsSectionProps {
  timeFilter: string;
  setTimeFilter: (value: string) => void;
  rankingDistributionData: Array<{
    position: string;
    count: number;
    percentage: number;
    color: string;
  }>;
  keywordsGrowthData: Array<{
    date: string;
    keywords: number;
    scans: number;
  }>;
  growthYAxisRange: { min: number; max: number };
  isLoading?: boolean;
  distributionHasData?: boolean;
  growthHasData?: boolean;
}

const distributionChartConfig = {
  count: {
    label: "Keywords",
    color: "hsl(var(--accent))",
  },
}

const growthChartConfig = {
  keywords: {
    label: "Keywords",
    color: "hsl(var(--primary))",
  },
}

export default function AnalyticsSection({ 
  timeFilter, 
  setTimeFilter, 
  rankingDistributionData, 
  keywordsGrowthData,
  growthYAxisRange,
  isLoading = false,
  distributionHasData = false,
  growthHasData = false
}: AnalyticsSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-light">Keyword Ranking Distribution</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Distribution of keywords by their average ranking position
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
        <CardContent className="pl-0 pr-10">
          {isLoading ? (
            <div className="h-[250px] flex items-center justify-center">
              <div className="text-center">
                <div className="animate-pulse">
                  <div className="h-4 bg-muted rounded w-32 mx-auto mb-2"></div>
                  <div className="h-3 bg-muted rounded w-24 mx-auto"></div>
                </div>
              </div>
            </div>
          ) : !distributionHasData ? (
            <div className="h-[250px] flex items-center justify-center">
              <div className="text-center">
                <p className="text-muted-foreground mb-2">No ranking data available</p>
                <p className="text-sm text-muted-foreground">Run some scans to see keyword ranking distribution</p>
              </div>
            </div>
          ) : (
            <ChartContainer config={distributionChartConfig} className="h-[250px] aspect-auto">
              <BarChart data={rankingDistributionData} margin={{ top: 20, right: 10, left: 10, bottom: 20 }}>
                <defs>
                  <linearGradient id="gradientDistribution" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0.2} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis 
                  dataKey="position"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                  label={{ value: 'Ranking Position', position: 'insideBottom', offset: -15, style: { textAnchor: 'middle', fontSize: '11px', fill: 'hsl(var(--muted-foreground))' } }}
                />
                <YAxis 
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                  label={{ value: 'Number of Keywords', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: '11px', fill: 'hsl(var(--muted-foreground))' } }}
                />
                <ChartTooltip 
                  cursor={false}
                  content={
                    <ChartTooltipContent 
                      formatter={(value, name) => [
                        name === 'count' ? `${value} keywords` : `${value}%`,
                        name === 'count' ? 'Keywords' : 'Percentage'
                      ]}
                    />
                  }
                />
                <Bar 
                  dataKey="count" 
                  fill="url(#gradientDistribution)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-light">Keywords Scanned per Run</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Number of keywords processed in each scan run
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
        <CardContent className="pr-16 pl-0">
          {isLoading ? (
            <div className="h-[250px] flex items-center justify-center">
              <div className="text-center">
                <div className="animate-pulse">
                  <div className="h-4 bg-muted rounded w-32 mx-auto mb-2"></div>
                  <div className="h-3 bg-muted rounded w-24 mx-auto"></div>
                </div>
              </div>
            </div>
          ) : !growthHasData ? (
            <div className="h-[250px] flex items-center justify-center">
              <div className="text-center">
                <p className="text-muted-foreground mb-2">No scan data available</p>
                <p className="text-sm text-muted-foreground">Run some scans to see keywords processed per run</p>
              </div>
            </div>
          ) : (
            <ChartContainer config={growthChartConfig} className="h-[250px] aspect-auto">
              <LineChart data={keywordsGrowthData} margin={{ top: 20, right: 0, left: 0, bottom: 20 }}>
                <defs>
                  <linearGradient id="gradientGrowth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis 
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                  label={{ value: 'Scan Run', position: 'insideBottom', offset: -15, style: { textAnchor: 'middle', fontSize: '11px', fill: 'hsl(var(--muted-foreground))' } }}
                />
                <YAxis 
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                  domain={[growthYAxisRange.min, growthYAxisRange.max]}
                  label={{ value: 'Keywords Processed', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: '11px', fill: 'hsl(var(--muted-foreground))' } }}
                />
                <ChartTooltip 
                  cursor={false}
                  content={<ChartTooltipContent formatter={(value) => [`${value}`, 'Keywords Processed']} />}
                />
                <Line
                  type="monotone"
                  dataKey="keywords"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  fill="url(#gradientGrowth)"
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 5, stroke: 'hsl(var(--primary))', strokeWidth: 2, fill: 'hsl(var(--primary))' }}
                />
              </LineChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}