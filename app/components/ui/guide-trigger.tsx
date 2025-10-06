'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { motion } from 'framer-motion';

export function GuideTrigger() {
  const { isGuideOpen, openGuide } = usePersistentGuide();
  const [shouldShowTrigger, setShouldShowTrigger] = useState(false);

  // Check if guide should be shown based on dismissal and completion status
  useEffect(() => {
    const guideDismissed = localStorage.getItem('persistent-guide-dismissed');
    const completedSteps = localStorage.getItem('onboarding-completed-steps');
    
    // Check if onboarding is complete (6 features total)
    const isOnboardingComplete = completedSteps && JSON.parse(completedSteps).length >= 6;
    
    // Show trigger only if:
    // 1. Onboarding is NOT complete AND
    // 2. Guide was dismissed (user clicked X)
    setShouldShowTrigger(!isOnboardingComplete && !!guideDismissed);
  }, []);

  // Don't show trigger if guide is already open or shouldn't show trigger
  if (isGuideOpen || !shouldShowTrigger) return null;

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      className="fixed bottom-28 right-10 z-40"
    >
      <Button
        onClick={openGuide}
        className="h-12 w-12 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 bg-primary hover:bg-primary/90"
        size="sm"
        title="Show Features"
      >
        <BookOpen className="h-5 w-5" />
      </Button>
    </motion.div>
  );
}
