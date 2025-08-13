"use client";

import { useState, useRef } from "react";
import { useParams } from "next/navigation";
import ProjectHeader from "./components/ProjectHeader";
import NavigationTabs from "./components/NavigationTabs";
import StatsOverview from "./components/StatsOverview";
import RankingPerformanceChart from "./components/RankingPerformanceChart";
import KeywordsSection from "./components/KeywordsSection";
import AnalyticsSection from "./components/AnalyticsSection";
import ScansHistorySection from "./components/ScansHistorySection";
import { ProjectDetails, Keyword, Scan } from "./components/types";



const dummyProject: ProjectDetails = {
  id: "1",
  name: "TechCorp",
  website: "techcorp.com",
  description: "Leading technology company specializing in AI automation tools and enterprise software solutions.",
  keywordsCount: 45,
  avgRanking: 1.4,
  lastScan: "2 hours ago",
  rankingChange: -0.8,
  status: "active",
  createdAt: "2024-01-15"
};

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

const dummyScans: Scan[] = [
  {
    id: "1",
    type: "recurring",
    status: "completed",
    keywordsScanned: 45,
    startedAt: "2024-01-20 09:00",
    completedAt: "2024-01-20 09:15",
    avgRanking: 1.4
  },
  {
    id: "2",
    type: "one-time",
    status: "completed",
    keywordsScanned: 45,
    startedAt: "2024-01-19 14:30",
    completedAt: "2024-01-19 14:45",
    avgRanking: 1.8
  }
];

// Chart data (raw rankings - lower is better)
const rawRankingData = [
  { date: 'Jan 1', ChatGPT: 4.2, Perplexity: 4.8, Claude: 3.9, Gemini: 4.6, keywords: 42 },
  { date: 'Jan 8', ChatGPT: 3.1, Perplexity: 3.9, Claude: 2.8, Gemini: 3.4, keywords: 43 },
  { date: 'Jan 15', ChatGPT: 2.3, Perplexity: 3.2, Claude: 2.1, Gemini: 2.9, keywords: 44 },
  { date: 'Jan 22', ChatGPT: 1.8, Perplexity: 2.9, Claude: 1.6, Gemini: 2.2, keywords: 45 },
  { date: 'Jan 29', ChatGPT: 1.2, Perplexity: 2.1, Claude: 1.0, Gemini: 1.8, keywords: 45 },
  { date: 'Feb 5', ChatGPT: 1.1, Perplexity: 1.9, Claude: 1.0, Gemini: 1.5, keywords: 45 },
];

// Transform rankings so lower rankings appear higher on chart (invert for display)
const rankingTrendData = rawRankingData.map(item => ({
  ...item,
  ChatGPT: 6 - item.ChatGPT,
  Perplexity: 6 - item.Perplexity,
  Claude: 6 - item.Claude,
  Gemini: 6 - item.Gemini,
}));

const searchEngineData = [
  { engine: 'ChatGPT', ranking: 2.1, color: '#10b981' },
  { engine: 'Perplexity', ranking: 2.8, color: '#3b82f6' },
  { engine: 'Claude', ranking: 2.0, color: '#f59e0b' },
  { engine: 'Gemini', ranking: 2.3, color: '#8b5cf6' },
];

const rankingDistributionData = [
  { position: '1-3', count: 30, percentage: 67, color: '#10b981' },
  { position: '4-6', count: 11, percentage: 24, color: '#f59e0b' },
  { position: '7-10', count: 4, percentage: 9, color: '#ef4444' },
];

export default function ProjectDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [project] = useState(dummyProject);
  const [keywords] = useState(dummyKeywords);
  const [scans] = useState(dummyScans);
  const [timeFilter, setTimeFilter] = useState("30d");

  const keywordsRef = useRef<HTMLDivElement>(null);
  const scansRef = useRef<HTMLDivElement>(null);
  const analyticsRef = useRef<HTMLDivElement>(null);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="p-6 space-y-6">
      <ProjectHeader project={project} />
      
      <NavigationTabs 
        project={project}
        keywordsRef={keywordsRef}
        scansRef={scansRef}
        analyticsRef={analyticsRef}
        scrollToSection={scrollToSection}
      />
      
      <StatsOverview project={project} />
      
      <RankingPerformanceChart 
        timeFilter={timeFilter}
        setTimeFilter={setTimeFilter}
        rankingTrendData={rankingTrendData}
      />
      
      <div ref={keywordsRef}>
        <KeywordsSection 
          keywords={keywords}
          timeFilter={timeFilter}
          setTimeFilter={setTimeFilter}
        />
      </div>
      
      <div ref={analyticsRef}>
        <AnalyticsSection 
          timeFilter={timeFilter}
          setTimeFilter={setTimeFilter}
          rankingDistributionData={rankingDistributionData}
          rankingTrendData={rankingTrendData}
        />
      </div>
      
      <div ref={scansRef}>
        <ScansHistorySection 
          scans={scans}
          timeFilter={timeFilter}
          setTimeFilter={setTimeFilter}
        />
      </div>
    </div>
  );
}