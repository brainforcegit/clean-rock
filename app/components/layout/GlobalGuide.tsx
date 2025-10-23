'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { PersistentGuide } from '../ui/persistent-guide';
import { GuideTrigger } from '../ui/guide-trigger';
import { useCurrentConvexUser } from '../../hooks/useCurrentConvexUser';

interface GlobalGuideProps {
  children: React.ReactNode;
}

export function GlobalGuide({ children }: GlobalGuideProps) {
  const pathname = usePathname();
  const convexUser = useCurrentConvexUser();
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

  // Check if user is on free tier (they'll use AI agent instead)
  const isFreeUser = convexUser?.subscriptionTier?.toLowerCase() === "free";

  // Auto-open guide on hard refresh if onboarding is not complete (only on protected routes and not free users)
  useEffect(() => {
    if (isPublicRoute || isFreeUser) return; // Don't auto-open on public routes or for free users

    const isComplete = isOnboardingComplete();
    if (!isGuideDismissed && !isComplete && !isGuideOpen) {
      const timer = setTimeout(() => {
        openGuide();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isGuideDismissed, isOnboardingComplete, isGuideOpen, openGuide, isPublicRoute, isFreeUser]);

  return (
    <>
      {children}

      {/* Floating Guide Trigger Button - Only show on protected routes and NOT for free users (they have AI agent) */}
      {!isPublicRoute && !isFreeUser && <GuideTrigger />}

      {/* Persistent Guide - Only show on protected routes and NOT for free users (they have AI agent) */}
      {!isPublicRoute && !isFreeUser && (
        <PersistentGuide
          isOpen={isGuideOpen}
          onClose={closeGuide}
        />
      )}
    </>
  );
}
