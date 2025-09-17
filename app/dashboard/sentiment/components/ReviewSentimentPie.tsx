"use client";

import { Card } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell } from "recharts";

interface ReviewSentimentPieProps {
  data: { label: string; value: number }[];
}

const chartConfig = {
  positive: { label: "Positive", color: "hsl(151 82% 46%)" },
  neutral: { label: "Neutral", color: "hsl(220 14% 75%)" },
  negative: { label: "Negative", color: "hsl(355 78% 56%)" },
} as const;

export function ReviewSentimentPie({ data }: ReviewSentimentPieProps) {
  const total = data.reduce((acc, item) => acc + item.value, 0);

  return (
    <Card className="p-4 sm:p-6 h-full flex flex-col">
      <div className="mb-2 space-y-0.5">
        <h3 className="text-md font-semibold">User review ratio</h3>
        <p className="text-sm text-muted-foreground">Distribution of classified user reviews.</p>
      </div>
      {total === 0 ? (
        <div className="flex-1 flex items-center text-sm text-muted-foreground">No user reviews were extracted for this scan.</div>
      ) : (
        <>
          <div className="flex-1">
            <ChartContainer config={chartConfig} className="h-full w-full aspect-auto">
              <BarChart data={data} margin={{ top: 8, right: 12, left: 12, bottom: 4 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={24} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {data.map((entry) => (
                    <Cell
                      key={entry.label}
                      fill={chartConfig[entry.label as keyof typeof chartConfig]?.color}
                    />
                  ))}
                </Bar>
                <ChartTooltip cursor={{ fill: "rgba(127,127,127,0.08)" }} content={<ChartTooltipContent />} />
              </BarChart>
            </ChartContainer>
          </div>
          <div className="mt-0 flex items-center gap-4 text-xs font-medium text-muted-foreground">
            {data.map((entry) => (
              <div key={entry.label} className="flex items-center gap-1 capitalize">
                <span
                  className="inline-block h-2 w-2 rounded-[2px]"
                  style={{ backgroundColor: chartConfig[entry.label as keyof typeof chartConfig]?.color }}
                />
                {entry.label}
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
