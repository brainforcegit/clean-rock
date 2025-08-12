"use client";

import React from 'react';
import { BookOpen, Clock, Users, Trophy, Play, ArrowRight, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { LearnPath } from '@/components/learn/LearnPath';

export default function LearnPage() {
  return (
    <div className="p-4 h-screen overflow-hidden flex flex-col">
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">LocalRank Learn</h1>
            <p className="text-gray-600 mt-1">Master local SEO with expert training</p>
          </div>
          <Link 
            href="https://localrank.so/academy/" 
            target="_blank"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Visit Full Academy
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
        
        <div className="flex flex-wrap gap-4 text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600" />
            <span><strong>29</strong> Lessons</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            <span><strong>4</strong> Hours</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <span><strong>2,847</strong> Students</span>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-blue-600" />
            <span>Certificate Available</span>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <Play className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">Your Learning Journey</p>
              <p className="text-sm text-gray-600">Follow the path to certification</p>
            </div>
          </div>
          <div className="text-blue-600 font-semibold flex items-center gap-1">
            Start Learning
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <LearnPath />
      </div>
    </div>
  );
}
