export const getRankingColor = (ranking: number): string => {
  if (ranking === 1) return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  if (ranking === 2) return "bg-emerald-400/10 text-emerald-300 border-emerald-400/20";
  if (ranking === 3) return "bg-lime-500/10 text-lime-400 border-lime-500/20";
  if (ranking === 4) return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  if (ranking === 5) return "bg-amber-600/10 text-amber-300 border-amber-600/20";
  if (ranking <= 7) return "bg-orange-500/10 text-orange-400 border-orange-500/20";
  if (ranking <= 10) return "bg-rose-400/10 text-rose-300 border-rose-400/20";
  return "bg-rose-600/10 text-rose-400 border-rose-600/20";
};

export const getSearchEngineColor = (engine: string): string => {
  switch (engine) {
    case "chatgpt": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "perplexity": return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "claude": return "bg-orange-500/10 text-orange-400 border-orange-500/20";
    case "gemini": return "bg-purple-500/10 text-purple-400 border-purple-500/20";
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

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  
  const diffInMs = now.getTime() - date.getTime();
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  
  if (diffInHours < 1) {
    return "Just now";
  } else if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  } else if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
};