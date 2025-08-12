import { create } from 'zustand';
import { Doc } from "@/convex/_generated/dataModel";

interface ChatState {
  isOpen: boolean;
  selectedAsset: {
    _id: string;
    format: string;
    content: string;
  } | null;
  brandTone?: string;
  
  // Actions
  openChat: (asset: { _id: string; format: string; content: string }, brandTone?: string) => void;
  closeChat: () => void;
  updateAsset: (newContent: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  isOpen: false,
  selectedAsset: null,
  brandTone: undefined,
  
  openChat: (asset, brandTone) => set({ 
    isOpen: true, 
    selectedAsset: asset,
    brandTone 
  }),
  
  closeChat: () => set({ 
    isOpen: false, 
    selectedAsset: null,
    brandTone: undefined 
  }),
  
  updateAsset: (newContent) => set((state) => ({
    selectedAsset: state.selectedAsset ? {
      ...state.selectedAsset,
      content: newContent
    } : null
  })),
}));