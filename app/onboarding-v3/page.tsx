'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Import all onboarding screens
import WelcomeScreen from '@/components/onboarding/WelcomeScreen';
import VSLScreen from '@/components/onboarding/VSLScreen';
import BusinessConnectScreen from '@/components/onboarding/BusinessConnectScreen';
import BeforeAfterMapScreen from '@/components/onboarding/BeforeAfterMapScreen';
import PricingScreen from '@/components/onboarding/PricingScreen';
import BiggestProblemScreen from '@/components/onboarding/BiggestProblemScreen';
import CitationsEducationScreen from '@/components/onboarding/CitationsEducationScreen';
import CitationsGenerationScreen from '@/components/onboarding/CitationsGenerationScreen';
import RankTrackingScreen from '@/components/onboarding/RankTrackingScreen';
import LocalRankAchievementScreen from '@/components/onboarding/LocalRankAchievementScreen';
import SpecialOfferScreen from '@/components/onboarding/SpecialOfferScreen';

interface OnboardingData {
  biggestProblem?: string;
  connectionType?: string;
  gmbConnected?: boolean;
  [key: string]: any;
}

export default function OnboardingV3Page() {
  const [step, setStep] = useState(1);
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({});
  const router = useRouter();
  const totalSteps = 11;

  // Check if returning from GMB OAuth
  useEffect(() => {
    const savedStep = localStorage.getItem('onboarding_step');
    const savedFlow = localStorage.getItem('onboarding_flow');
    
    if (savedFlow === 'v3' && savedStep) {
      setStep(parseInt(savedStep));
      // Clear the saved state
      localStorage.removeItem('onboarding_step');
      localStorage.removeItem('onboarding_flow');
      
      // Mark as GMB connected
      setOnboardingData((prev) => ({ 
        ...prev, 
        connectionType: 'gmb',
        gmbConnected: true 
      }));
    }
  }, []);

  const handleNext = (data: Partial<OnboardingData> = {}) => {
    setOnboardingData((prevData) => ({ ...prevData, ...data }));
    
    // Custom flow logic based on user selection
    if (step === 6 && data.biggestProblem) {
      // Skip to relevant screens based on problem selection
      if (data.biggestProblem === 'cant_rank_high') {
        setStep(7); // Go to citations education
      } else if (data.biggestProblem === 'issues_tracking') {
        setStep(9); // Go to rank tracking
      } else if (data.biggestProblem === 'getting_customers') {
        setStep(8); // Go to citations generation
      }
    } else {
      setStep(prevStep => Math.min(prevStep + 1, totalSteps));
    }
  };
  
  const handleBack = () => {
    // Custom back navigation logic
    if (step === 7 && onboardingData.biggestProblem === 'cant_rank_high') {
      setStep(6); // Back to problem selection
    } else if (step === 9 && onboardingData.biggestProblem === 'issues_tracking') {
      setStep(6); // Back to problem selection
    } else if (step === 8 && onboardingData.biggestProblem === 'getting_customers') {
      setStep(6); // Back to problem selection
    } else {
      setStep(prevStep => Math.max(prevStep - 1, 1));
    }
  };

  const handleFinish = () => {
    console.log('Onboarding V3 finished with data:', onboardingData);
    
    // Send analytics event with connection type and problem selection
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'onboarding_v3_complete', {
        connection_type: onboardingData.connectionType,
        gmb_connected: onboardingData.gmbConnected || false,
        biggest_problem: onboardingData.biggestProblem,
        selected_plan: onboardingData.selectedPlan,
        completed_steps: Object.keys(onboardingData).length
      });
    }
    
    // If GMB was connected, redirect to GBP page, otherwise dashboard
    if (onboardingData.connectionType === 'gmb' || onboardingData.gmbConnected) {
      router.push('/gbp');
    } else {
      router.push('/dashboard');
    }
  };

  // Save state before GMB redirect
  const handleBusinessConnect = (data: any) => {
    if (data.connectionType === 'gmb') {
      // This will be handled by BusinessConnectScreen redirect
      // State is saved there
    } else {
      handleNext(data);
    }
  };

  return (
    <div>
      {step === 1 && <WelcomeScreen onNext={handleNext} />}
      {step === 2 && <VSLScreen onNext={handleNext} onBack={handleBack} />}
      {step === 3 && <BusinessConnectScreen onNext={handleBusinessConnect} onBack={handleBack} />}
      {step === 4 && <BeforeAfterMapScreen onNext={handleNext} onBack={handleBack} businessData={onboardingData.businessData} />}
      {step === 5 && <PricingScreen onNext={handleNext} onBack={handleBack} businessName={onboardingData.businessData?.name} />}
      {step === 6 && <BiggestProblemScreen onNext={handleNext} onBack={handleBack} />}
      {step === 7 && <CitationsEducationScreen onNext={handleNext} onBack={handleBack} />}
      {step === 8 && <CitationsGenerationScreen onNext={handleNext} onBack={handleBack} />}
      {step === 9 && <RankTrackingScreen onNext={handleNext} onBack={handleBack} />}
      {step === 10 && <LocalRankAchievementScreen onNext={handleNext} onBack={handleBack} />}
      {step === 11 && <SpecialOfferScreen onFinish={handleFinish} onBack={handleBack} />}
    </div>
  );
}
