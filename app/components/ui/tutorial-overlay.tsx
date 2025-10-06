'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { X, ChevronLeft, ChevronRight, CheckCircle2, Circle } from 'lucide-react';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  completed?: boolean;
}

interface TutorialOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  steps: TutorialStep[];
  onStepComplete?: (stepId: string) => void;
  onTutorialComplete?: () => void;
}

export function TutorialOverlay({
  isOpen,
  onClose,
  steps,
  onStepComplete,
  onTutorialComplete
}: TutorialOverlayProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [highlightedElement, setHighlightedElement] = useState<HTMLElement | null>(null);

  const currentStep = steps[currentStepIndex];
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  useEffect(() => {
    if (!isOpen) return;

    // Reset to first step when tutorial opens
    setCurrentStepIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !currentStep?.targetSelector) return;

    // Find and highlight the target element
    const element = document.querySelector(currentStep.targetSelector) as HTMLElement;
    if (element) {
      setHighlightedElement(element);
      
      // Scroll element into view
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center',
        inline: 'center'
      });
    } else {
      setHighlightedElement(null);
    }

    return () => {
      setHighlightedElement(null);
    };
  }, [isOpen, currentStepIndex, currentStep?.targetSelector]);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      onTutorialComplete?.();
      onClose();
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const handleStepComplete = () => {
    onStepComplete?.(currentStep.id);
    handleNext();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
      
      {/* Spotlight effect */}
      {highlightedElement && (
        <div
          className="fixed inset-0 pointer-events-none z-50"
          style={{
            background: `radial-gradient(circle at ${
              highlightedElement.offsetLeft + highlightedElement.offsetWidth / 2
            }px ${
              highlightedElement.offsetTop + highlightedElement.offsetHeight / 2
            }px, transparent 0px, transparent ${
              Math.max(highlightedElement.offsetWidth, highlightedElement.offsetHeight) / 2 + 20
            }px, rgba(0, 0, 0, 0.5) ${
              Math.max(highlightedElement.offsetWidth, highlightedElement.offsetHeight) / 2 + 40
            }px)`
          }}
        />
      )}

      {/* Tutorial Card */}
      <div className="fixed inset-0 flex items-center justify-center p-4 z-50 pointer-events-none">
        <Card 
          className="w-full max-w-md pointer-events-auto shadow-2xl border-2 border-primary/20 bg-background/95 backdrop-blur-sm"
          style={{
            animation: 'slideInUp 0.3s ease-out'
          }}
        >
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  Step {currentStepIndex + 1} of {steps.length}
                </Badge>
                <div className="text-xs text-muted-foreground">
                  {Math.round(progress)}% complete
                </div>
              </div>
              <Button
                onClick={onClose}
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Progress bar */}
            <div className="w-full bg-muted rounded-full h-2 mt-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div>
              <CardTitle className="text-lg mb-2">{currentStep.title}</CardTitle>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {currentStep.description}
              </p>
            </div>

            {/* Step indicators */}
            <div className="flex items-center justify-center gap-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    index === currentStepIndex
                      ? 'bg-primary'
                      : index < currentStepIndex
                      ? 'bg-primary/60'
                      : 'bg-muted'
                  }`}
                />
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-between pt-2">
              <Button
                onClick={handlePrevious}
                variant="outline"
                size="sm"
                disabled={currentStepIndex === 0}
                className="flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  onClick={onClose}
                  variant="ghost"
                  size="sm"
                >
                  Skip Tutorial
                </Button>
                
                {currentStepIndex === steps.length - 1 ? (
                  <Button
                    onClick={handleStepComplete}
                    className="flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Complete
                  </Button>
                ) : (
                  <Button
                    onClick={handleNext}
                    className="flex items-center gap-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <style jsx>{`
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
}
