'use client';

import { useGuideStore } from '../store/guideStore';

export function usePersistentGuide() {
  const {
    isGuideOpen,
    isGuideDismissed,
    openGuide,
    closeGuide,
    dismissGuide,
    toggleGuide,
    resetGuide,
    addCompletedStep,
    isOnboardingComplete,
    shouldShowTrigger
  } = useGuideStore();

  // Add global functions for testing
  if (typeof window !== 'undefined') {
    (window as any).resetOnboarding = () => {
      resetGuide();
    };
    
    (window as any).showOnboarding = () => {
      openGuide();
    };
    
    (window as any).debugOnboarding = () => {
      console.log('Guide dismissed:', isGuideDismissed);
      console.log('Completed steps:', Array.from(useGuideStore.getState().completedSteps));
      console.log('Guide open state:', isGuideOpen);
      console.log('Onboarding complete:', isOnboardingComplete());
      console.log('Should show trigger:', shouldShowTrigger());
      console.log('Available functions: resetOnboarding(), showOnboarding()');
    };
  }

  return {
    isGuideOpen,
    isGuideDismissed,
    openGuide,
    closeGuide,
    dismissGuide,
    toggleGuide,
    resetGuide,
    addCompletedStep,
    isOnboardingComplete,
    shouldShowTrigger
  };
}
