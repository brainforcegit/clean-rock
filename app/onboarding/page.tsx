'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

// Import all onboarding screens
import WelcomeScreen from '@/components/onboarding/WelcomeScreen';
import CitationsEducationScreen from '@/components/onboarding/CitationsEducationScreen';
import RankTrackingScreen from '@/components/onboarding/RankTrackingScreen';
import SpecialOfferScreen from '@/components/onboarding/SpecialOfferScreen';

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [onboardingData, setOnboardingData] = useState({});
  const router = useRouter();
  const totalSteps = 4;

  const handleNext = (data = {}) => {
    setOnboardingData(prevData => ({ ...prevData, ...data }));
    setStep(prevStep => Math.min(prevStep + 1, totalSteps));
  };
  
  const handleBack = () => {
    setStep(prevStep => Math.max(prevStep - 1, 1));
  };

  const handleFinish = () => {
    console.log('Onboarding finished with data:', onboardingData);
    // TODO: Handle offer claim logic if necessary
    // TODO: Send onboardingData to backend
    router.push('/dashboard');
  };

  return (
    <div>
      {step === 1 && <WelcomeScreen onNext={handleNext} />} 
      {step === 2 && <CitationsEducationScreen onNext={handleNext} onBack={handleBack} />}
      {step === 3 && <RankTrackingScreen onNext={handleNext} onBack={handleBack} />}
      {step === 4 && <SpecialOfferScreen onFinish={handleFinish} onBack={handleBack} />}
    </div>
  );
}
