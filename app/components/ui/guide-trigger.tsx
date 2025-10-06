'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { motion } from 'framer-motion';

export function GuideTrigger() {
  const { isGuideOpen, openGuide, shouldShowTrigger } = usePersistentGuide();
  const [isMounted, setIsMounted] = useState(false);

  // Prevent hydration mismatch by only rendering after mount
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Don't render on server or if conditions aren't met
  if (!isMounted || isGuideOpen || !shouldShowTrigger()) return null;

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
