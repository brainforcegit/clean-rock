export interface ProjectDetails {
  id: string;
  name: string;
  website: string;
  logo?: string;
  description: string;
  keywordsCount: number;
  avgRanking: number;
  lastScan: string;
  rankingChange: number;
  status: "active" | "paused" | "scanning";
  createdAt: string;
}

export interface Keyword {
  id: string;
  keyword: string;
  currentRanking?: number;
  previousRanking?: number;
  positionChange?: number;
  searchEngines: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
  };
  lastUpdated: string;
  hasRankingData?: boolean;
}

export interface Scan {
  id: string;
  type: "one-time" | "recurring";
  status: "completed" | "running" | "failed";
  keywordsScanned: number;
  startedAt: string;
  completedAt?: string;
  avgRanking: number;
}