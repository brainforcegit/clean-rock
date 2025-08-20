export const getRankingColor = (ranking: number): string => {
  if (ranking === 1) return "ranking-excellent";
  if (ranking === 2) return "ranking-excellent";
  if (ranking === 3) return "ranking-very-good";
  if (ranking === 4) return "ranking-good";
  if (ranking === 5) return "ranking-good";
  if (ranking <= 7) return "ranking-good";
  if (ranking <= 10) return "ranking-fair";
  return "ranking-needs-work";
};

export const getSearchEngineColor = (engine: string): string => {
  switch (engine) {
    case "chatgpt": return "engine-chatgpt";
    case "perplexity": return "engine-perplexity";
    case "claude": return "engine-claude";
    case "gemini": return "engine-gemini";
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
