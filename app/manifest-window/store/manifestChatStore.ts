import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Message } from '@/interfaces';

interface ManifestChatState {
  messages: Message[];
  input: string;
  isLoading: boolean;
  error: string | null;
  setInput: (input: string) => void;
  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearMessages: () => void;
  addAIMessage: (content: string) => void;
}

export const useManifestChatStore = create<ManifestChatState>()(
  persist(
    (set, get) => ({
      messages: [],
      input: '',
      isLoading: false,
      error: null,
      
      setInput: (input) => set({ input }),
      
      addMessage: (message) => set((state) => ({ 
        messages: [...state.messages, message] 
      })),
      
      updateLastMessage: (content) => set((state) => {
        if (state.messages.length === 0) return state;
        
        const lastMessage = state.messages[state.messages.length - 1];
        const updatedMessage = { ...lastMessage, content: lastMessage.content + content };
        
        return {
          messages: [...state.messages.slice(0, -1), updatedMessage]
        };
      }),
      
      addAIMessage: (content: string) => set((state) => ({
        messages: [...state.messages, { role: 'assistant' as const, content }]
      })),
      
      setLoading: (isLoading) => set({ isLoading }),
      
      setError: (error) => set({ error }),
      
      clearMessages: () => set({ messages: [], input: '', error: null })
    }),
    {
      name: 'manifest-chat-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ 
        messages: state.messages, 
        input: state.input 
      }),
    }
  )
);