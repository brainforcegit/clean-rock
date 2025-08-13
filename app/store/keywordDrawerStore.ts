import { create } from 'zustand';

interface KeywordDrawerState {
  isOpen: boolean;
  selectedKeyword: string | null;
  competitors: Array<{
    company: string;
    avgRanking: number;
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  }> | null;
  openDrawer: (keyword: string, competitors?: Array<{
    company: string;
    avgRanking: number;
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  }>) => void;
  closeDrawer: () => void;
}

export const useKeywordDrawerStore = create<KeywordDrawerState>((set) => ({
  isOpen: false,
  selectedKeyword: null,
  competitors: null,
  openDrawer: (keyword, competitors) => set({ 
    isOpen: true, 
    selectedKeyword: keyword,
    competitors: competitors || null
  }),
  closeDrawer: () => set({ 
    isOpen: false, 
    selectedKeyword: null,
    competitors: null
  }),
}));