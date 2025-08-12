// Core application interfaces for airank.so

export interface Brand {
  id: string;
  name: string;
  clientId: string;
  keywords: string[];
  createdAt: Date;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  userId: string;
  createdAt: Date;
}

export interface RankingData {
  id: string;
  brandId: string;
  keyword: string;
  platform: 'perplexity' | 'gemini' | 'chatgpt' | 'claude' | 'other';
  rank: number | null;
  timestamp: Date;
  url?: string;
}

export interface DataForSEOResponse {
  task_id: string;
  status: 'completed' | 'pending' | 'failed';
  data: RankingResult[];
}

export interface RankingResult {
  keyword: string;
  platform: string;
  rank: number | null;
  url?: string;
  title?: string;
  snippet?: string;
}