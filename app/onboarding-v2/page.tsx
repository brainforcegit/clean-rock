'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

// Import all onboarding screens
import WelcomeScreen from '@/components/onboarding/WelcomeScreen';
import BusinessSetupScreen from '@/components/onboarding/BusinessSetupScreen';
import PricingScreen from '@/components/onboarding/PricingScreen';
import BiggestProblemScreen from '@/components/onboarding/BiggestProblemScreen';
import CitationsEducationScreen from '@/components/onboarding/CitationsEducationScreen';
import CitationsGenerationScreen from '@/components/onboarding/CitationsGenerationScreen';
import RankTrackingScreen from '@/components/onboarding/RankTrackingScreen';
import LocalRankAchievementScreen from '@/components/onboarding/LocalRankAchievementScreen';
import SpecialOfferScreen from '@/components/onboarding/SpecialOfferScreen';

interface OnboardingData {
  biggestProblem?: string;
  [key: string]: any;
}

export default function OnboardingV2Page() {
  const [step, setStep] = useState(1);
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({});
  const router = useRouter();
  const totalSteps = 9;

  const handleNext = (data: Partial<OnboardingData> = {}) => {
    setOnboardingData((prevData) => ({ ...prevData, ...data }));
    
    // Custom flow logic based on user selection
    if (step === 4 && data.biggestProblem) {
      // Skip to relevant screens based on problem selection
      if (data.biggestProblem === 'cant_rank_high') {
        setStep(5); // Go to citations education
      } else if (data.biggestProblem === 'issues_tracking') {
        setStep(7); // Go to rank tracking
      } else if (data.biggestProblem === 'getting_customers') {
        setStep(6); // Go to citations generation
      }
    } else {
      setStep(prevStep => Math.min(prevStep + 1, totalSteps));
    }
  };
  
  const handleBack = () => {
    // Custom back navigation logic
    if (step === 5 && onboardingData.biggestProblem === 'cant_rank_high') {
      setStep(4); // Back to problem selection
    } else if (step === 7 && onboardingData.biggestProblem === 'issues_tracking') {
      setStep(4); // Back to problem selection
    } else if (step === 6 && onboardingData.biggestProblem === 'getting_customers') {
      setStep(4); // Back to problem selection
    } else {
      setStep(prevStep => Math.max(prevStep - 1, 1));
    }
  };

  const handleFinish = () => {
    console.log('Onboarding V2 finished with data:', onboardingData);
    // Send analytics event with problem selection
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'onboarding_v2_complete', {
        biggest_problem: onboardingData.biggestProblem,
        completed_steps: Object.keys(onboardingData).length
      });
    }
    router.push('/dashboard');
  };

  // Dynamic progress calculation based on flow
  const getProgressPercentage = () => {
    if (onboardingData.biggestProblem) {
      // Adjusted progress for shortened flows
      const progressMap: { [key: number]: number } = {
        1: 11, // Welcome
        2: 22, // Business setup
        3: 33, // Pricing
        4: 44, // Problem selection
        5: 55, // Education screens
        6: 66,
        7: 77,
        8: 88, // Achievement
        9: 100 // Special offer
      };
      return progressMap[step] || 0;
    }
    return (step / totalSteps) * 100;
  };

  return (
    <div>
      {step === 1 && <WelcomeScreen onNext={handleNext} />}
      {step === 2 && <BusinessSetupScreen onNext={handleNext} onBack={handleBack} />}
      {step === 3 && <PricingScreen onNext={handleNext} onBack={handleBack} businessName={onboardingData.businessData?.name} />}
      {step === 4 && <BiggestProblemScreen onNext={handleNext} onBack={handleBack} />}
      {step === 5 && <CitationsEducationScreen onNext={handleNext} onBack={handleBack} />}
      {step === 6 && <CitationsGenerationScreen onNext={handleNext} onBack={handleBack} />}
      {step === 7 && <RankTrackingScreen onNext={handleNext} onBack={handleBack} />}
      {step === 8 && <LocalRankAchievementScreen onNext={handleNext} onBack={handleBack} />}
      {step === 9 && <SpecialOfferScreen onFinish={handleFinish} onBack={handleBack} />}
    </div>
  );
}