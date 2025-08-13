export const getRankingColor = (ranking: number): string => {
  if (ranking === 1) return "bg-green-500/10 text-green-700 border-green-500/20";
  if (ranking === 2) return "bg-green-400/10 text-green-600 border-green-400/20";
  if (ranking === 3) return "bg-lime-500/10 text-lime-700 border-lime-500/20";
  if (ranking === 4) return "bg-yellow-500/10 text-yellow-700 border-yellow-500/20";
  if (ranking === 5) return "bg-amber-500/10 text-amber-700 border-amber-500/20";
  if (ranking <= 7) return "bg-orange-500/10 text-orange-700 border-orange-500/20";
  if (ranking <= 10) return "bg-red-400/10 text-red-600 border-red-400/20";
  return "bg-red-600/10 text-red-700 border-red-600/20";
};

export const getSearchEngineColor = (engine: string): string => {
  switch (engine) {
    case "chatgpt": return "bg-green-500/10 text-green-600 border-green-500/20";
    case "perplexity": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
    case "claude": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
    case "gemini": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
    default: return "bg-muted text-muted-foreground";
  }
};

export const getRankingGrade = (ranking: number): string => {
  if (ranking === 1) return "Excellent";
  if (ranking <= 3) return "Very Good";
  if (ranking <= 5) return "Good";
  if (ranking <= 10) return "Fair";
  return "Needs Work";
};