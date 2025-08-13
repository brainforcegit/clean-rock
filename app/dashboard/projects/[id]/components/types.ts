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
  currentRanking: number;
  previousRanking?: number;
  positionChange: number;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
  lastUpdated: string;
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