'use client';

import React from 'react';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { PersistentGuide } from '../ui/persistent-guide';
import { GuideTrigger } from '../ui/guide-trigger';

interface GlobalGuideProps {
  children: React.ReactNode;
}

export function GlobalGuide({ children }: GlobalGuideProps) {
  const {
    isGuideOpen,
    closeGuide
  } = usePersistentGuide();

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
