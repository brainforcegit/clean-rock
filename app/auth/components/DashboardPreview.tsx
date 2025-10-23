"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Globe, Settings, Share2, CheckCircle, Download, Edit3, TrendingUp, TrendingDown, X } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import Image from "next/image";
import { ThreadCardMainUI } from "../../dashboard/reddit-automations/[id]/components/ThreadCardMainUI";

export function DashboardPreview() {
  // Sample project data
  const sampleProject = {
    name: "Ahrefs",
    website: "ahrefs.com",
    description: "Ahrefs is a comprehensive SEO toolset that helps marketers grow their search traffic, research their competitors and dominate their niche.",
    testMode: true,
  };

  // Chart configuration
  const chartConfig = {
    chatgpt: { label: "ChatGPT", color: "hsl(var(--chart-1))" },
    perplexity: { label: "Perplexity", color: "hsl(var(--chart-2))" },
    claude: { label: "Claude", color: "hsl(var(--chart-3))" },
    gemini: { label: "Gemini", color: "hsl(var(--chart-4))" },
    google_ai_overview: { label: "AI Overview", color: "hsl(var(--chart-5))" },
  };

  // Sample historical data for "SEO tools" keyword
  const sampleChartData = [
    { date: "Week 1", chatgpt: 5, perplexity: 6, claude: 4, gemini: 7, google_ai_overview: 8 },
    { date: "Week 2", chatgpt: 4, perplexity: 5, claude: 3, gemini: 6, google_ai_overview: 7 },
    { date: "Week 3", chatgpt: 3, perplexity: 4, claude: 2, gemini: 5, google_ai_overview: 6 },
    { date: "Week 4", chatgpt: 2, perplexity: 3, claude: 1, gemini: 4, google_ai_overview: 5 },
    { date: "Week 5", chatgpt: 1, perplexity: 3, claude: null, gemini: 3, google_ai_overview: 3 },
  ];

  // Sample keywords data - more rows for fuller preview
  const sampleKeywords = [
    {
      keyword: "site audit",
      avg: 3,
      trend: -0.3,
      rankings: { chatgpt: null, perplexity: 2, claude: 4, gemini: null, google_ai: null, google_organic: 2 }
    },
    {
      keyword: "competitor analysis",
      avg: 4,
      trend: 1.5,
      rankings: { chatgpt: 2, perplexity: 3, claude: 1, gemini: null, google_ai: null, google_organic: 8 }
    },
    {
      keyword: "SEO tools",
      avg: 4,
      trend: 1.4,
      rankings: { chatgpt: 1, perplexity: 3, claude: null, gemini: 3, google_ai: 3, google_organic: 8 }
    },
    {
      keyword: "backlink analysis",
      avg: 4,
      trend: 1.8,
      rankings: { chatgpt: null, perplexity: 5, claude: 2, gemini: 4, google_ai: null, google_organic: null }
    },
    {
      keyword: "keyword research",
      avg: 5,
      trend: -1.3,
      rankings: { chatgpt: 2, perplexity: 6, claude: null, gemini: 5, google_ai: 8, google_organic: null }
    },
    {
      keyword: "rank tracking",
      avg: 3,
      trend: -0.8,
      rankings: { chatgpt: 3, perplexity: 2, claude: 4, gemini: 1, google_ai: 5, google_organic: 3 }
    },
    {
      keyword: "link building",
      avg: 6,
      trend: 2.1,
      rankings: { chatgpt: 5, perplexity: 7, claude: 6, gemini: 8, google_ai: null, google_organic: 4 }
    },
    {
      keyword: "content analysis",
      avg: 5,
      trend: -1.5,
      rankings: { chatgpt: 4, perplexity: 6, claude: 5, gemini: 7, google_ai: 3, google_organic: 6 }
    },
  ];

  const getRankingColor = (rank: number | null) => {
    if (rank === null) return "text-muted-foreground/30";
    if (rank <= 3) return "status-positive";
    if (rank <= 7) return "status-warning";
    return "status-negative";
  };

  return (
    <div className="relative px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none select-none overflow-hidden scrollbar-none">
      {/* Project Header with animation */}
      <div
        className="flex items-center justify-between animate-fade-in"
        style={{ animationDelay: '0ms' }}
      >
        <div className="flex items-center gap-4 flex-1">
          <Avatar className="h-12 w-12 rounded-lg bg-orange-500">
            <AvatarFallback className="text-sm font-normal text-white rounded-lg">
              a
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-normal">{sampleProject.name}</h1>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground font-normal">
              <Globe className="h-4 w-4" />
              <span>{sampleProject.website}</span>
            </div>
            <p className="text-sm text-muted-foreground font-normal mt-1 max-w-md">
              {sampleProject.description}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="h-9 text-sm font-normal">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          <Button variant="outline" size="sm" className="h-9 text-sm font-normal">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      {/* Main Content Grid - Table left, Reddit right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
        {/* Left: Keywords Table */}
        <Card
          className="overflow-hidden scrollbar-none"
        >
        {/* Verification Badge */}
        <div className="flex items-center justify-center w-full">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md verification-badge relative overflow-hidden">
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-background/30 to-transparent"></div>
            <CheckCircle className="h-3.5 w-3.5" strokeWidth={2} />
            <div>
              <span className="text-xs font-semibold">Verified by</span>
              <span className="text-xs font-semibold ml-1">trackings.ai</span>
            </div>
          </div>
        </div>

        <CardHeader className="-mt-2 pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0">
              <CardTitle className="text-base font-normal whitespace-nowrap">
                Project Keywords ({sampleKeywords.length})
              </CardTitle>
              <div className="text-xs text-muted-foreground">
                (latest scan results)
              </div>
            </div>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" className="h-7 text-xs px-2">
                <Download className="h-3 w-3 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm" className="h-7 text-xs px-2">
                <Edit3 className="h-3 w-3 mr-1" />
                Edit
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="overflow-hidden scrollbar-none p-3">
          <div className="overflow-hidden scrollbar-none">
            <Table className="overflow-hidden">
              <TableHeader className="overflow-hidden">
                <TableRow className="bg-muted/30 overflow-hidden">
                  <TableHead className="font-medium text-xs px-2 py-2">Keyword</TableHead>
                  <TableHead className="font-medium text-center text-xs px-2 py-2">Avg</TableHead>
                  <TableHead className="font-medium text-center text-xs px-2 py-2">Trend</TableHead>
                  <TableHead className="font-medium text-center px-2 py-2">
                    <div className="mx-auto flex h-4 w-4 items-center justify-center">
                      <Image src="/3.png" alt="ChatGPT" width={16} height={16} className="object-contain dark:invert" />
                    </div>
                  </TableHead>
                  <TableHead className="font-medium text-center px-2 py-2">
                    <div className="mx-auto flex h-4 w-4 items-center justify-center">
                      <Image src="/perplexity.png" alt="Perplexity" width={16} height={16} className="object-contain dark:invert" />
                    </div>
                  </TableHead>
                  <TableHead className="font-medium text-center px-2 py-2">
                    <div className="mx-auto flex h-4 w-4 items-center justify-center">
                      <Image src="/1.png" alt="Claude" width={16} height={16} className="object-contain dark:invert" />
                    </div>
                  </TableHead>
                  <TableHead className="font-medium text-center px-2 py-2">
                    <div className="mx-auto flex h-4 w-4 items-center justify-center">
                      <Image src="/2.png" alt="Gemini" width={16} height={16} className="object-contain" />
                    </div>
                  </TableHead>
                  <TableHead className="font-medium text-center px-2 py-2">
                    <div className="relative mx-auto h-4 w-4">
                      <Image src="/google.png" alt="Google AI" width={16} height={16} className="object-contain" />
                      <Image src="/2.png" alt="Gemini" width={12} height={12} className="absolute -top-1 -right-1 rotate-[12deg] object-contain" />
                    </div>
                  </TableHead>
                  <TableHead className="font-medium text-center px-2 py-2">
                    <div className="mx-auto flex h-4 w-4 items-center justify-center">
                      <Image src="/google.png" alt="Google" width={16} height={16} className="object-contain" />
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="overflow-hidden scrollbar-none">
                {sampleKeywords.map((item, index) => (
                  <TableRow
                    key={index}
                    className={`${index % 2 === 0 ? "bg-muted/10" : ""} animate-fade-in`}
                    style={{ animationDelay: `${200 + (index * 60)}ms` }}
                  >
                    <TableCell className="font-medium text-xs px-2 py-2">
                      <div className="flex items-center gap-1">
                        <span className="truncate max-w-[150px]">{item.keyword}</span>
                        {/* Show trend icon only for "SEO tools" */}
                        {item.keyword === "SEO tools" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 w-5 p-0 hover:bg-accent hover:text-accent-foreground cursor-pointer opacity-70"
                            title="View historical trend"
                          >
                            <TrendingUp className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center px-2 py-2">
                      <span className={`text-xs font-normal ${getRankingColor(item.avg)}`}>
                        {item.avg}
                      </span>
                    </TableCell>
                    <TableCell className="text-center px-2 py-2">
                      {item.trend !== 0 && (
                        <Badge
                          variant="outline"
                          className={`inline-flex items-center gap-0.5 text-[10px] font-medium border px-1 py-0 ${
                            item.trend < 0
                              ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950 dark:border-green-800 dark:text-green-400'
                              : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-400'
                          }`}
                        >
                          {item.trend < 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          <span>{item.trend < 0 ? '+' : '-'}{Math.abs(item.trend).toFixed(1)}</span>
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center px-1 py-2">
                      {item.rankings.chatgpt ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.chatgpt)}`}>
                          {item.rankings.chatgpt}
                        </span>
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center px-1 py-2">
                      {item.rankings.perplexity ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.perplexity)}`}>
                          {item.rankings.perplexity}
                        </span>
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center px-1 py-2">
                      {item.rankings.claude ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.claude)}`}>
                          {item.rankings.claude}
                        </span>
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center px-1 py-2">
                      {item.rankings.gemini ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.gemini)}`}>
                          {item.rankings.gemini}
                        </span>
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center px-1 py-2">
                      {item.rankings.google_ai ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.google_ai)}`}>
                          {item.rankings.google_ai}
                        </span>
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center px-1 py-2">
                      {item.rankings.google_organic ? (
                        <span className={`text-xs font-normal ${getRankingColor(item.rankings.google_organic)}`}>
                          {item.rankings.google_organic}
                        </span>
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Right: Reddit Threads Preview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-normal">Reddit Mentions</h3>
          <Badge variant="secondary" className="text-xs px-2 py-0.5">Live</Badge>
        </div>

        {/* Reddit Thread Cards */}
        <div className="space-y-3">
          {[
            {
              id: "1",
              title: "What are the best SEO tools for 2025? Ahrefs vs SEMrush vs Moz",
              subreddit: "r/SEO",
              author: "seo_enthusiast",
              timeAgo: "5h ago",
              upvotes: 342,
              comments: 156,
              estimatedTraffic: 850,
              aiReply: "Great question! From my experience, the top SEO tools right now are...",
              url: "https://reddit.com/r/SEO/example1"
            },
            {
              id: "2",
              title: "Looking for an affordable alternative to Ahrefs - any recommendations?",
              subreddit: "r/BigSEO",
              author: "startup_marketer",
              timeAgo: "1d ago",
              upvotes: 234,
              comments: 89,
              estimatedTraffic: 420,
              url: "https://reddit.com/r/BigSEO/example2"
            },
          ].map((thread, idx) => (
            <div key={thread.id} className="animate-fade-in" style={{ animationDelay: `${250 + (idx * 60)}ms` }}>
              <ThreadCardMainUI
                thread={thread}
                dataType="serp"
                hasCommentsAccess={false}
                hasPendingThreadBoost={false}
                hasThreadBoostOrders={false}
                isArchiving={false}
                convexUser={null}
                saveAIReplyHook={() => {}}
                markAsRepliedHook={() => {}}
                generateAIReply={() => {}}
                onToggleArchive={() => {}}
                onSeeAllComments={() => {}}
                onBoostOwnPost={() => {}}
                onShowUpgradeModal={() => {}}
                onCheckUpvoteStatus={() => {}}
              />
            </div>
          ))}
        </div>
      </div>
    </div>

      {/* Floating Chart Tooltip - HIDDEN */}
      <div
        className="absolute z-50 w-96 bg-background border-2 border-primary/20 rounded-lg shadow-xl shadow-primary/10 animate-fade-in hidden"
        style={{
          top: '120px',
          left: '80px',
          animationDelay: `${200 + (sampleKeywords.length * 60)}ms`
        }}
      >
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                "SEO tools"
              </CardTitle>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 opacity-50 cursor-default">
                <X className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            {/* Live Summary Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-2 bg-muted/20 rounded">
                <p className="text-xs text-muted-foreground">Change</p>
                <p className="text-sm font-semibold status-positive">+3</p>
                <p className="text-xs text-muted-foreground">vs previous scan</p>
              </div>
              <div className="text-center p-2 bg-muted/20 rounded">
                <p className="text-xs text-muted-foreground">Comprehensive Avg</p>
                <p className="text-sm font-semibold text-foreground">#3.2</p>
                <p className="text-xs text-muted-foreground">all scans</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-2 bg-muted/10 rounded">
                <p className="text-xs text-muted-foreground">Total Scans</p>
                <p className="text-sm font-medium text-foreground">5</p>
                <p className="text-xs text-muted-foreground">across all engines</p>
              </div>
              <div className="text-center p-2 bg-muted/10 rounded">
                <p className="text-xs text-muted-foreground">Best Ever</p>
                <p className="text-sm font-medium status-positive">#1</p>
                <p className="text-xs text-muted-foreground">lowest rank</p>
              </div>
            </div>

            {/* Compact Chart */}
            <div className="h-40">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sampleChartData} margin={{ top: 10, right: 10, left: 25, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="2 2" className="stroke-muted/50" />
                    <XAxis
                      tick={false}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[1, 20]}
                      reversed={true}
                      tickFormatter={(value) => `#${value}`}
                      tick={{ fontSize: 10 }}
                      width={20}
                      axisLine={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="chatgpt"
                      stroke={chartConfig.chatgpt.color}
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="perplexity"
                      stroke={chartConfig.perplexity.color}
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="claude"
                      stroke={chartConfig.claude.color}
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="gemini"
                      stroke={chartConfig.gemini.color}
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="google_ai_overview"
                      stroke={chartConfig.google_ai_overview.color}
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>

            {/* Compact Legend */}
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {Object.entries(chartConfig).map(([key, config]) => (
                <div key={key} className="flex items-center gap-1 whitespace-nowrap">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: config.color }}
                  ></div>
                  <span className="text-xs text-muted-foreground">{config.label}</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Trends across 5 scans • Higher on chart = better rank
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Scans Card with animation */}
      <Card
        className="animate-fade-in overflow-hidden scrollbar-none"
        style={{ animationDelay: `${250 + (sampleKeywords.length * 60)}ms` }}
      >
        <CardHeader>
          <div>
            <CardTitle className="text-lg font-normal">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Latest scan activity and upcoming scheduled runs</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">UPCOMING SCANS</h4>
              <div
                className="p-3 bg-muted/30 rounded-lg animate-fade-in"
                style={{ animationDelay: `${300 + (sampleKeywords.length * 60)}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Weekly recurring scan</p>
                    <p className="text-xs text-muted-foreground">5 keywords • 8 previous runs</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline" className="text-xs">weekly schedule</Badge>
                      <Badge variant="outline" className="text-xs">Brand Tracking</Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Next in 2 days</p>
                    <Badge variant="outline" className="text-xs mt-1">Scheduled</Badge>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium mb-2">RECENT ACTIVITY</h4>
              <div
                className="p-3 bg-muted/30 rounded-lg animate-fade-in"
                style={{ animationDelay: `${350 + (sampleKeywords.length * 60)}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Run #9 of weekly recurring scan</p>
                    <p className="text-xs text-muted-foreground">5 keywords • Completed 5d ago</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline" className="text-xs status-positive flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Completed
                      </Badge>
                      <Badge variant="outline" className="text-xs">Weekly</Badge>
                      <Badge variant="outline" className="text-xs">Brand Tracking</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
