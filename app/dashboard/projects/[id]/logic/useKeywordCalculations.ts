import { useMemo } from "react";

export interface KeywordRankingData {
  chatgpt?: number | null;
  perplexity?: number | null;
  claude?: number | null;
  gemini?: number | null;
}

export interface KeywordHistoricalScan {
  scanDate: number;
  engines: {
    chatgpt?: { projectRank?: number };
    perplexity?: { projectRank?: number };
    claude?: { projectRank?: number };
    gemini?: { projectRank?: number };
  };
}

/**
 * Pure calculation functions - can be used anywhere
 */
export const calculateCurrentAverageRank = (ranking: KeywordRankingData): number | null => {
  const validRankings = [
    ranking.chatgpt,
    ranking.perplexity,
    ranking.claude,
    ranking.gemini
  ].filter((rank): rank is number => rank !== null && rank !== undefined);
  
  return validRankings.length > 0 
    ? validRankings.reduce((sum, rank) => sum + rank, 0) / validRankings.length 
    : null;
};

export const calculateHistoricalAverageRank = (historicalData: KeywordHistoricalScan[]): number | null => {
  if (!historicalData || historicalData.length === 0) return null;
  
  const allValidRanks = historicalData.flatMap(scan => 
    [
      scan.engines.chatgpt?.projectRank,
      scan.engines.perplexity?.projectRank,
      scan.engines.claude?.projectRank,
      scan.engines.gemini?.projectRank
    ].filter((rank): rank is number => rank !== null && rank !== undefined)
  );

  return allValidRanks.length > 0 
    ? allValidRanks.reduce((sum, rank) => sum + rank, 0) / allValidRanks.length
    : null;
};

export const calculateBestRank = (
  currentRanking: KeywordRankingData, 
  historicalData?: KeywordHistoricalScan[]
): number | null => {
  const allRanks: number[] = [];
  
  // Add current rankings
  const currentRanks = [
    currentRanking.chatgpt,
    currentRanking.perplexity,
    currentRanking.claude,
    currentRanking.gemini
  ].filter((rank): rank is number => rank !== null && rank !== undefined);
  
  allRanks.push(...currentRanks);
  
  // Add historical rankings
  if (historicalData && historicalData.length > 0) {
    const historicalRanks = historicalData.flatMap(scan => 
      [
        scan.engines.chatgpt?.projectRank,
        scan.engines.perplexity?.projectRank,
        scan.engines.claude?.projectRank,
        scan.engines.gemini?.projectRank
      ].filter((rank): rank is number => rank !== null && rank !== undefined)
    );
    
    allRanks.push(...historicalRanks);
  }

  return allRanks.length > 0 ? Math.min(...allRanks) : null;
};

export const calculatePositionChange = (historicalData: KeywordHistoricalScan[]): number => {
  if (!historicalData || historicalData.length < 2) return 0;

  const getAvgRankForScan = (scan: KeywordHistoricalScan) => {
    const ranks = [
      scan.engines.chatgpt?.projectRank,
      scan.engines.perplexity?.projectRank,
      scan.engines.claude?.projectRank,
      scan.engines.gemini?.projectRank
    ].filter((rank): rank is number => rank !== null && rank !== undefined);
    
    return ranks.length > 0 ? ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length : null;
  };

  const firstScan = historicalData[0];
  const latestScan = historicalData[historicalData.length - 1];
  
  const firstAvg = getAvgRankForScan(firstScan);
  const latestAvg = getAvgRankForScan(latestScan);

  if (firstAvg && latestAvg) {
    return Math.round(firstAvg - latestAvg); // Positive means improvement (lower rank number)
  }

  return 0;
};

/**
 * Shared calculations hook for keyword statistics
 * Used by both KeywordsTable and KeywordHistoricalChart to ensure consistency
 */
export const useKeywordCalculations = (
  currentRanking: KeywordRankingData,
  historicalData?: KeywordHistoricalScan[]
) => {
  return useMemo(() => {
    const currentAverage = calculateCurrentAverageRank(currentRanking);
    const historicalAverage = calculateHistoricalAverageRank(historicalData || []);
    const bestRank = calculateBestRank(currentRanking, historicalData);
    const positionChange = calculatePositionChange(historicalData || []);

    return {
      // Main metrics
      currentAverage: currentAverage ? Math.round(currentAverage * 10) / 10 : null,
      historicalAverage: historicalAverage ? Math.round(historicalAverage * 10) / 10 : null,
      bestRank,
      positionChange,
      
      // Helper flags
      hasCurrentData: currentAverage !== null,
      hasHistoricalData: historicalData && historicalData.length > 0,
      totalScans: historicalData?.length || 0,
      
      // Raw current rankings for display
      currentRankings: {
        chatgpt: currentRanking.chatgpt,
        perplexity: currentRanking.perplexity,
        claude: currentRanking.claude,
        gemini: currentRanking.gemini,
      }
    };
  }, [currentRanking, historicalData]);
};

export default useKeywordCalculations;