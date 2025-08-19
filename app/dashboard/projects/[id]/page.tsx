"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ProjectHeader from "./components/ProjectHeader";
import StatsOverview from "./components/StatsOverview";
import RankingPerformanceChart from "./components/RankingPerformanceChart";
import KeywordTab from "./components/KeywordTab";
import AnalyticsSection from "./components/AnalyticsSection";
import ScansHistorySection from "./components/ScansHistorySection";
import KeywordCompetitorAnalysisDrawer from "./components/KeywordCompetitorAnalysisDrawer";
import { useRankingTrends } from "./logic/useRankingTrends";
import { useAnalyticsData } from "./logic/useAnalyticsData";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Keyword, Scan } from "./components/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CreditCard } from "lucide-react";




const dummyKeywords: Keyword[] = [
  {
    id: "1",
    keyword: "AI automation tools",
    currentRanking: 1,
    previousRanking: 3,
    positionChange: 2,
    searchEngines: { chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "2",
    keyword: "enterprise software solutions",
    currentRanking: 2,
    previousRanking: 4,
    positionChange: 2,
    searchEngines: { chatgpt: 1, perplexity: 3, claude: 2, gemini: 2 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "3",
    keyword: "business process automation",
    currentRanking: 1,
    previousRanking: 5,
    positionChange: 4,
    searchEngines: { chatgpt: 2, perplexity: 1, claude: 1, gemini: 1 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "4",
    keyword: "workflow optimization",
    currentRanking: 3,
    previousRanking: 3,
    positionChange: 0,
    searchEngines: { chatgpt: 4, perplexity: 2, claude: 3, gemini: 3 },
    lastUpdated: "2 hours ago"
  },
  {
    id: "5",
    keyword: "digital transformation",
    currentRanking: 1,
    previousRanking: 2,
    positionChange: 1,
    searchEngines: { chatgpt: 1, perplexity: 1, claude: 2, gemini: 1 },
    lastUpdated: "2 hours ago"
  }
];

// Removed dummy scans - using real Convex data via useProjectScans hook in ScansHistorySection

// Dummy data removed - using live data from Convex

const searchEngineData = [
  { engine: 'ChatGPT', ranking: 2.1, color: '#10b981' },
  { engine: 'Perplexity', ranking: 2.8, color: '#3b82f6' },
  { engine: 'Claude', ranking: 2.0, color: '#f59e0b' },
  { engine: 'Gemini', ranking: 2.3, color: '#8b5cf6' },
];

// Removed dummy ranking distribution data - now using live data from useAnalyticsData hook

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as Id<"projects">;
  const user = useCurrentConvexUser();
  const [keywords] = useState(dummyKeywords);
  const [timeFilter, setTimeFilter] = useState("30d");

  // Fetch real project data from Convex
  const project = useQuery(
    api.projects.getProject,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Get live ranking trends data
  const { chartData, availableEngines, yAxisRange, isLoading: trendsLoading, hasData: trendsHasData } = useRankingTrends(projectId, timeFilter);

  // Get live analytics data
  const {
    rankingDistributionData,
    keywordsGrowthData,
    growthYAxisRange,
    isLoading: analyticsLoading,
    distributionHasData,
    growthHasData
  } = useAnalyticsData(projectId, timeFilter);

  // Loading state
  if (project === undefined) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading project...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state  
  if (!project) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Project not found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              The project you're looking for doesn't exist or you don't have access to it.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Test Mode Banner - Above everything */}
      {project.testMode && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950">
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-orange-100 text-orange-700 border-orange-300 dark:bg-orange-900 dark:text-orange-300 dark:border-orange-700">
                  ✨ Test Mode Project
                </Badge>
                <div>
                  <p className="text-sm font-medium text-orange-900 dark:text-white">
                    You're viewing sample data - no real API calls or credits used
                  </p>
                  <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                    This project contains demo rankings to help you explore the platform features
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => router.push('/dashboard/billing')}>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Upgrade Plan
                </Button>
                <Button size="sm" variant="default" onClick={() => router.push('/dashboard/projects/new')}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Create Real Project
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <ProjectHeader project={project} />
      
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-auto">
          <TabsTrigger value="overview" className="text-xs sm:text-sm py-2">Overview</TabsTrigger>
          <TabsTrigger value="keywords" className="text-xs sm:text-sm py-2">Keywords</TabsTrigger>
          <TabsTrigger value="scans" className="text-xs sm:text-sm py-2">Scans</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6 mt-6">
          <StatsOverview project={project} />
          
          <RankingPerformanceChart 
            timeFilter={timeFilter}
            setTimeFilter={setTimeFilter}
            rankingTrendData={chartData}
            availableEngines={availableEngines}
            yAxisRange={yAxisRange}
            isLoading={trendsLoading}
            hasData={trendsHasData}
          />
          
          <KeywordTab 
            isOverviewMode={true}
          />
          
          <AnalyticsSection 
            timeFilter={timeFilter}
            setTimeFilter={setTimeFilter}
            rankingDistributionData={rankingDistributionData}
            keywordsGrowthData={keywordsGrowthData}
            growthYAxisRange={growthYAxisRange}
            isLoading={analyticsLoading}
            distributionHasData={distributionHasData}
            growthHasData={growthHasData}
          />
          
          <ScansHistorySection 
            timeFilter={timeFilter}
            setTimeFilter={setTimeFilter}
            isOverviewMode={true}
          />
        </TabsContent>
        
        <TabsContent value="keywords" className="space-y-6 mt-6">
          <KeywordTab 
            isOverviewMode={false}
          />
        </TabsContent>
        
        <TabsContent value="scans" className="space-y-6 mt-6">
          <ScansHistorySection 
            timeFilter={timeFilter}
            setTimeFilter={setTimeFilter}
            isOverviewMode={false}
          />
        </TabsContent>
      </Tabs>
      
      {/* Global Keyword Competitor Analysis Drawer */}
      <KeywordCompetitorAnalysisDrawer />
    </div>
  );
}