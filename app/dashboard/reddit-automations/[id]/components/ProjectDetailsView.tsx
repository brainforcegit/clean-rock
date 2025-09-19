"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Calendar,
  Globe,
  Hash,
  Activity,
  MessageSquare,
  BarChart3,
  Settings,
  Search,
  Clock,
  TrendingUp,
  ExternalLink,
  Star,
} from "lucide-react";

interface ProjectDetailsViewProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    status: string;
    keywordSource: "domain_extraction" | "manual_entry";
    domains?: string[];
    keywords?: string[];
    testMode?: boolean;
    progress?: number;
    progressMessage?: string;
    totalRedditThreads?: number;
    totalComments?: number;
    createdAt: number;
    _creationTime: number;
  };
}

export default function ProjectDetailsView({
  project,
}: ProjectDetailsViewProps) {
  const router = useRouter();
  const [selectedThread, setSelectedThread] = useState<string | null>(null);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "processing":
      case "running":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Mock data for demonstration
  const mockThreads = [
    {
      id: "1",
      title: "Best SEO tools for 2024?",
      subreddit: "r/SEO",
      ranking: 3,
      keyword: "best seo tool",
      upvotes: 142,
      comments: 67,
      created: Date.now() - 86400000,
      author: "u/digitalmarketer",
    },
    {
      id: "2",
      title: "Looking for affordable SEO software recommendations",
      subreddit: "r/smallbusiness",
      ranking: 7,
      keyword: "seo software",
      upvotes: 89,
      comments: 34,
      created: Date.now() - 172800000,
      author: "u/entrepreneur23",
    },
    {
      id: "3",
      title: "Comparison: Ahrefs vs SEMrush vs which is better?",
      subreddit: "r/marketing",
      ranking: 2,
      keyword: "seo tool comparison",
      upvotes: 203,
      comments: 98,
      created: Date.now() - 259200000,
      author: "u/seoexpert",
    },
  ];

  const mockSearchVolume =
    project.keywords?.reduce((total, keyword) => {
      // Mock search volume calculation - in real app this would come from DataForSEO
      return total + Math.floor(Math.random() * 5000) + 500;
    }, 0) || 0;

  return (
    <div className="container mx-auto max-w-7xl px-4 py-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/dashboard/reddit-automations")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Button>
      </div>

      {/* Project Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              {project.name}
            </h1>
            {project.description && (
              <p className="text-lg text-muted-foreground mb-4">
                {project.description}
              </p>
            )}
            <div className="flex items-center gap-4 flex-wrap">
              <Badge
                variant="secondary"
                className={getStatusColor(project.status)}
              >
                {project.status}
              </Badge>
              {project.testMode && (
                <Badge
                  variant="outline"
                  className="text-orange-600 border-orange-200"
                >
                  Test Mode
                </Badge>
              )}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Created {formatDate(project.createdAt)}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>
      </div>

      {/* Tabbed Interface */}
      <Tabs defaultValue="serp-monitor" className="mb-0">
        <TabsList className="w-fit rounded-none bg-transparent border-b border-border p-0 h-auto">
          <TabsTrigger
            value="serp-monitor"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground flex items-center gap-2"
          >
            <Search className="h-4 w-4" />
            SERP Monitor
          </TabsTrigger>
          <TabsTrigger
            value="realtime-reddit"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground flex items-center gap-2"
          >
            <Clock className="h-4 w-4" />
            Realtime Reddit Monitor
          </TabsTrigger>
          <TabsTrigger
            value="historical-best"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground flex items-center gap-2"
          >
            <TrendingUp className="h-4 w-4" />
            Historical Best Reddit
          </TabsTrigger>
        </TabsList>

        <TabsContent value="serp-monitor" className="mt-0">
          {/* Overview Card */}
          <Card className="w-full rounded-none border-0 p-0">
            <CardContent className="p-0">
              <div className="grid grid-cols-5 divide-x border">
                {/* Keywords Tracked */}
                <div className="p-4 space-y-1">
                  <div className="flex items-center gap-1">
                    <Hash className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Keywords Tracked
                    </span>
                  </div>
                  <div className="text-2xl font-bold">
                    {project.keywords?.length || 0}
                  </div>
                </div>

                {/* Search Volume */}
                <div className="p-4 space-y-1">
                  <div className="flex items-center gap-1">
                    <BarChart3 className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Combined Search Volume
                    </span>
                  </div>
                  <div className="text-2xl font-bold">
                    {formatNumber(mockSearchVolume)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    searches/month
                  </div>
                </div>

                {/* Domains */}
                {project.keywordSource === "domain_extraction" ? (
                  <div className="p-4 space-y-1">
                    <div className="flex items-center gap-1">
                      <Globe className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                        Source Domains
                      </span>
                    </div>
                    <div className="text-2xl font-bold">
                      {project.domains?.length || 0}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 space-y-1">
                    <div className="flex items-center gap-1">
                      <Hash className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                        Manual Keywords
                      </span>
                    </div>
                    <div className="text-2xl font-bold">
                      {project.keywords?.length || 0}
                    </div>
                  </div>
                )}

                {/* Reddit Threads */}
                <div className="p-4 space-y-1">
                  <div className="flex items-center gap-1">
                    <Activity className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Reddit Threads
                    </span>
                  </div>
                  <div className="text-2xl font-bold">{mockThreads.length}</div>
                  <div className="text-xs text-muted-foreground">
                    currently monitored
                  </div>
                </div>

                {/* Average Ranking */}
                <div className="p-4 space-y-1">
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Avg. SERP Ranking
                    </span>
                  </div>
                  <div className="text-2xl font-bold">4.2</div>
                  <div className="text-xs text-muted-foreground">position</div>
                </div>
              </div>

              {/* Keywords Preview */}
              <div className="grid grid-cols-12 border-t border-l border-r border-b">
                <div className="col-span-1 bg-primary/5 dark:bg-white/50 flex items-center justify-center">
                  <span className="text-xs font-semibold uppercase font-mono text-black/80 dark:text-black">
                    Keywords
                  </span>
                </div>
                <div className="col-span-10 p-2">
                  <div className="relative">
                    <p className="text-xs text-muted-foreground/80 font-mono font-semibold tracking-tighter whitespace-nowrap overflow-hidden">
                      {project.keywords?.join(" || ") ||
                        "No keywords available"}
                    </p>
                    <div className="absolute top-0 right-0 bg-gradient-to-l from-background via-background to-transparent w-16 h-full pointer-events-none"></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Two Pane Layout */}
          <div className="grid grid-cols-10 gap-6 h-[600px]">
            {/* Left Pane - Reddit Threads List (30%) */}
            <div className="col-span-3">
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Reddit Threads</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Threads currently ranking in SERP
                  </p>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="space-y-0 max-h-[500px] overflow-y-auto">
                    {mockThreads.map((thread) => (
                      <div
                        key={thread.id}
                        className={`p-4 border-b cursor-pointer hover:bg-muted/50 transition-colors ${
                          selectedThread === thread.id ? "bg-muted" : ""
                        }`}
                        onClick={() => setSelectedThread(thread.id)}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <h4 className="font-medium text-sm line-clamp-2 leading-tight">
                              {thread.title}
                            </h4>
                            <Badge
                              variant="outline"
                              className="ml-2 text-xs shrink-0"
                            >
                              #{thread.ranking}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {thread.subreddit}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Keyword:{" "}
                            <span className="font-medium">
                              {thread.keyword}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span>↑ {thread.upvotes}</span>
                            <span>💬 {thread.comments}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Pane - Thread Details (70%) */}
            <div className="col-span-7">
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">SERP Details</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Detailed view of selected Reddit thread in SERP context
                  </p>
                </CardHeader>
                <CardContent>
                  {selectedThread ? (
                    <div className="space-y-4">
                      {(() => {
                        const thread = mockThreads.find(
                          (t) => t.id === selectedThread,
                        );
                        if (!thread) return null;

                        return (
                          <>
                            {/* SERP Ranking Info */}
                            <div className="bg-muted/30 p-4 rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium">
                                  SERP Position
                                </span>
                                <Badge variant="secondary">
                                  #{thread.ranking}
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Ranking for:{" "}
                                <span className="font-medium text-foreground">
                                  "{thread.keyword}"
                                </span>
                              </div>
                            </div>

                            {/* Thread Details */}
                            <div className="space-y-4">
                              <div>
                                <h3 className="text-lg font-semibold mb-2">
                                  {thread.title}
                                </h3>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <span>{thread.subreddit}</span>
                                  <span>•</span>
                                  <span>by {thread.author}</span>
                                  <span>•</span>
                                  <span>
                                    {new Date(
                                      thread.created,
                                    ).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-6">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium">
                                    ↑ {thread.upvotes}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    upvotes
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium">
                                    💬 {thread.comments}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    comments
                                  </span>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="ml-auto"
                                >
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  View on Reddit
                                </Button>
                              </div>

                              {/* Mock Thread Content */}
                              <div className="border-l-4 border-primary/20 pl-4 py-2">
                                <p className="text-sm text-muted-foreground italic">
                                  "I'm looking for recommendations on the best
                                  SEO tools available. I've been using some free
                                  tools but I think it's time to invest in
                                  something more comprehensive. What do you all
                                  recommend?"
                                </p>
                              </div>

                              {/* Mock Comments */}
                              <div className="space-y-3">
                                <h4 className="font-medium">Top Comments</h4>
                                <div className="space-y-3">
                                  <div className="bg-muted/20 p-3 rounded-lg">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-sm font-medium">
                                        u/seoexpert123
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        ↑ 45
                                      </span>
                                    </div>
                                    <p className="text-sm">
                                      "I've been using Ahrefs for years and it's
                                      fantastic. The keyword research features
                                      are top-notch and the competitor analysis
                                      is invaluable."
                                    </p>
                                  </div>
                                  <div className="bg-muted/20 p-3 rounded-lg">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-sm font-medium">
                                        u/digitalmarketer
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        ↑ 32
                                      </span>
                                    </div>
                                    <p className="text-sm">
                                      "SEMrush is also great, especially for
                                      tracking rankings and doing technical SEO
                                      audits. Worth checking out both."
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      <div className="text-center">
                        <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>Select a Reddit thread to view SERP details</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="realtime-reddit" className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">
                  Realtime Reddit Monitor
                </h3>
                <p>This feature will be available soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historical-best" className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12 text-muted-foreground">
                <TrendingUp className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">
                  Historical Best Reddit
                </h3>
                <p>This feature will be available soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
