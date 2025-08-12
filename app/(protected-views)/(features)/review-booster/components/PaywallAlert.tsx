"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Star, Crown } from 'lucide-react';
import Link from 'next/link';

interface PaywallAlertProps {
  title?: string;
  subtitle?: string;
  features?: string[];
  className?: string;
}

export default function PaywallAlert({ 
  title = "Unlock Review Booster",
  subtitle = "Farm 5-star reviews on autopilot",
  features = [
    "Automated email campaigns",
    "SMS review reminders", 
    "Advanced analytics",
    "QR code generation"
  ],
  className = ""
}: PaywallAlertProps) {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200 p-6 ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-shrink-0 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
          <Star className="w-6 h-6 text-white fill-current" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-600">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
        {features.map((feature, index) => (
          <div key={index} className="flex items-center gap-2 text-sm text-gray-700">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>{feature}</span>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-gray-900">Available on Unlimited & Enterprise plans</p>
            <p className="text-xs text-gray-600">Join 2,000+ businesses boosting their reviews</p>
          </div>
          <div className="shrink-0">
            <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
              <Link href="/upgrade">
                <Crown className="w-4 h-4 mr-2" />
                Upgrade Now
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="absolute top-0 right-0 w-20 h-20 bg-blue-600 rounded-full opacity-10 transform translate-x-10 -translate-y-10"></div>
      <div className="absolute bottom-0 left-0 w-16 h-16 bg-indigo-600 rounded-full opacity-10 transform -translate-x-8 translate-y-8"></div>
    </div>
  );
}
