'use client';

import React, { useEffect } from 'react';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { PersistentGuide } from '../ui/persistent-guide';
import { GuideTrigger } from '../ui/guide-trigger';

interface GlobalGuideProps {
  children: React.ReactNode;
}

export function GlobalGuide({ children }: GlobalGuideProps) {
  const {
    isGuideOpen,
    closeGuide,
    openGuide,
    isGuideDismissed,
    isOnboardingComplete
  } = usePersistentGuide();

  // Auto-open guide on hard refresh if onboarding is not complete
  useEffect(() => {
    const isComplete = isOnboardingComplete();
    if (!isGuideDismissed && !isComplete && !isGuideOpen) {
      const timer = setTimeout(() => {
        openGuide();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isGuideDismissed, isOnboardingComplete, isGuideOpen, openGuide]);

  return (
    <>
      {children}
      
      {/* Floating Guide Trigger Button */}
      <GuideTrigger />
      
      {/* Persistent Guide - Available on all pages */}
      <PersistentGuide
        isOpen={isGuideOpen}
        onClose={closeGuide}
      />
    </>
  );
}
