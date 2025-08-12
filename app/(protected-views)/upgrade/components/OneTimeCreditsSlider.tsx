'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useOneTimeLeadCredits } from '../hooks/useOneTimeLeadCredits';
import Image from 'next/image';
import Link from 'next/link';
import { cf } from "@/lib/cf"

interface OneTimeCreditsSliderProps {
  title?: string;
  description?: string;
}

export default function OneTimeCreditsSlider({
  title = 'One-Time Lead Credits',
  description = 'Buy One-Time Lead Search Credits. No Subscription Required. Credits Don\'t Expire.'
}: OneTimeCreditsSliderProps) {
  const { packages, isLoading, error, handlePurchase } = useOneTimeLeadCredits();
  const [selectedPackage, setSelectedPackage] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Update selected package when packages load
  useEffect(() => {
    if (packages.length > 0) {
      // Find the most popular package (middle one) or default to index 1
      const popularIndex = Math.floor(packages.length / 2);
      setSelectedPackage(popularIndex);
    }
  }, [packages]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !sliderRef.current || packages.length === 0) return;
    
    const rect = sliderRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newIndex = Math.round(percentage * (packages.length - 1));
    
    setSelectedPackage(newIndex);
  }, [isDragging, packages.length]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleSliderClick = useCallback((e: React.MouseEvent) => {
    if (!sliderRef.current || packages.length === 0) return;
    
    const rect = sliderRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newIndex = Math.round(percentage * (packages.length - 1));
    
    setSelectedPackage(newIndex);
  }, [packages.length]);

  // Add global mouse event listeners
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const onPurchaseClick = () => {
    if (selectedPackage >= 0 && selectedPackage < packages.length) {
      handlePurchase(packages[selectedPackage]);
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <Card className="w-full max-w-3xl mx-auto bg-white border border-blue-200 shadow-xl shadow-blue-600/10">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mb-4 size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto"></div>
            <p className="text-gray-600 text-sm">Loading credit packages...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show error state
  if (error || packages.length === 0) {
    return (
      <Card className="w-full max-w-3xl mx-auto bg-white border border-red-200">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <p className="text-red-600 text-sm">{error || 'No credit packages available'}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentPackage = packages[selectedPackage];
  const popularIndex = Math.floor(packages.length / 2); // Consider middle package as popular

  return (
    <Card className="w-full max-w-3xl mx-auto bg-white border border-blue-200 shadow-xl shadow-blue-600/10 overflow-hidden">
      {/* Top Banner */}
      <div className="bg-blue-50 border-b border-blue-100 px-6 py-3">
        <p className="text-sm font-medium text-blue-700 text-center">
          💡 Save up to 30% more by upgrading to a{' '}
          <Link 
            href="/upgrade?tab=growth" 
            className="underline hover:text-blue-800 transition-colors"
          >
            Growth plan
          </Link>
        </p>
      </div>
      
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Image
              src={cf("/images/coins.png")}
              alt="Lead Credits"
              width={32}
              height={32}
              className="object-contain"
            />
          </div>
          <div>
            <CardTitle className="text-lg font-semibold text-gray-900">
              {title}
            </CardTitle>
            <p className="text-sm text-gray-500">
              {description}
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Credits Display */}
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-lg">
                {currentPackage?.credits?.toLocaleString() || '0'} Lead Credits
              </span>
            </div>
            <div className="text-sm text-gray-600">
              = {Math.floor((currentPackage?.credits || 0) / 5).toLocaleString()} potential clients
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-gray-900">
              ${currentPackage?.amount || 0}
            </div>
            <div className="text-xs text-gray-500">
              One-time purchase
            </div>
          </div>
        </div>

        {/* Slider */}
        <div className="pt-5">
          <div className="relative py-4">
            {/* Background track */}
            <div 
              ref={sliderRef}
              className="w-full h-3 bg-gray-200 rounded-full cursor-pointer"
              onClick={handleSliderClick}
            >
              {/* Progress track (blue gradient) */}
              <div 
                className="h-3 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-200"
                style={{
                  width: `${(selectedPackage / (packages.length - 1)) * 100}%`
                }}
              />
            </div>
            
            {/* Popular plan indicator */}
            {popularIndex >= 0 && (
              <>
                {/* Popular plan marker on track */}
                <div 
                  className={`absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 transition-all duration-300 z-10 ${
                    selectedPackage === popularIndex 
                      ? 'w-4 h-4 bg-gradient-to-r from-orange-400 to-orange-500' 
                      : 'w-3 h-3 bg-orange-500'
                  } rounded-full border-2 border-white shadow-lg`}
                  style={{
                    left: `${(popularIndex / (packages.length - 1)) * 100}%`,
                    boxShadow: selectedPackage === popularIndex 
                      ? '0 0 20px rgba(251, 146, 60, 0.6), 0 0 40px rgba(251, 146, 60, 0.3)' 
                      : '0 2px 8px rgba(0, 0, 0, 0.15)'
                  }}
                />
                
                {/* Popular plan label */}
                <div 
                  className="absolute transform -translate-x-1/2 z-5"
                  style={{
                    left: `${(popularIndex / (packages.length - 1)) * 100}%`,
                    top: '-8px'
                  }}
                >
                  <div className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap shadow-md -mt-2">
                    Most Popular
                  </div>
                  {/* Arrow pointing down */}
                  <div className="w-0 h-0 border-l-2 border-r-2 border-t-4 border-l-transparent border-r-transparent border-t-orange-500 mx-auto"></div>
                </div>
              </>
            )}
            
            {/* Custom handle */}
            <div 
              className={`absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 w-6 h-6 bg-white border-2 border-blue-600 rounded-full shadow-lg cursor-grab transition-all duration-200 hover:scale-110 z-20 ${isDragging ? 'cursor-grabbing scale-110' : ''}`}
              style={{
                left: `${(selectedPackage / (packages.length - 1)) * 100}%`,
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
              }}
              onMouseDown={handleMouseDown}
            />
          </div>
          
          <div className="flex justify-between text-xs text-gray-500">
            <span>${packages[0]?.amount || '0'}</span>
            <span>${packages[packages.length - 1]?.amount || '0'}</span>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex flex-col items-center gap-3 pt-2">
          <Button
            onClick={onPurchaseClick}
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-24"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Processing...
              </div>
            ) : (
              'Buy Now'
            )}
          </Button>
          <p className="text-xs text-gray-400">5 credits = 1 client</p>
        </div>
      </CardContent>
    </Card>
  );
} 