import { Keyword } from "../components/types";

// Unified keyword interface for consistent display
export interface UnifiedKeywordData {
  id?: string;
  keyword: string;
  rankings: {
    chatgpt: number | null;
    perplexity: number | null;
    claude: number | null;
    gemini: number | null;
  };
  previousRankings?: {
    chatgpt?: number | null;
    perplexity?: number | null;
    claude?: number | null;
    gemini?: number | null;
  };
  averageRanking?: number;
  positionChange?: number;
}

// Transform legacy Keyword type to unified format
export function transformKeywordToUnified(keyword: Keyword): UnifiedKeywordData {
  // Convert large/invalid numbers to null to display as "-"
  const cleanRanking = (rank: number | null | undefined) => {
    if (!rank || rank >= 999) return null;
    return rank;
  };

  const rankings = {
    chatgpt: cleanRanking(keyword.searchEngines.chatgpt),
    perplexity: cleanRanking(keyword.searchEngines.perplexity),
    claude: cleanRanking(keyword.searchEngines.claude),
    gemini: cleanRanking(keyword.searchEngines.gemini),
  };

  // Calculate average only from valid rankings
  const validRankings = Object.values(rankings).filter((rank): rank is number => rank !== null);
  const averageRanking = validRankings.length > 0 
    ? validRankings.reduce((sum, rank) => sum + rank, 0) / validRankings.length 
    : undefined;

  return {
    id: keyword.id,
    keyword: keyword.keyword,
    rankings,
    averageRanking,
    positionChange: keyword.positionChange || undefined,
  };
}

// Transform scan results to unified format
export function transformScanResultToUnified(scanResult: {
  keyword: string;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
  previousPositions?: {
    chatgpt?: number;
    perplexity?: number;
    claude?: number;
    gemini?: number;
  };
}, index?: number): UnifiedKeywordData {
  const rankings = {
    chatgpt: scanResult.searchEngines.chatgpt || null,
    perplexity: scanResult.searchEngines.perplexity || null,
    claude: scanResult.searchEngines.claude || null,
    gemini: scanResult.searchEngines.gemini || null,
  };

  // Calculate average ranking
  const validRankings = Object.values(rankings).filter((rank): rank is number => rank !== null);
  const averageRanking = validRankings.length > 0 
    ? validRankings.reduce((sum, rank) => sum + rank, 0) / validRankings.length 
    : undefined;

  return {
    id: `scan-${index}`,
    keyword: scanResult.keyword,
    rankings,
    previousRankings: scanResult.previousPositions ? {
      chatgpt: scanResult.previousPositions.chatgpt || null,
      perplexity: scanResult.previousPositions.perplexity || null,
      claude: scanResult.previousPositions.claude || null,
      gemini: scanResult.previousPositions.gemini || null,
    } : undefined,
    averageRanking,
  };
}

// Transform Convex keyword results to unified format (updated for new schema)
export function transformConvexKeywordToUnified(keywordResult: {
  keyword: string;
  engines: Record<"chatgpt" | "claude" | "gemini" | "perplexity", {
    rankings: string[];
    projectRank?: number;
    sources: Array<{ title: string; url: string }>;
    status: string;
    error?: string;
  } | null>;
  averageRank: number | null;
  lastScanned: number;
}, index?: number): UnifiedKeywordData {
  const rankings = {
    chatgpt: keywordResult.engines.chatgpt?.projectRank || null,
    perplexity: keywordResult.engines.perplexity?.projectRank || null,
    claude: keywordResult.engines.claude?.projectRank || null,
    gemini: keywordResult.engines.gemini?.projectRank || null,
  };

  // Use pre-calculated averageRank or calculate from rankings
  const averageRanking = keywordResult.averageRank || (() => {
    const validRankings = Object.values(rankings).filter((rank): rank is number => rank !== null);
    return validRankings.length > 0 
      ? validRankings.reduce((sum, rank) => sum + rank, 0) / validRankings.length 
      : undefined;
  })();

  return {
    id: `convex-${index}`,
    keyword: keywordResult.keyword,
    rankings,
    averageRanking,
  };
}