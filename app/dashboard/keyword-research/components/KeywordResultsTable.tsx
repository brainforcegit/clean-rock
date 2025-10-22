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
import { ChevronDown, CheckCircle, Loader2, Download, FolderOpen, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export type KeywordResult = {
  keyword: string;
  volume: number | null;
  monthly?: { year: number; month: number; volume: number }[];
  googleVolume?: number | null;
  googleDifficulty?: number | null;
  rankedPosition?: number | null;
  rankedUrl?: string | null;
};

interface KeywordResultsTableProps {
  results: KeywordResult[];
  loading?: boolean;
  statusText?: string | null;
  onExploreRelated?: () => void;
  exploreLoading?: boolean;
  onLoadMore?: () => void;
  loadMoreLoading?: boolean;
  isDomainMode?: boolean;
}

type SortKey = "volume" | "trend" | "kd";
type SortOrder = "asc" | "desc";

export default function KeywordResultsTable({
  results,
  loading,
  statusText,
  onExploreRelated,
  exploreLoading,
  onLoadMore,
  loadMoreLoading,
  isDomainMode,
}: KeywordResultsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey | "rank">("volume");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Filtering state
  const [searchFilter, setSearchFilter] = useState("");
  const [minVolume, setMinVolume] = useState<string>("");
  const [maxVolume, setMaxVolume] = useState<string>("");
  const [minDifficulty, setMinDifficulty] = useState<string>("");
  const [maxDifficulty, setMaxDifficulty] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const sorted = useMemo(() => {
    const data = [...(results || [])];
    const computeTrendScore = (r: KeywordResult) => {
      const m = r.monthly;
      if (!m || m.length < 3) return Number.NaN;
      // Ensure chronological order
      const ms = [...m].sort((a, b) => (a.year - b.year) || (a.month - b.month));
      const y = ms.map((p) => (typeof p.volume === "number" ? p.volume : 0));
      const n = y.length;
      // x indices centered for numerical stability
      const x = Array.from({ length: n }, (_, i) => i - (n - 1) / 2);
      const meanY = y.reduce((a, b) => a + b, 0) / n;
      const varX = x.reduce((a, xi) => a + xi * xi, 0);
      if (varX === 0) return 0;
      const covXY = x.reduce((a, xi, i) => a + xi * (y[i] - meanY), 0);
      const slope = covXY / varX; // units: volume per month-step
      // Moving-average momentum (last 3 vs first 3) if enough data
      let maDelta = 0;
      if (n >= 6) {
        const firstK = 3;
        const lastK = 3;
        const avgFirst = ms.slice(0, firstK).reduce((a, p) => a + (p.volume || 0), 0) / firstK;
        const avgLast = ms.slice(n - lastK).reduce((a, p) => a + (p.volume || 0), 0) / lastK;
        maDelta = avgLast - avgFirst;
      }
      // Normalize by scale to compare across keywords
      const norm = Math.max(1, meanY);
      const score = 0.6 * (slope / norm) + 0.4 * (maDelta / norm);
      return score;
    };
    const metric = (r: KeywordResult) => {
      if (sortKey === "rank") return typeof r.rankedPosition === 'number' ? r.rankedPosition : Number.POSITIVE_INFINITY;
      if (sortKey === "volume") return r.volume || 0;
      if (sortKey === "kd") return r.googleDifficulty || 0;
      return computeTrendScore(r);
    };
    data.sort((a, b) => {
      const aaRaw = metric(a);
      const bbRaw = metric(b);
      const missingRank = (v: number) => (Number.isFinite(v) ? 0 : 1);
      const am = missingRank(aaRaw);
      const bm = missingRank(bbRaw);
      if (am !== bm) {
        // Push missing to the end for both orders
        return am - bm;
      }
      const aa = Number.isFinite(aaRaw) ? aaRaw : 0;
      const bb = Number.isFinite(bbRaw) ? bbRaw : 0;
      return sortKey === "trend"
        ? // Invert ordering per feedback: make 'Growing' show positive trends first
          (sortOrder === "desc" ? aa - bb : bb - aa)
        : (sortOrder === "asc" ? aa - bb : bb - aa);
    });
    return data;
  }, [results, sortKey, sortOrder]);

  // Apply filters
  const filtered = useMemo(() => {
    let data = [...sorted];

    // Search filter
    if (searchFilter.trim()) {
      const search = searchFilter.toLowerCase();
      data = data.filter(r => r.keyword.toLowerCase().includes(search));
    }

    // Volume range filter
    const minVol = minVolume ? parseInt(minVolume) : null;
    const maxVol = maxVolume ? parseInt(maxVolume) : null;
    if (minVol !== null || maxVol !== null) {
      data = data.filter(r => {
        const vol = r.volume || r.googleVolume || 0;
        if (minVol !== null && vol < minVol) return false;
        if (maxVol !== null && vol > maxVol) return false;
        return true;
      });
    }

    // Difficulty range filter
    const minKd = minDifficulty ? parseInt(minDifficulty) : null;
    const maxKd = maxDifficulty ? parseInt(maxDifficulty) : null;
    if (minKd !== null || maxKd !== null) {
      data = data.filter(r => {
        const kd = r.googleDifficulty;
        if (typeof kd !== 'number') return true; // Include if no difficulty data
        if (minKd !== null && kd < minKd) return false;
        if (maxKd !== null && kd > maxKd) return false;
        return true;
      });
    }

    return data;
  }, [sorted, searchFilter, minVolume, maxVolume, minDifficulty, maxDifficulty]);

  // Export CSV function
  const exportToCSV = () => {
    if (!filtered || filtered.length === 0) return;

    const csvData = [];
    const headers = ['Keyword'];
    if (showRankCols) {
      headers.push('Rank', 'URL');
    }
    headers.push('AI Search Volume', 'Google Search Volume', 'Keyword Difficulty', 'Trend');
    csvData.push(headers);

    filtered.forEach((r) => {
      const row: (string | number)[] = [`"${r.keyword.replace(/"/g, '""')}"`];
      if (showRankCols) {
        row.push(typeof r.rankedPosition === 'number' ? r.rankedPosition : '—');
        row.push(r.rankedUrl ? `"${r.rankedUrl.replace(/"/g, '""')}"` : '—');
      }
      row.push(
        r.volume ?? '—',
        r.googleVolume ?? '—',
        r.googleDifficulty ?? '—',
        r.monthly && r.monthly.length > 0 ? 'Has trend data' : '—'
      );
      csvData.push(row);
    });

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `keyword-research-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const showRankCols = results.some(r => typeof r.rankedPosition === 'number' || !!r.rankedUrl);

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
      <div className="mb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Results</h2>
            <p className="text-sm text-muted-foreground">
              {statusText || "AI Traffic Volume (raw) and trend"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8"
                    onClick={exportToCSV}
                    disabled={filtered.length === 0}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Export CSV
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Download {filtered.length} keywords as CSV</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Search className="h-4 w-4 mr-1" />
              {showFilters ? 'Hide Filters' : 'Filters'}
            </Button>

            <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8">
              Sort: {sortKey === "rank" ? "Rank" : sortKey === "volume" ? "Traffic" : sortKey === "kd" ? "Keyword Difficulty" : "Trend"} •{" "}
              {sortKey === "trend"
                ? (sortOrder === "desc" ? "Growing" : "Shrinking")
                : sortOrder === "desc"
                  ? "High to Low"
                  : "Low to High"}
              <ChevronDown className="ml-1 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {isDomainMode && (
              <>
                <DropdownMenuItem onClick={() => { setSortKey("rank" as any); setSortOrder("asc"); }}>
                  Rank • Low to High
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortKey("rank" as any); setSortOrder("desc"); }}>
                  Rank • High to Low
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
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
            <DropdownMenuItem onClick={() => { setSortKey("trend"); setSortOrder("desc"); }}>
              Trend • Growing (fastest first)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => { setSortKey("trend"); setSortOrder("asc"); }}>
              Trend • Shrinking (fastest first)
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                setSortKey("kd");
                setSortOrder("asc");
              }}
            >
              Keyword Difficulty • Low to High
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSortKey("kd");
                setSortOrder("desc");
              }}
            >
              Keyword Difficulty • High to Low
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-muted/30 rounded-lg">
            <div className="space-y-2">
              <label className="text-xs font-medium">Search Keyword</label>
              <Input
                placeholder="Filter by keyword..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium">Volume Range</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={minVolume}
                  onChange={(e) => setMinVolume(e.target.value)}
                  className="h-8 text-sm"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxVolume}
                  onChange={(e) => setMaxVolume(e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium">Difficulty Range (0-100)</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={minDifficulty}
                  onChange={(e) => setMinDifficulty(e.target.value)}
                  className="h-8 text-sm"
                  min="0"
                  max="100"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxDifficulty}
                  onChange={(e) => setMaxDifficulty(e.target.value)}
                  className="h-8 text-sm"
                  min="0"
                  max="100"
                />
              </div>
            </div>
            <div className="col-span-full flex items-center justify-between text-xs text-muted-foreground">
              <span>Showing {filtered.length} of {results.length} keywords</span>
              {(searchFilter || minVolume || maxVolume || minDifficulty || maxDifficulty) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setSearchFilter("");
                    setMinVolume("");
                    setMaxVolume("");
                    setMinDifficulty("");
                    setMaxDifficulty("");
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        )}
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
            {showRankCols && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <TableHead className="text-center cursor-help">Rank</TableHead>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs max-w-xs">Current ranking position for this keyword on Google</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {showRankCols && <TableHead>URL</TableHead>}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TableHead className="text-center cursor-help">AI Search Volume</TableHead>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">Estimated monthly searches for this keyword across AI search engines (ChatGPT, Perplexity, Claude, etc.)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TableHead className="text-center cursor-help">Google Search Volume</TableHead>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">Average monthly Google searches for this keyword based on Google Ads data</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TableHead className="text-center cursor-help">Keyword Difficulty</TableHead>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">SEO difficulty score (0-100). Lower = easier to rank. Based on competition analysis and backlink requirements.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TableHead className="text-right cursor-help">Trend</TableHead>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">12-month search volume trend. Higher bars on the right indicate growing interest.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((r, index) => (
            <TableRow key={r.keyword + "" + index}>
              <TableCell className="font-medium">{r.keyword}</TableCell>
              {showRankCols && (
                <TableCell className="text-center">{typeof r.rankedPosition === 'number' ? r.rankedPosition : '—'}</TableCell>
              )}
              {showRankCols && (
                <TableCell className="truncate max-w-[280px]">
                  {r.rankedUrl ? (
                    <a href={r.rankedUrl} target="_blank" rel="noopener noreferrer" className="underline text-primary">
                      {(() => { try { return new URL(r.rankedUrl!).hostname + new URL(r.rankedUrl!).pathname; } catch { return r.rankedUrl; } })()}
                    </a>
                  ) : (
                    '—'
                  )}
                </TableCell>
              )}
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

      {/* CTA + blurred preview (domain: Load More; keywords: Explore Related) */}
      {(onLoadMore || onExploreRelated) && (
      <div className="mt-4 flex items-center justify-center absolute bottom-24 z-30 left-1/2 -translate-x-1/2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-3 border border-dashed border-primary hover:bg-primary/10 hover:text-primary dark:border-white/30 dark:hover:bg-white/10 dark:hover:text-white"
          onClick={onLoadMore ? onLoadMore : onExploreRelated}
          disabled={onLoadMore ? loadMoreLoading : exploreLoading}
        >
          {onLoadMore ? (
            loadMoreLoading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading more…
              </span>
            ) : (
              <>
                Load 10 More
                <span className="text-xs opacity-60 font-medium ml-1">(10 Credits / keyword)</span>
              </>
            )
          ) : exploreLoading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Exploring…
            </span>
          ) : (
            <>
              Explore Related Keywords{" "}
              <span className="text-xs opacity-60 font-medium">
                (Max 10 Results, 10 Credits per Keyword)
              </span>
            </>
          )}
        </Button>
      </div>
      )}
      {(onLoadMore || onExploreRelated) && (
      <div className="relative overflow-hidden pointer-events-none select-none border-t-1 pt-6">
        <div className="absolute inset-0 bg-gradient-to-b from-background/0 z-20 to-background" />
        <div className="blur-[5.5px] opacity-85">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Keyword</TableHead>
                <TableHead className="text-center">AI Search Volume</TableHead>
                <TableHead className="text-center">
                  Google Search Volume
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
      )}
    </Card>
  );
}
