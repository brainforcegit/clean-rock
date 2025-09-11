"use client";

import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export type KeywordResult = {
  keyword: string;
  volume: number | null;
  monthly?: { year: number; month: number; volume: number }[];
};

interface KeywordResultsTableProps {
  results: KeywordResult[];
  loading?: boolean;
  statusText?: string | null;
}

export default function KeywordResultsTable({ results, loading, statusText }: KeywordResultsTableProps) {
  if (loading) {
    return (
      <Card className="p-4 sm:p-6">
        <div className="mb-3">
          <h2 className="text-lg font-semibold">Results</h2>
          <p className="text-sm text-muted-foreground">{statusText || "Processing…"}</p>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </Card>
    );
  }
  if (!results || results.length === 0) return null;
  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-3">
        <h2 className="text-lg font-semibold">Results</h2>
        <p className="text-sm text-muted-foreground">AI Traffic Volume (raw) and trend</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Keyword</TableHead>
            <TableHead className="text-right">AI Traffic Volume</TableHead>
            <TableHead className="text-right">Trend</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((r) => (
            <TableRow key={r.keyword}>
              <TableCell className="font-medium">{r.keyword}</TableCell>
              <TableCell className="text-right">{r.volume ?? "—"}</TableCell>
              <TableCell className="text-right">
                {r.monthly && r.monthly.length > 0 ? (
                  <div className="flex items-end justify-end gap-1 h-8">
                    {r.monthly.map((m, idx) => {
                      const max = Math.max(...r.monthly!.map(x => x.volume || 0), 1);
                      const h = Math.max(2, Math.round((m.volume / max) * 24));
                      return <span key={idx} className="w-1.5 bg-primary/70 rounded-sm" style={{ height: `${h}px` }} />
                    })}
                  </div>
                ) : (
                  "—"
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
