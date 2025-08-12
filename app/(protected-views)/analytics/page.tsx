'use client'

import { Fragment, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Check, Clock, RefreshCw, BarChart3, BookOpen, TrendingUp, TrendingDown, Minus, LineChart as LineChartIcon, BarChart as BarChartIcon, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import axios from "@/lib/axios"
import { Skeleton } from "@/components/ui/skeleton"
import { ScanHistoryItem, KeywordResult } from "@/lib/api/scan-history"
import Link from "next/link"

interface ScanWithAvgRank extends ScanHistoryItem {
  avg_rank?: number;
}

interface RankStats {
  avgRank: number | null;
  rankTrend: number | null;
  distribution: {
    high: number;
    mid: number;
    low: number;
  };
}

// Placeholder: Assume simple chart components exist or will be added
// For now, we'll use divs with skeletons
const SimpleLineChartPlaceholder = () => (
  <Skeleton className="h-24 w-full" />
);
const SimpleBarChartPlaceholder = () => (
  <Skeleton className="h-24 w-full" />
);
const SimpleDoughnutChartPlaceholder = () => (
  // Use a different aspect ratio for doughnut/pie charts
  <div className="flex justify-center items-center w-full h-32">
    <Skeleton className="h-32 w-32 rounded-full" />
  </div>
);

// Add interface for Citation Timeline Data (placeholder)
interface CitationTimelineData {
  month: string;
  count: number;
}

// Add interface for Citation Status Distribution (placeholder)
interface CitationStatusData {
  status: string;
  count: number;
  color: string; // For chart legend/segments
}

export default function AnalyticsPage() {
  const [citationCount, setCitationCount] = useState<number | null>(null);
  const [citationLoading, setCitationLoading] = useState(true);
  const [citationTimeline, setCitationTimeline] = useState<CitationTimelineData[] | null>(null);
  const [citationStatusDist, setCitationStatusDist] = useState<CitationStatusData[] | null>(null); // State for status distribution
  const [rankStats, setRankStats] = useState<RankStats | null>(null);
  const [rankLoading, setRankLoading] = useState(true);
  const [rankTimeline, setRankTimeline] = useState<any[] | null>(null);

  useEffect(() => {
    async function loadCitationData() {
      setCitationLoading(true);
      try {
        const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const response = await axios.get<{ total_citations?: number }>(`${BACKEND_API_URL}/citations/total-citations/`);
        if (response.data && typeof response.data.total_citations === 'number') {
          setCitationCount(response.data.total_citations);
        } else {
          console.warn("Could not fetch total citations from API, using fallback.");
          setCitationCount(2312);
        }
        // TODO: Fetch actual citation timeline data
        await new Promise(resolve => setTimeout(resolve, 500));
        setCitationTimeline([ // Placeholder data
          { month: 'Jan', count: 50 }, { month: 'Feb', count: 80 }, { month: 'Mar', count: 150 },
          { month: 'Apr', count: 120 }, { month: 'May', count: 200 }, { month: 'Jun', count: 300 },
        ]);

        // TODO: Fetch actual citation status distribution data
        await new Promise(resolve => setTimeout(resolve, 300)); // Simulate fetch
        setCitationStatusDist([ // Placeholder data
          { status: 'Published', count: 1850, color: 'bg-green-500' },
          { status: 'Processing', count: 350, color: 'bg-blue-500' },
          { status: 'Failed', count: 112, color: 'bg-red-500' },
        ]);

      } catch (error) {
        console.error("Error fetching citation data:", error);
        setCitationCount(2312);
        setCitationTimeline(null);
        setCitationStatusDist(null);
      } finally {
        setCitationLoading(false);
      }
    }

    async function loadRankData() {
      setRankLoading(true);
      try {
        // TODO: Implement actual scan fetching and rank calculation
        await new Promise(resolve => setTimeout(resolve, 1500));
        setRankStats({
          avgRank: 7.2,
          rankTrend: 1.5,
          distribution: { high: 25, mid: 45, low: 30 },
        });
        // TODO: Fetch actual rank timeline data
        setRankTimeline([ // Placeholder data for chart
          { date: '2023-01-01', rank: 8.5 }, { date: '2023-02-01', rank: 8.1 }, { date: '2023-03-01', rank: 7.9 },
          { date: '2023-04-01', rank: 7.5 }, { date: '2023-05-01', rank: 7.4 }, { date: '2023-06-01', rank: 7.2 },
        ]);
      } catch (error) {
        console.error("Error fetching/calculating rank stats:", error);
        setRankStats(null);
        setRankTimeline(null);
      } finally {
        setRankLoading(false);
      }
    }

    loadCitationData();
    loadRankData();
  }, []);

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8">
      {/* Refined Grid Layout */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Rank Tracker Stats Card - Stripe Style */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base font-medium">
              <span>Rank Tracker Performance</span>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardTitle>
            {/* Removed CardDescription for cleaner look */}
          </CardHeader>
          <CardContent className="space-y-6"> {/* More spacing for charts */}
            {rankLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-1/2" /> {/* Larger skeleton for main stat */}
                <Skeleton className="h-4 w-1/4" /> {/* Skeleton for trend */}
                <Skeleton className="h-24 w-full" /> {/* Skeleton for chart */}
                <Skeleton className="h-32 w-32 rounded-full mx-auto" /> {/* Doughnut chart */}
              </div>
            ) : rankStats ? (
              <Fragment>
                {/* Main Stat and Trend */}
                <div>
                  <p className="text-3xl font-bold tracking-tight">{rankStats.avgRank?.toFixed(1) ?? 'N/A'}</p>
                  <div className="flex items-center text-xs text-muted-foreground">
                    {rankStats.rankTrend !== null ? (
                      <span className={`flex items-center font-medium ${rankStats.rankTrend > 0 ? 'text-green-600' : rankStats.rankTrend < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                        {rankStats.rankTrend > 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : rankStats.rankTrend < 0 ? <TrendingDown className="h-3 w-3 mr-1" /> : <Minus className="h-3 w-3 mr-1" />}
                        {Math.abs(rankStats.rankTrend).toFixed(1)} pts improvement vs last period
                      </span>
                    ) : (
                      <span>No trend data available</span>
                    )}
                  </div>
                </div>

                {/* Rank Trend Chart */}
                <div className="h-24 w-full">
                  {rankTimeline ? (
                    <SimpleLineChartPlaceholder />
                  ) : (
                    <div className="flex items-center justify-center h-full bg-gray-50 rounded text-sm text-muted-foreground">
                      Trend chart unavailable
                    </div>
                  )}
                </div>

                {/* Rank Distribution Doughnut Chart */}
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground mb-2">Rank Distribution</p>
                  <div className="w-full">
                    {rankStats.distribution ? (
                       <SimpleDoughnutChartPlaceholder /> // Replace with actual chart
                    ) : (
                      <div className="flex items-center justify-center h-32 bg-gray-50 rounded text-sm text-muted-foreground">
                        Distribution data unavailable
                      </div>
                    )}
                  </div>
                  {/* Optional: Add legend below chart if needed */}
                  <div className="flex justify-center text-xs gap-3 mt-2 text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-green-500"></div>
                      <span>Top 3 ({rankStats.distribution.high.toFixed(0)}%)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-yellow-400"></div>
                      <span>4-10 ({rankStats.distribution.mid.toFixed(0)}%)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-red-500"></div>
                      <span>10+ ({rankStats.distribution.low.toFixed(0)}%)</span>
                    </div>
                  </div>
                </div>
              </Fragment>
            ) : (
              <p className="text-sm text-muted-foreground">Could not load rank statistics.</p>
            )}
          </CardContent>
          <CardFooter className="border-t pt-4">
            <Link href="/history" className="flex items-center text-sm text-blue-600 hover:underline">
              View Rank History
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </CardFooter>
        </Card>

        {/* Citation Stats Card - Stripe Style */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base font-medium">
              <span>Citation Building</span>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardTitle>
            {/* Removed CardDescription */}
          </CardHeader>
          <CardContent className="space-y-6"> {/* More spacing for charts */}
            {citationLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-1/2" /> {/* Larger skeleton */}
                <Skeleton className="h-24 w-full" /> {/* Bar chart */}
                <Skeleton className="h-32 w-32 rounded-full mx-auto" /> {/* Doughnut chart */}
              </div>
            ) : citationCount !== null ? (
              <Fragment>
                {/* Main Stat */}
                <div>
                  <p className="text-3xl font-bold tracking-tight">{citationCount.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total citations indexed</p>
                </div>

                {/* Citations Over Time Chart */}
                <div className="h-24 w-full">
                  {citationTimeline ? (
                    <SimpleBarChartPlaceholder />
                  ) : (
                    <div className="flex items-center justify-center h-full bg-gray-50 rounded text-sm text-muted-foreground">
                      Timeline chart unavailable
                    </div>
                  )}
                </div>

                {/* Citation Status Distribution Doughnut Chart */}
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground mb-2">Citation Status</p>
                  <div className="w-full">
                    {citationStatusDist ? (
                      <SimpleDoughnutChartPlaceholder /> // Replace with actual chart
                    ) : (
                      <div className="flex items-center justify-center h-32 bg-gray-50 rounded text-sm text-muted-foreground">
                        Status data unavailable
                      </div>
                    )}
                  </div>
                  {/* Optional: Add legend below chart if needed */}
                   {citationStatusDist && (
                    <div className="flex flex-wrap justify-center text-xs gap-x-3 gap-y-1 mt-2 text-muted-foreground">
                      {citationStatusDist.map(item => (
                        <div key={item.status} className="flex items-center gap-1">
                          <div className={`h-2 w-2 rounded-full ${item.color}`}></div>
                          <span>{item.status} ({item.count})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Fragment>
            ) : (
              <p className="text-sm text-muted-foreground">Could not load citation statistics.</p>
            )}
          </CardContent>
           <CardFooter className="border-t pt-4">
            <Link href="/citations" className="flex items-center text-sm text-blue-600 hover:underline">
              Manage Citations
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
} 