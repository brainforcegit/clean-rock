"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
    <Card className="relative overflow-hidden border border-dashed border-border/80 bg-muted/30 p-6 text-center">
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background/70 to-background" />
      <div className="relative space-y-4">
        <div className="space-y-2">
          <Badge variant="outline" className="uppercase tracking-wide text-xs">
            Demo preview
          </Badge>
          <h2 className="text-lg font-semibold text-foreground">
            No sentiment history yet
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Run your first sentiment analysis to see real AI opinions, review snippets, and citations for your brand.
          </p>
        </div>
        <div className="mx-auto w-full max-w-xl rounded-xl border border-dashed border-border/60 bg-background/80 p-4 shadow-sm">
          <p className="text-xs text-muted-foreground mb-3">
            Example output — results will populate instantly after your first scan.
          </p>
          <Table>
            <TableHeader>
              <TableRow className="text-xs">
                <TableHead>Engine</TableHead>
                <TableHead>Sentiment</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Reviews</TableHead>
                <TableHead>Citations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.engine} className="text-xs text-muted-foreground/80">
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
    </Card>
  );
}
