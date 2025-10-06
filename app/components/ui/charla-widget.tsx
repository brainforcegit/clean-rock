'use client';

import React, { useEffect } from 'react';

export function CharlaWidget() {
  useEffect(() => {
    // Check if onboarding is complete
    const checkOnboardingStatus = () => {
      const guideDismissed = localStorage.getItem('persistent-guide-dismissed');
      const tutorialCompleted = localStorage.getItem('tutorial-completed');
      
      // Show widget if either onboarding method is completed
      const onboardingComplete = guideDismissed || tutorialCompleted;
      
      if (onboardingComplete) {
        // Check if widget already exists to avoid duplicates
        const existingWidget = document.querySelector('charla-widget');
        if (!existingWidget) {
          // Create and load Charla widget
          const widgetElement = document.createElement('charla-widget');
          widgetElement.setAttribute("p", "32c43d9b-8963-4de7-83be-b3734ee7e999");
          document.body.appendChild(widgetElement);
          
          const widgetCode = document.createElement('script');
          widgetCode.src = 'https://app.getcharla.com/widget/widget.js';
          document.body.appendChild(widgetCode);
        }
      }
    };

    // Check immediately and also listen for storage changes
    checkOnboardingStatus();
    
    // Listen for storage changes to show widget when onboarding completes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'persistent-guide-dismissed' || e.key === 'tutorial-completed') {
        checkOnboardingStatus();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom events (for same-tab updates)
    const handleOnboardingComplete = () => {
      checkOnboardingStatus();
    };

    window.addEventListener('onboarding-complete', handleOnboardingComplete);

    // Add global function for testing (can be called from console)
    (window as any).showCharlaWidget = () => {
      const existingWidget = document.querySelector('charla-widget');
      if (!existingWidget) {
        const widgetElement = document.createElement('charla-widget');
        widgetElement.setAttribute("p", "32c43d9b-8963-4de7-83be-b3734ee7e999");
        document.body.appendChild(widgetElement);
        
        const widgetCode = document.createElement('script');
        widgetCode.src = 'https://app.getcharla.com/widget/widget.js';
        document.body.appendChild(widgetCode);
      }
    };

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('onboarding-complete', handleOnboardingComplete);
      delete (window as any).showCharlaWidget;
    };
  }, []);

  return null;
}
