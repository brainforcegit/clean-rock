"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Star, Clock } from 'lucide-react';

interface StatItem {
  label: string;
  value: string;
  change: number;
  changeLabel: string;
  icon: React.ReactNode;
}

export default function CampaignStats() {
  const stats: StatItem[] = [
    {
      label: 'Avg Response Rate',
      value: '18.5',
      change: 12,
      changeLabel: 'vs last month',
      icon: <TrendingUp className="w-4 h-4" />
    },
    {
      label: 'Avg Review Rating',
      value: '4.6',
      change: 3,
      changeLabel: 'vs last month',
      icon: <Star className="w-4 h-4" />
    },
    {
      label: 'Avg Response Time',
      value: '2.3h',
      change: -15,
      changeLabel: 'faster',
      icon: <Clock className="w-4 h-4" />
    }
  ];

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader>
        <CardTitle className="text-slate-900">Performance Metrics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {stats.map((stat, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                  {stat.icon}
                </div>
                <div>
                  <p className="text-sm text-slate-600">{stat.label}</p>
                  <p className="text-xl font-bold text-slate-900">{stat.value}</p>
                </div>
              </div>
              <div className="text-right">
                <div className={`flex items-center space-x-1 ${
                  stat.change > 0 ? 'text-blue-600' : 'text-slate-600'
                }`}>
                  {stat.change > 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  <span className="text-sm font-medium">
                    {Math.abs(stat.change)}%
                  </span>
                </div>
                <p className="text-xs text-slate-500">{stat.changeLabel}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
} 