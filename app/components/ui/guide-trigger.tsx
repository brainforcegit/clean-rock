'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import { usePersistentGuide } from '../../hooks/usePersistentGuide';
import { motion } from 'framer-motion';

export function GuideTrigger() {
  const { isGuideOpen, openGuide } = usePersistentGuide();

  // Don't show trigger if guide is already open
  if (isGuideOpen) return null;

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      className="fixed bottom-6 right-6 z-40"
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
