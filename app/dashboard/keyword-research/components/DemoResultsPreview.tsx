"use client";

import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function DemoResultsPreview() {
  const rows = [
    { k: "best local seo software", ai: 480, g: 1250, kd: 18, trend: [2, 3, 5, 7, 9, 8, 6, 4] },
    { k: "ai seo tools", ai: 920, g: 8450, kd: 62, trend: [1, 2, 2, 3, 5, 7, 10, 8] },
    { k: "content optimizer", ai: 260, g: 1600, kd: 48, trend: [1, 1, 2, 3, 3, 4, 4, 3] },
    { k: "local seo software", ai: 120, g: 3200, kd: 71, trend: [1, 1, 2, 3, 5, 6, 5, 4] },
    { k: "rank tracker tool", ai: 80, g: 5400, kd: 77, trend: [1, 1, 1, 2, 3, 3, 3, 2] },
    { k: "seo content briefs", ai: 140, g: 650, kd: 23, trend: [1, 2, 2, 3, 4, 4, 5, 4] },
  ];

  return (
    <Card className="p-4 sm:p-6 shadow-none border-0 relative overflow-hidden pointer-events-none select-none mt-10">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/80 z-20" />
      <div className="mb-3">
        <h2 className="text-lg font-semibold opacity-30">Results (preview)</h2>
        <p className="text-sm text-muted-foreground opacity-30">
          AI Traffic Volume and trend
        </p>
      </div>
      <div className="blur-[3px] opacity-80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Keyword</TableHead>
              <TableHead className="text-center">AI Traffic Volume</TableHead>
              <TableHead className="text-center">Google Traffic Volume</TableHead>
              <TableHead className="text-center">Keyword Difficulty</TableHead>
              <TableHead className="text-right">Trend</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.k}>
                <TableCell className="font-medium">{r.k}</TableCell>
                <TableCell className="text-center">{r.ai}</TableCell>
                <TableCell className="text-center">{r.g}</TableCell>
                <TableCell className="text-center">
                  <span className="px-2 py-0.5 text-xs rounded-md bg-secondary/30 text-foreground">{r.kd}</span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-end justify-end gap-1 h-8">
                    {r.trend.map((t, i, arr) => {
                      const max = Math.max(...arr);
                      const h = Math.max(2, Math.round((t / max) * 24));
                      return (
                        <span
                          key={i}
                          className="w-1.5 bg-primary/60 rounded-sm"
                          style={{ height: `${h}px` }}
                        />
                      );
                    })}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="absolute inset-x-0 left-1/2 top-1/2 -translate-x-1/2 flex justify-center z-30">
        <span className="text-xs sm:text-sm bg-primary/5 text-primary border border-primary/50 rounded-full px-5 backdrop-blur-xl py-1">
          Search for some keywords to start seeing real data
        </span>
      </div>
    </Card>
  );
}
