import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

interface AgentStore {
  // UI State
  isOpen: boolean;
  isMinimized: boolean;
  isCompact: boolean;
  position: { x: number; y: number };

  // Conversation State
  messages: Message[];
  isTyping: boolean;

  // Actions
  openAgent: () => void;
  closeAgent: () => void;
  toggleMinimize: () => void;
  setCompact: (isCompact: boolean) => void;
  setPosition: (position: { x: number; y: number }) => void;
  addMessage: (role: "user" | "assistant", content: string) => void;
  setTyping: (isTyping: boolean) => void;
  clearMessages: () => void;

  // Helper
  shouldShowAgent: (userTier: string | undefined) => boolean;
}

export const useAgentStore = create<AgentStore>()(
  persist(
    (set, get) => ({
      // Initial State
      isOpen: false,
      isMinimized: false,
      isCompact: false,
      position: { x: 0, y: 0 }, // Will be calculated in component
      messages: [],
      isTyping: false,

      // Actions
      openAgent: () => set({ isOpen: true, isMinimized: false }),

      closeAgent: () => set({ isOpen: false }),

      toggleMinimize: () => set((state) => ({ isMinimized: !state.isMinimized })),

      setCompact: (isCompact) => set({ isCompact }),

      setPosition: (position) => set({ position }),

      addMessage: (role, content) =>
        set((state) => ({
          messages: [
            ...state.messages,
            {
              role,
              content,
              timestamp: Date.now(),
            },
          ],
        })),

      setTyping: (isTyping) => set({ isTyping }),

      clearMessages: () => set({ messages: [] }),

      // Helper to determine if agent should be shown
      shouldShowAgent: (userTier) => {
        // Only show for free users
        return userTier?.toLowerCase() === "free";
      },
    }),
    {
      name: "onboarding-agent-store",
      // Only persist messages, not position or UI state
      partialize: (state) => ({
        messages: state.messages,
      }),
    }
  )
);

// Global debug functions (like in guideStore)
if (typeof window !== "undefined") {
  (window as any).debugAgent = () => {
    console.log("=== Onboarding Agent Debug ===");
    console.log("Store State:", useAgentStore.getState());
  };

  (window as any).resetAgent = () => {
    console.log("Resetting onboarding agent...");
    localStorage.removeItem("onboarding-agent-store");
    useAgentStore.setState({
      isOpen: false,
      isMinimized: false,
      isCompact: false,
      position: { x: 0, y: 0 },
      messages: [],
      isTyping: false,
    });
    console.log("Agent reset complete! Refresh page to see centered agent.");
  };

  (window as any).showAgent = () => {
    console.log("Opening onboarding agent...");
    useAgentStore.getState().openAgent();
  };
}
