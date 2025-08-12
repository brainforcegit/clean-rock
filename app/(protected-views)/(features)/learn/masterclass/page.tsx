"use client";

import React from 'react';
import { ArrowRight, GraduationCap, ExternalLink } from 'lucide-react';
import Link from 'next/link';

const masterclasses = [
  {
    id: 1,
    title: 'Advanced Local SEO Strategies',
    type: 'Live Session',
    description: 'Deep dive into advanced ranking techniques'
  },
  {
    id: 2,
    title: 'Multi-Location SEO Mastery',
    type: 'Workshop',
    description: 'Scale local SEO across multiple locations'
  },
  {
    id: 3,
    title: 'Local Link Building Secrets',
    type: 'Masterclass',
    description: 'Build high-quality local backlinks'
  },
  {
    id: 4,
    title: 'Google Business Profile Optimization',
    type: 'Expert Session',
    description: 'Maximize your GBP performance'
  }
];

export default function MasterclassPage() {
  return (
    <div className="py-6 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">LocalRank Masterclass</h1>
        <p className="text-gray-600">Exclusive masterclass sessions with local SEO experts and advanced strategies</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 mb-8">
        {masterclasses.map((masterclass) => (
          <div key={masterclass.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 hover:shadow-md transition-all">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-lg text-gray-900">{masterclass.title}</h3>
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                {masterclass.type}
              </span>
            </div>
            <p className="text-gray-600 mb-4">{masterclass.description}</p>
            <button 
              onClick={() => alert(`Joining: ${masterclass.title}`)}
              className="text-blue-600 font-semibold hover:text-blue-700 flex items-center gap-1"
            >
              Join Session
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      
      <div className="bg-blue-50 rounded-lg p-6">
        <div className="flex items-center gap-4">
          <GraduationCap className="h-12 w-12 text-blue-600" />
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-1">Want more masterclasses?</h3>
            <p className="text-gray-600">Access exclusive sessions and expert workshops in our full academy</p>
          </div>
          <Link 
            href="https://localrank.so/academy/" 
            target="_blank"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Visit Academy
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
