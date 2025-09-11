// Core application interfaces for airank.so

export interface Project {
  id: string;
  name: string;
  website: string;
  logo?: string;
  description?: string;
  keywords: ProjectKeyword[];
  keywordsCount: number;
  avgRanking: number;
  lastScan: string;
  rankingChange: number;
  status: "active" | "paused" | "scanning";
  createdAt: string;
  updatedAt: string;
}

export interface ProjectKeyword {
  keyword: string;
  group?: string;
  searchEngines: {
    chatgpt?: number;
    perplexity?: number;
    claude?: number;
    gemini?: number;
    google_ai_overview?: number;
    google_organic?: number;
  };
}

export interface Scan {
  id: string;
  projectId: string;
  name: string;
  status: "pending" | "running" | "completed" | "failed";
  progress?: number;
  results?: ScanResult[];
  createdAt: string;
  completedAt?: string;
}

export interface ScanResult {
  keyword: string;
  searchEngines: {
    chatgpt?: number;
    perplexity?: number;
    claude?: number;
    gemini?: number;
    google_ai_overview?: number;
    google_organic?: number;
  };
  previousPositions?: {
    chatgpt?: number;
    perplexity?: number;
    claude?: number;
    gemini?: number;
    google_ai_overview?: number;
    google_organic?: number;
  };
}
