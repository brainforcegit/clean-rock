"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { MessageSquare, Mail, CreditCard, Plus } from 'lucide-react';

interface CreditInfo {
  type: 'sms' | 'email';
  used: number;
  total: number;
  icon: React.ReactNode;
  label: string;
}

export default function CreditUsage() {
  const creditInfo: CreditInfo[] = [
    {
      type: 'sms',
      used: 127,
      total: 500,
      icon: <MessageSquare className="w-4 h-4" />,
      label: 'SMS Credits'
    },
    {
      type: 'email',
      used: 89,
      total: 1000,
      icon: <Mail className="w-4 h-4" />,
      label: 'Email Credits'
    }
  ];

  const getProgressPercentage = (used: number, total: number) => {
    return (used / total) * 100;
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-blue-600';
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-slate-900">Credit Usage</CardTitle>
          <Button
            size="sm"
            variant="outline"
            className="border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <Plus className="w-4 h-4 mr-2" />
            Buy Credits
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {creditInfo.map((credit) => {
            const percentage = getProgressPercentage(credit.used, credit.total);
            const remaining = credit.total - credit.used;
            
            return (
              <div key={credit.type} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-blue-100 rounded text-blue-600">
                      {credit.icon}
                    </div>
                    <span className="text-sm font-medium text-slate-900">
                      {credit.label}
                    </span>
                  </div>
                  <span className="text-sm text-slate-600">
                    {credit.used} / {credit.total}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <Progress
                    value={percentage}
                    className="h-2"
                  />
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{remaining} remaining</span>
                    <span>{Math.round(percentage)} used</span>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center space-x-2 mb-2">
              <CreditCard className="w-4 h-4 text-slate-600" />
              <span className="text-sm font-medium text-slate-900">
                Monthly Reset
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Credits reset on the 1st of each month
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Next reset: February 1, 2024
            </p>
          </div>

          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="flex items-start space-x-2">
              <div className="p-1 bg-blue-600 rounded-full flex-shrink-0 mt-0.5">
                <div className="w-2 h-2 bg-white rounded-full"></div>
              </div>
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Pro Tip
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  Track your campaign performance to optimize credit usage and improve response rates.
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 