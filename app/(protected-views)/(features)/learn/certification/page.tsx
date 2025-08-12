"use client";

import React, { useState } from 'react';
import { Trophy, CheckCircle, Lock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { isCertificationUnlocked, getCompletionPercentage } from '@/lib/learn-progress';

export default function CertificationPage() {
  const [isUnlocked] = useState(isCertificationUnlocked());
  const [completionPercentage] = useState(getCompletionPercentage());

  const handleStartCertification = () => {
    if (isUnlocked) {
      alert('Congratulations! You have unlocked the certification exam. This would normally start the certification process.');
    } else {
      alert('Complete all learn modules to unlock certification!');
    }
  };

  return (
    <div className="py-6 px-4">
      <div className="mb-8">
        <Link 
          href="/learn" 
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Academy
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">LocalRank SEO Certification</h1>
        <p className="text-gray-600">Prove your local SEO expertise with our comprehensive certification program</p>
      </div>

      {!isUnlocked && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-8">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 text-orange-600" />
            <div>
              <p className="font-semibold text-orange-900">Certification Locked</p>
              <p className="text-sm text-orange-700">
                Complete all learn modules to unlock certification. Progress: {completionPercentage}%
              </p>
            </div>
          </div>
          <div className="mt-3 w-full h-2 bg-orange-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-orange-500 transition-all duration-500"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      )}

      <div className={`${isUnlocked ? 'bg-gradient-to-r from-green-600 to-blue-600' : 'bg-gradient-to-r from-gray-400 to-gray-500'} text-white rounded-xl p-8 text-center mb-8`}>
        {isUnlocked ? (
          <CheckCircle className="h-16 w-16 mx-auto mb-4" />
        ) : (
          <Trophy className="h-16 w-16 mx-auto mb-4 opacity-50" />
        )}
        <h2 className="text-2xl font-bold mb-2">LocalRank SEO Certification</h2>
        <p className={`${isUnlocked ? 'text-green-100' : 'text-gray-300'} mb-6`}>
          {isUnlocked ? 'Ready to earn your certification!' : 'Complete all modules to unlock'}
        </p>
        <div className="grid md:grid-cols-3 gap-4 text-sm mb-6">
          <div className="bg-white/10 rounded-lg p-3">
            <strong className="block">29 Lessons</strong>
            <span className={isUnlocked ? 'text-green-100' : 'text-gray-300'}>Complete curriculum</span>
          </div>
          <div className="bg-white/10 rounded-lg p-3">
            <strong className="block">Final Exam</strong>
            <span className={isUnlocked ? 'text-green-100' : 'text-gray-300'}>80% passing score</span>
          </div>
          <div className="bg-white/10 rounded-lg p-3">
            <strong className="block">Certificate</strong>
            <span className={isUnlocked ? 'text-green-100' : 'text-gray-300'}>LinkedIn shareable</span>
          </div>
        </div>
        <button 
          onClick={handleStartCertification}
          className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
            isUnlocked 
              ? 'bg-white text-green-600 hover:bg-green-50' 
              : 'bg-white/20 text-white cursor-not-allowed'
          }`}
          disabled={!isUnlocked}
        >
          {isUnlocked ? 'Start Certification Exam' : 'Complete All Modules First'}
        </button>
      </div>
      
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-lg mb-3">What You'll Learn</h3>
          <ul className="space-y-2 text-gray-600">
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2" />
              <span>Complete local SEO fundamentals</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2" />
              <span>Advanced ranking strategies</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2" />
              <span>Citation and review management</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2" />
              <span>Multi-location optimization</span>
            </li>
          </ul>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-lg mb-3">Certification Benefits</h3>
          <ul className="space-y-2 text-gray-600">
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-2" />
              <span>Industry-recognized credential</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-2" />
              <span>LinkedIn certification badge</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-2" />
              <span>Access to exclusive resources</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-2" />
              <span>Ongoing education credits</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
