'use client';

import { useState, useEffect } from 'react';

export function usePersistentGuide() {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Check if user has dismissed the guide and if onboarding is complete
  useEffect(() => {
    const guideDismissed = localStorage.getItem('persistent-guide-dismissed');
    const completedSteps = localStorage.getItem('onboarding-completed-steps');
    
    // Check if onboarding is complete (6 features total)
    const isOnboardingComplete = completedSteps && JSON.parse(completedSteps).length >= 6;
    
    // Only show guide if onboarding is not complete AND not dismissed
    if (!isOnboardingComplete && !guideDismissed) {
      const timer = setTimeout(() => {
        setIsGuideOpen(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
    
    // Add global function for testing
    (window as any).resetOnboarding = () => {
      localStorage.removeItem('persistent-guide-dismissed');
      localStorage.removeItem('onboarding-completed-steps');
      setIsGuideOpen(true);
    };
    
    (window as any).showOnboarding = () => {
      setIsGuideOpen(true);
    };
    
    // Debug function to check state
    (window as any).debugOnboarding = () => {
      console.log('Guide dismissed:', localStorage.getItem('persistent-guide-dismissed'));
      console.log('Completed steps:', localStorage.getItem('onboarding-completed-steps'));
      console.log('Guide open state:', isGuideOpen);
      console.log('Available functions: resetOnboarding(), showOnboarding()');
    };
  }, []); // Removed isGuideOpen from dependency array to prevent infinite loop

  const openGuide = () => {
    setIsGuideOpen(true);
  };

  const closeGuide = () => {
    setIsGuideOpen(false);
    localStorage.setItem('persistent-guide-dismissed', 'true');
    
    // Dispatch custom event to notify Charla widget
    window.dispatchEvent(new CustomEvent('onboarding-complete'));
  };

  const toggleGuide = () => {
    setIsGuideOpen(prev => !prev);
  };

  const resetGuide = () => {
    localStorage.removeItem('persistent-guide-dismissed');
    setIsGuideOpen(true);
  };

  return {
    isGuideOpen,
    openGuide,
    closeGuide,
    toggleGuide,
    resetGuide
  };
}
