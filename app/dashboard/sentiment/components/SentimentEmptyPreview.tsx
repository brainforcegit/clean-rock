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
    <Card className="relative overflow-hidden border-0 shadow-none mt-6 pointer-events-none select-none">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/80 z-20" />
      <div className="mb-3">
        <h2 className="text-lg font-semibold opacity-30">Sentiment results (preview)</h2>
        <p className="text-sm text-muted-foreground opacity-30">
          Engines, AI opinions, and citations will appear after your first scan
        </p>
      </div>
      <div className="blur-[3px] opacity-80">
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
                <TableCell className="font-medium">{row.engine}</TableCell>
                <TableCell>{row.sentiment}</TableCell>
                <TableCell>{row.confidence}</TableCell>
                <TableCell>{row.reviews}</TableCell>
                <TableCell>{row.citations}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="absolute inset-x-0 left-1/2 top-1/2 -translate-x-1/2 flex justify-center z-30">
        <span className="text-xs sm:text-sm bg-primary/5 text-primary border border-primary/40 rounded-full px-4 py-1 backdrop-blur-sm">
          Run a sentiment report to unlock live AI opinions
        </span>
      </div>
    </Card>
  );
}
