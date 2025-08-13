"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface RankingPerformanceChartProps {
  timeFilter: string;
  setTimeFilter: (value: string) => void;
  rankingTrendData: Array<{
    date: string;
    ChatGPT: number;
    Perplexity: number;
    Claude: number;
    Gemini: number;
    keywords: number;
  }>;
}

const chartConfig = {
  ChatGPT: {
    label: "ChatGPT",
    color: "hsl(0 0% 95%)", // Off-white for OpenAI (better visibility on dark)
  },
  Perplexity: {
    label: "Perplexity", 
    color: "hsl(250 84% 54%)", // Purple for Perplexity
  },
  Claude: {
    label: "Claude",
    color: "hsl(45 93% 58%)", // Amber
  },
  Gemini: {
    label: "Gemini",
    color: "hsl(var(--accent))", // Accent color
  },
}

export default function RankingPerformanceChart({ 
  timeFilter, 
  setTimeFilter, 
  rankingTrendData 
}: RankingPerformanceChartProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-light">Search Engine Rankings Over Time</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              Track your brand's ranking performance across different AI search engines (higher bars = better rankings)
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
        <ChartContainer config={chartConfig} className="h-[300px] aspect-auto">
          <BarChart 
            data={rankingTrendData} 
            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          >
            <defs>
              <linearGradient id="gradientChatGPT" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(0 0% 95%)" stopOpacity={0.8} />
                <stop offset="100%" stopColor="hsl(0 0% 95%)" stopOpacity={0.2} />
              </linearGradient>
              <linearGradient id="gradientPerplexity" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(250 84% 54%)" stopOpacity={0.8} />
                <stop offset="100%" stopColor="hsl(250 84% 54%)" stopOpacity={0.2} />
              </linearGradient>
              <linearGradient id="gradientClaude" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(45 93% 58%)" stopOpacity={0.8} />
                <stop offset="100%" stopColor="hsl(45 93% 58%)" stopOpacity={0.2} />
              </linearGradient>
              <linearGradient id="gradientGemini" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.8} />
                <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0.2} />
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
              domain={[0, 5]}
              tickFormatter={(value) => {
                const ranking = 6 - Math.round(value);
                return ranking >= 1 && ranking <= 5 ? `#${ranking}` : '';
              }}
              ticks={[1, 2, 3, 4, 5]}
            />
            <ChartTooltip 
              cursor={false}
              content={
                <ChartTooltipContent 
                  formatter={(value, name) => [
                    `#${(6 - Number(value)).toFixed(1)}`, 
                    chartConfig[name as keyof typeof chartConfig]?.label || name
                  ]}
                />
              } 
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar 
              dataKey="ChatGPT" 
              fill="url(#gradientChatGPT)"
              radius={[2, 2, 0, 0]}
              maxBarSize={25}
            />
            <Bar 
              dataKey="Perplexity" 
              fill="url(#gradientPerplexity)"
              radius={[2, 2, 0, 0]}
              maxBarSize={25}
            />
            <Bar 
              dataKey="Claude" 
              fill="url(#gradientClaude)"
              radius={[2, 2, 0, 0]}
              maxBarSize={25}
            />
            <Bar 
              dataKey="Gemini" 
              fill="url(#gradientGemini)"
              radius={[2, 2, 0, 0]}
              maxBarSize={25}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}