import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Megaphone, Check } from "lucide-react";

export function GoogleAdsTab() {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-gray-600" />
              Managed Google Ads Service
            </CardTitle>
            <CardDescription>
              Professional Google Ads management to drive qualified leads to your business
            </CardDescription>
          </div>
          <div className="text-left sm:text-right flex-shrink-0">
            <div className="text-2xl font-bold text-gray-900">$500<span className="text-sm font-normal text-gray-500">/month</span></div>
            <div className="text-xs text-gray-500">Setup included</div>
            <div className="mt-2 inline-flex items-center gap-2 bg-gray-100 px-2 py-1 rounded-full">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-gray-700">Only 10 slots left</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* What's Included */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Campaign Management</h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Keyword Research & Strategy</p>
                    <p className="text-xs text-gray-500">Target high-intent keywords for your industry</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Ad Copy Creation</p>
                    <p className="text-xs text-gray-500">Compelling ads that convert visitors to customers</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Landing Page Optimization</p>
                    <p className="text-xs text-gray-500">Improve conversion rates and user experience</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Budget Management</p>
                    <p className="text-xs text-gray-500">Maximize ad spend efficiency and ROI</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Ongoing Optimization</h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Performance Monitoring</p>
                    <p className="text-xs text-gray-500">Daily campaign tracking and adjustments</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Monthly Reports</p>
                    <p className="text-xs text-gray-500">Detailed performance and ROI analysis</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">A/B Testing</p>
                    <p className="text-xs text-gray-500">Continuously improve ad performance</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Expert Support</p>
                    <p className="text-xs text-gray-500">Direct access to Google Ads specialists</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Expected Results */}
          <div className="bg-gray-50 border rounded-lg p-6">
            <h4 className="font-semibold text-gray-900 mb-4">What to Expect</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900 mb-1">15-30</div>
                <div className="text-sm text-gray-600">Qualified leads/month</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900 mb-1">3-5x</div>
                <div className="text-sm text-gray-600">Average ROI</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900 mb-1">30</div>
                <div className="text-sm text-gray-600">Days to full optimization</div>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="border-t pt-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900">Ready to get started?</h4>
                <p className="text-sm text-gray-600">Get your Google Ads campaign launched in 48 hours</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <Button 
                  className="bg-gray-900 hover:bg-gray-800"
                  onClick={() => {
                    window.open('https://buy.stripe.com/cNi3cu3Np9uo36C9tb8Zq01', '_blank');
                  }}
                >
                  Start Campaign
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 