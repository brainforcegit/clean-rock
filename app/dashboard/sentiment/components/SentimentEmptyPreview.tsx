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

export function SentimentEmptyPreview() {
  const rows = [
    { engine: "ChatGPT", sentiment: "Positive", confidence: "85%", reviews: "10 good", citations: "5" },
    { engine: "Claude", sentiment: "Neutral", confidence: "62%", reviews: "4 mixed", citations: "3" },
    { engine: "Gemini", sentiment: "Positive", confidence: "78%", reviews: "6 good", citations: "7" },
    { engine: "Perplexity", sentiment: "Negative", confidence: "55%", reviews: "5 bad", citations: "2" },
  ];

  return (
    <Card className="relative overflow-hidden border border-dashed border-border/80 bg-card/60 p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background/80 to-background opacity-95" />
      <div className="relative space-y-3 text-xs text-muted-foreground">
        <div>
          <h3 className="text-sm font-semibold text-foreground/70">Sample sentiment snapshot</h3>
          <p className="text-xs">Run your first report to unlock real AI perception data.</p>
        </div>
        <div className="rounded-lg border border-border/40 bg-background/60 blur-[0.5px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Engine</TableHead>
                <TableHead>Sentiment</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Reviews</TableHead>
                <TableHead>Citations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.engine}>
                  <TableCell>{row.engine}</TableCell>
                  <TableCell>{row.sentiment}</TableCell>
                  <TableCell>{row.confidence}</TableCell>
                  <TableCell>{row.reviews}</TableCell>
                  <TableCell>{row.citations}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-background/80 to-background" />
    </Card>
  );
}
