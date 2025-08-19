// Simple helper functions for keyword data processing
// Most transformation logic moved to useProjectKeywordData hook

// Get ranking trend icon and color
export const getRankingTrend = (current?: number, previous?: number) => {
  if (!current || !previous) return { trend: "neutral", change: 0, color: "text-muted-foreground" };
  
  const change = previous - current; // Positive change = improvement (lower rank number is better)
  
  if (change > 0) {
    return {
      trend: "up" as const,
      change,
      color: "text-green-600"
    };
  } else if (change < 0) {
    return {
      trend: "down" as const,
      change: Math.abs(change),
      color: "text-red-600"
    };
  }
  
  return {
    trend: "neutral" as const,
    change: 0,
    color: "text-muted-foreground"
  };
};

// Calculate position change between two averages
export const calculatePositionChange = (current: number | null, previous: number | null): number => {
  if (!current || !previous) return 0;
  return Math.round(previous - current); // Positive = improvement (lower rank is better)
};