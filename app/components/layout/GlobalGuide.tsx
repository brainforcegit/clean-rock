'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { PersistentGuide } from '../ui/persistent-guide';
import { GuideTrigger } from '../ui/guide-trigger';

interface GlobalGuideProps {
  children: React.ReactNode;
}

export function GlobalGuide({ children }: GlobalGuideProps) {
  const pathname = usePathname();
  const {
    isGuideOpen,
    closeGuide,
    openGuide,
    isGuideDismissed,
    isOnboardingComplete
  } = usePersistentGuide();

  // Define public routes where guide should not be visible
  const publicRoutes = [
    '/auth',
    '/share',
    '/thank-you-purchase-1',
    '/api'
  ];

  // Check if current route is public
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));

  // Auto-open guide on hard refresh if onboarding is not complete (only on protected routes)
  useEffect(() => {
    if (isPublicRoute) return; // Don't auto-open on public routes
    
    const isComplete = isOnboardingComplete();
    if (!isGuideDismissed && !isComplete && !isGuideOpen) {
      const timer = setTimeout(() => {
        openGuide();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isGuideDismissed, isOnboardingComplete, isGuideOpen, openGuide, isPublicRoute]);

  return (
    <>
      {children}
      
      {/* Floating Guide Trigger Button - Only show on protected routes */}
      {!isPublicRoute && <GuideTrigger />}
      
      {/* Persistent Guide - Only show on protected routes */}
      {!isPublicRoute && (
        <PersistentGuide
          isOpen={isGuideOpen}
          onClose={closeGuide}
        />
      )}
    </>
  );
}
