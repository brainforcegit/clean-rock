"use client";

import { Card } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { PieChart, Pie, Cell } from "recharts";

interface ReviewSentimentPieProps {
  data: { label: string; value: number }[];
}

const chartConfig = {
  positive: {
    label: "Positive",
    color: "hsl(151 82% 46%)",
  },
  neutral: {
    label: "Neutral",
    color: "hsl(220 14% 75%)",
  },
  negative: {
    label: "Negative",
    color: "hsl(355 78% 56%)",
  },
} as const;

export function ReviewSentimentPie({ data }: ReviewSentimentPieProps) {
  const total = data.reduce((acc, item) => acc + item.value, 0);

  return (
    <Card className="p-4 sm:p-6 h-full">
      <div className="mb-2 space-y-0.5">
        <h3 className="text-md font-semibold">Customer review mix</h3>
        <p className="text-sm text-muted-foreground">
          Distribution of classified reviews across every engine.
        </p>
      </div>
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">
          No customer reviews were extracted for this scan.
        </p>
      ) : (
        <div className="flex h-[240px] flex-col items-center justify-center">
          <ChartContainer config={chartConfig} className="h-[200px] w-[200px]">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius={60}
                strokeWidth={10}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={
                      chartConfig[entry.label as keyof typeof chartConfig]
                        ?.color
                    }
                  />
                ))}
              </Pie>
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideIndicator />}
              />
            </PieChart>
          </ChartContainer>
          <div className="mt-4 flex items-center gap-4 text-xs font-medium text-muted-foreground">
            {data.map((entry) => (
              <div
                key={entry.label}
                className="flex items-center gap-1 capitalize"
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      chartConfig[entry.label as keyof typeof chartConfig]
                        ?.color,
                  }}
                />
                {entry.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
