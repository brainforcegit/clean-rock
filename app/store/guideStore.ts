import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface GuideState {
  isGuideOpen: boolean;
  isGuideDismissed: boolean;
  completedSteps: Set<string>;
  
  // Actions
  openGuide: () => void;
  closeGuide: () => void;
  dismissGuide: () => void;
  toggleGuide: () => void;
  addCompletedStep: (stepId: string) => void;
  resetGuide: () => void;
  
  // Computed
  isOnboardingComplete: () => boolean;
  shouldShowTrigger: () => boolean;
}

export const useGuideStore = create<GuideState>()(
  persist(
    (set, get) => ({
      isGuideOpen: false,
      isGuideDismissed: false,
      completedSteps: new Set<string>(),

      openGuide: () => set({ isGuideOpen: true }),
      
      closeGuide: () => set({ isGuideOpen: false }),
      
      dismissGuide: () => set({ 
        isGuideOpen: false, 
        isGuideDismissed: true 
      }),
      
      toggleGuide: () => set((state) => ({ 
        isGuideOpen: !state.isGuideOpen 
      })),
      
      addCompletedStep: (stepId: string) => set((state) => {
        const newSteps = new Set(state.completedSteps);
        newSteps.add(stepId);
        return { completedSteps: newSteps };
      }),
      
      resetGuide: () => set({ 
        isGuideOpen: true, 
        isGuideDismissed: false, 
        completedSteps: new Set() 
      }),
      
      isOnboardingComplete: () => {
        const { completedSteps } = get();
        return completedSteps.size >= 6; // 6 features total
      },
      
      shouldShowTrigger: () => {
        const { isGuideDismissed } = get();
        const isComplete = get().isOnboardingComplete();
        return isGuideDismissed && !isComplete;
      }
    }),
    {
      name: 'guide-store',
      partialize: (state) => ({
        isGuideDismissed: state.isGuideDismissed,
        completedSteps: Array.from(state.completedSteps)
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Convert array back to Set
          state.completedSteps = new Set(state.completedSteps as any);
          
          // Auto-open guide for new users or incomplete onboarding
          // Only run on client side to prevent hydration mismatch
          if (typeof window !== 'undefined') {
            const isComplete = state.isOnboardingComplete();
            if (!state.isGuideDismissed && !isComplete) {
              setTimeout(() => {
                state.openGuide();
              }, 2000);
            }
          }
        }
      }
    }
  )
);
