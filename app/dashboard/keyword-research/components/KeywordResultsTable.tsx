"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown, CheckCircle, Loader2 } from "lucide-react";

export type KeywordResult = {
  keyword: string;
  volume: number | null;
  monthly?: { year: number; month: number; volume: number }[];
  googleVolume?: number | null;
  googleDifficulty?: number | null;
};

interface KeywordResultsTableProps {
  results: KeywordResult[];
  loading?: boolean;
  statusText?: string | null;
  onExploreRelated?: () => void;
  exploreLoading?: boolean;
}

type SortKey = "volume" | "trend";
type SortOrder = "asc" | "desc";

export default function KeywordResultsTable({
  results,
  loading,
  statusText,
  onExploreRelated,
  exploreLoading,
}: KeywordResultsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("volume");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const sorted = useMemo(() => {
    const data = [...(results || [])];
    const metric = (r: KeywordResult) => {
      if (sortKey === "volume") return r.volume || 0;
      // trend metric: last - first (growth)
      const m = r.monthly;
      if (!m || m.length < 2) return 0;
      return (m[m.length - 1].volume || 0) - (m[0].volume || 0);
    };
    data.sort((a, b) => {
      const aa = metric(a);
      const bb = metric(b);
      return sortOrder === "asc" ? aa - bb : bb - aa;
    });
    return data;
  }, [results, sortKey, sortOrder]);
  if (loading) {
    return (
      <Card className="p-4 sm:p-6">
        <div className="mb-3">
          <h2 className="text-lg font-semibold">Results</h2>
          <p className="text-sm text-muted-foreground">
            {statusText || "Processing…"}
          </p>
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
    <Card className="relative z-0 p-4 sm:p-6">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Results</h2>
          <p className="text-sm text-muted-foreground">
            AI Traffic Volume (raw) and trend
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8">
              Sort: {sortKey === "volume" ? "Traffic" : "Trend"} •{" "}
              {sortKey === "trend"
                ? sortOrder === "desc"
                  ? "Shrinking"
                  : "Growing"
                : sortOrder === "desc"
                  ? "High to Low"
                  : "Low to High"}
              <ChevronDown className="ml-1 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                setSortKey("volume");
                setSortOrder("desc");
              }}
            >
              Traffic • High to Low
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSortKey("volume");
                setSortOrder("asc");
              }}
            >
              Traffic • Low to High
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                setSortKey("trend");
                setSortOrder("asc");
              }}
            >
              Trend • Growing
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSortKey("trend");
                setSortOrder("desc");
              }}
            >
              Trend • Shrinking
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {/* Verification badge */}
      <div className="flex items-center justify-center w-full mb-0">
        <div className="flex items-center justify-center gap-1 px-2 py-1 pt-0.5 rounded-md verification-badge relative overflow-hidden">
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-background/30 to-transparent"></div>
          <CheckCircle className="h-3 w-3 mt-1" strokeWidth={2} />
          <div>
            <span className="text-xs font-semibold">Verified by</span>
            <a
              href="https://trackings.ai"
              className="text-xs font-semibold ml-1"
            >
              trackings.ai
            </a>
          </div>
        </div>
      </div>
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
          {sorted.map((r, index) => (
            <TableRow key={r.keyword + "" + index}>
              <TableCell className="font-medium">{r.keyword}</TableCell>
              <TableCell className="text-center">{r.volume ?? "—"}</TableCell>
              <TableCell className="text-center">
                {r.googleVolume ?? "—"}
              </TableCell>
              <TableCell className="text-center">
                {typeof r.googleDifficulty === "number" ? (
                  <span
                    className={(() => {
                      const kd = r.googleDifficulty as number;
                      if (kd < 25)
                        return "px-2 py-1 text-xs rounded-none bg-accent/20 text-accent-foreground";
                      if (kd >= 50 && kd < 75)
                        return "px-2 py-1 text-xs rounded-none bg-secondary/30 text-foreground";
                      if (kd >= 75)
                        return "px-2 py-1 text-xs rounded-none bg-destructive/10 text-destructive";
                      return "px-2 py-1 text-xs rounded-md bg-muted text-foreground";
                    })()}
                  >
                    {r.googleDifficulty}
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="text-right">
                {r.monthly && r.monthly.length > 0 ? (
                  <div className="flex items-end justify-end gap-1 h-8">
                    {r.monthly.map((m, idx) => {
                      const max = Math.max(
                        ...r.monthly!.map((x) => x.volume || 0),
                        1,
                      );
                      const h = Math.max(2, Math.round((m.volume / max) * 24));
                      return (
                        <span
                          key={idx}
                          className="w-1.5 bg-primary/70 rounded-sm"
                          style={{ height: `${h}px` }}
                        />
                      );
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

      {/* CTA + blurred related preview */}
      <div className="mt-4 flex items-center justify-center absolute bottom-24 z-30 left-1/2 -translate-x-1/2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-3 border border-dashed border-primary hover:bg-primary/10 hover:text-primary"
          onClick={onExploreRelated}
          disabled={exploreLoading}
        >
          {exploreLoading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Exploring…
            </span>
          ) : (
            <>
              Explore Related Keywords{" "}
              <span className="text-xs opacity-60 font-medium">
                (Max 10 Results, 5 Credits per Keyword)
              </span>
            </>
          )}
        </Button>
      </div>
      <div className="relative overflow-hidden pointer-events-none select-none border-t-1 pt-6">
        <div className="absolute inset-0 bg-gradient-to-b from-background/0 z-20 to-background" />
        <div className="blur-[5.5px] opacity-85">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Keyword</TableHead>
                <TableHead className="text-center">AI Traffic Volume</TableHead>
                <TableHead className="text-center">
                  Google Traffic Volume
                </TableHead>
                <TableHead className="text-center">
                  Keyword Difficulty
                </TableHead>
                <TableHead className="text-right">Trend</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                {
                  k: "keyword research tips",
                  ai: 520,
                  g: 4300,
                  kd: 42,
                  t: [1, 2, 3, 4, 4, 5, 6, 5],
                },
                {
                  k: "seo rank tracker",
                  ai: 180,
                  g: 6200,
                  kd: 68,
                  t: [1, 1, 2, 3, 3, 3, 2, 2],
                },
                {
                  k: "best onpage seo",
                  ai: 260,
                  g: 2100,
                  kd: 34,
                  t: [1, 2, 3, 3, 4, 5, 5, 4],
                },
              ].map((r, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium">{r.k}</TableCell>
                  <TableCell className="text-center">{r.ai}</TableCell>
                  <TableCell className="text-center">{r.g}</TableCell>
                  <TableCell className="text-center">
                    <span className="px-2 py-0.5 text-xs rounded-md bg-secondary/30 text-foreground">
                      {r.kd}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-end justify-end gap-1 h-8">
                      {r.t.map((v, i, arr) => {
                        const max = Math.max(...arr);
                        const h = Math.max(2, Math.round((v / max) * 24));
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
      </div>
    </Card>
  );
}
