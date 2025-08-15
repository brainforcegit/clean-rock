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
  rankingTrendData: Array<{
    date: string;
    ChatGPT: number | null;
    Perplexity: number | null;
    Claude: number | null;
    Gemini: number | null;
    keywords: number;
  }>;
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
  rankingTrendData 
}: AnalyticsSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-light">Ranking Distribution</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Distribution of keyword rankings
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
              />
              <YAxis 
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-light">Keywords Growth</CardTitle>
              <p className="text-sm text-muted-foreground font-light">
                Number of tracked keywords over time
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
          <ChartContainer config={growthChartConfig} className="h-[250px] aspect-auto">
            <LineChart data={rankingTrendData} margin={{ top: 20, right: 0, left: 0, bottom: 20 }}>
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
              />
              <YAxis 
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
                domain={[40, 46]}
              />
              <ChartTooltip 
                cursor={false}
                content={<ChartTooltipContent formatter={(value) => [`${value}`, 'Keywords']} />}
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
        </CardContent>
      </Card>
    </div>
  );
}