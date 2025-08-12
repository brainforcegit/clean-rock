"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import LandingPagePreview from '../landing-page-preview';
import Link from 'next/link';

export default function ReviewBoosterDemo() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center space-x-4 mb-8">
          <Link href="/review-booster">
            <Button
              variant="outline"
              className="border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Review Booster
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Landing Page Demo</h1>
            <p className="text-slate-600">
              Preview how customers will interact with your review collection page
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Demo Instructions */}
          <div>
            <Card className="border-slate-200 shadow-sm mb-6">
              <CardHeader>
                <CardTitle className="text-slate-900">How it Works</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      1
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900">Customer receives SMS/Email</h3>
                      <p className="text-sm text-slate-600">
                        Your campaign sends personalized messages with a unique link
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      2
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900">Customer rates experience</h3>
                      <p className="text-sm text-slate-600">
                        They click the link and see this landing page
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      3
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900">Smart routing</h3>
                      <p className="text-sm text-slate-600">
                        High ratings (4-5 stars) go to Google, low ratings stay private
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-slate-900">Key Features</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    Conditional routing based on star rating
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    Private feedback collection for low ratings
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    Direct Google review links for high ratings
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    White-label business branding
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    Mobile-optimized design
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    Real-time analytics tracking
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Interactive Demo */}
          <div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <div className="text-center mb-4">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  Interactive Demo
                </h3>
                <p className="text-sm text-slate-600">
                  Try rating the experience to see the routing in action
                </p>
              </div>
              
              <div className="border-2 border-dashed border-slate-200 rounded-lg p-4">
                <LandingPagePreview 
                  businessName="Acme Services"
                />
              </div>
              
              <div className="mt-4 text-center">
                <p className="text-xs text-slate-500">
                  This is a preview - in production, each customer gets a unique link
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Customization Preview */}
        <div className="mt-12">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-900">White-Label Customization</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl font-bold text-blue-600">A</span>
                  </div>
                  <h4 className="font-medium text-slate-900 mb-2">Business Branding</h4>
                  <p className="text-sm text-slate-600">
                    Upload your logo and customize colors to match your brand
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl font-bold text-green-600">B</span>
                  </div>
                  <h4 className="font-medium text-slate-900 mb-2">Custom Messages</h4>
                  <p className="text-sm text-slate-600">
                    Personalize welcome messages and call-to-action text
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl font-bold text-purple-600">C</span>
                  </div>
                  <h4 className="font-medium text-slate-900 mb-2">Rating Threshold</h4>
                  <p className="text-sm text-slate-600">
                    Configure which ratings get directed to Google vs private feedback
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 