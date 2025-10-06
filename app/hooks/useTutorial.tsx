'use client';

import { useState, useEffect } from 'react';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  completed?: boolean;
}

export function useTutorial() {
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  // Tutorial steps for the dashboard
  const tutorialSteps: TutorialStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to trackings.ai! 🎉',
      description: 'Let\'s take a quick tour to help you get started with tracking AI search rankings.',
      position: 'top'
    },
    {
      id: 'create-project',
      title: 'Create Your First Project',
      description: 'Click here to create your first project and start tracking keywords across AI search engines like ChatGPT, Claude, and Perplexity.',
      targetSelector: '[data-tutorial="create-project"]',
      position: 'right'
    },
    {
      id: 'top-sources',
      title: 'Top Data Sources',
      description: 'This shows you the most cited sources across AI platforms. Swipe left/right to see different engines.',
      targetSelector: '[data-tutorial="top-sources"]',
      position: 'left'
    },
    {
      id: 'complete',
      title: 'You\'re All Set! 🚀',
      description: 'You\'ve completed the tutorial! Start creating projects and tracking your AI search rankings.',
      position: 'top'
    }
  ];

  // Check if user has seen tutorial before
  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('tutorial-completed');
    if (!hasSeenTutorial) {
      // Show tutorial after a short delay
      const timer = setTimeout(() => {
        setIsTutorialOpen(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const startTutorial = () => {
    setIsTutorialOpen(true);
  };

  const closeTutorial = () => {
    setIsTutorialOpen(false);
  };

  const completeTutorial = () => {
    localStorage.setItem('tutorial-completed', 'true');
    setIsTutorialOpen(false);
    
    // Dispatch custom event to notify Charla widget
    window.dispatchEvent(new CustomEvent('onboarding-complete'));
  };

  const completeStep = (stepId: string) => {
    setCompletedSteps(prev => new Set([...prev, stepId]));
  };

  const resetTutorial = () => {
    localStorage.removeItem('tutorial-completed');
    setCompletedSteps(new Set());
    setIsTutorialOpen(false);
  };

  return {
    isTutorialOpen,
    tutorialSteps,
    completedSteps,
    startTutorial,
    closeTutorial,
    completeTutorial,
    completeStep,
    resetTutorial
  };
}
