"use client";

import React from 'react';
import { Clock, Play, Lightbulb, ExternalLink } from 'lucide-react';
import Link from 'next/link';

const tutorials = [
  {
    id: 1,
    title: 'How to Run Your First Scan',
    duration: '5 min',
    type: 'Quick Start',
    description: 'Get started with LocalRank in minutes'
  },
  {
    id: 2,
    title: 'Understanding Your Scan Results',
    duration: '8 min',
    type: 'Analysis',
    description: 'Make sense of your local SEO data'
  },
  {
    id: 3,
    title: 'Setting Up Recurring Scans',
    duration: '3 min',
    type: 'Automation',
    description: 'Monitor your rankings automatically'
  },
  {
    id: 4,
    title: 'Citation Management Best Practices',
    duration: '10 min',
    type: 'Strategy',
    description: 'Build and maintain consistent citations'
  }
];

export default function TutorialsPage() {
  return (
    <div className="py-6 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Video Tutorials</h1>
        <p className="text-gray-600">Step-by-step guides to master LocalRank</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 mb-8">
        {tutorials.map((tutorial) => (
          <div key={tutorial.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 hover:shadow-md transition-all">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-lg text-gray-900">{tutorial.title}</h3>
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                {tutorial.type}
              </span>
            </div>
            <p className="text-gray-600 mb-4">{tutorial.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {tutorial.duration}
              </span>
              <button 
                onClick={() => alert(`Playing tutorial: ${tutorial.title}`)}
                className="text-blue-600 font-semibold hover:text-blue-700 flex items-center gap-1"
              >
                Watch Now
                <Play className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="bg-gray-50 rounded-lg p-6 text-center">
        <Lightbulb className="h-12 w-12 text-blue-600 mx-auto mb-3" />
        <h3 className="font-semibold text-lg mb-2">Want more tutorials?</h3>
        <p className="text-gray-600 mb-4">Access 50+ video tutorials in our full academy</p>
        <Link 
          href="https://localrank.so/academy/" 
          target="_blank"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          Explore All Tutorials
          <ExternalLink className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
