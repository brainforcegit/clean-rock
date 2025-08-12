import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserPlus, Users, Target, TrendingUp, Check } from "lucide-react";
import { useRouter } from 'next/navigation';

export function LeadsTab() {
  const router = useRouter();

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-blue-600" />
              Find More Clients Like This One
            </CardTitle>
            <CardDescription>
              We've found 1,000+ similar businesses that could benefit from your services
            </CardDescription>
          </div>
          <div className="text-left sm:text-right flex-shrink-0">
            <div className="inline-flex items-center gap-2 bg-blue-100 px-3 py-1 rounded-full">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-blue-700">1,247 matches found</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-900">Similar Businesses</p>
                  <p className="text-2xl font-bold text-blue-600">1,247</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-900">High-Intent Prospects</p>
                  <p className="text-2xl font-bold text-green-600">342</p>
                </div>
                <Target className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-900">Estimated Value</p>
                  <p className="text-2xl font-bold text-purple-600">$127K</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>

          {/* Sample Lead Preview with Blur Effect */}
          <div className="relative">
            <div className="border rounded-lg bg-white">
              <div className="p-4 border-b bg-gray-50">
                <h4 className="font-medium">Sample Similar Businesses</h4>
                <p className="text-sm text-gray-500">Based on industry, location, and business profile</p>
              </div>
              <div className="divide-y">
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">Downtown Coffee Company</p>
                    <p className="text-sm text-gray-500">456 Market St, San Francisco, CA</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">Coffee Shop</Badge>
                      <Badge variant="outline" className="text-xs">High Traffic</Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-green-600">95% Match</p>
                    <p className="text-xs text-gray-500">Est. Value: $2,500</p>
                  </div>
                </div>
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">Bean There Cafe</p>
                    <p className="text-sm text-gray-500">789 Valencia St, San Francisco, CA</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">Cafe</Badge>
                      <Badge variant="outline" className="text-xs">Organic</Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-blue-600">92% Match</p>
                    <p className="text-xs text-gray-500">Est. Value: $2,200</p>
                  </div>
                </div>
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">Artisan Roasters</p>
                    <p className="text-sm text-gray-500">321 Castro St, San Francisco, CA</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">Roastery</Badge>
                      <Badge variant="outline" className="text-xs">Specialty</Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-purple-600">89% Match</p>
                    <p className="text-xs text-gray-500">Est. Value: $3,100</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Blur Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/90 to-transparent backdrop-blur-[2px] rounded-lg flex items-center justify-center">
              <div className="text-center bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg p-6 shadow-lg max-w-md mx-4">
                <UserPlus className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Unlock 1,000+ Similar Leads
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Get instant access to verified business contacts with matching profiles, contact information, and growth potential.
                </p>
                <div className="space-y-2 text-xs text-gray-500 mb-4">
                  <div className="flex items-center justify-center gap-2">
                    <Check className="h-3 w-3 text-green-500" />
                    <span>Verified contact information</span>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <Check className="h-3 w-3 text-green-500" />
                    <span>Business intelligence data</span>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <Check className="h-3 w-3 text-green-500" />
                    <span>Export to CRM</span>
                  </div>
                </div>
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={() => router.push('/leads/search')}
                >
                  View All Leads
                </Button>
              </div>
            </div>
          </div>

          {/* Features List */}
          <div className="bg-gray-50 border rounded-lg p-6">
            <h4 className="font-semibold text-gray-900 mb-4">What You'll Get</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-sm">Verified Contact Info</p>
                  <p className="text-xs text-gray-500">Email, phone, and decision-maker details</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-sm">Business Intelligence</p>
                  <p className="text-xs text-gray-500">Revenue, employee count, tech stack</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-sm">Intent Signals</p>
                  <p className="text-xs text-gray-500">Buying signals and growth indicators</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-sm">CRM Integration</p>
                  <p className="text-xs text-gray-500">Export directly to your sales tools</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 