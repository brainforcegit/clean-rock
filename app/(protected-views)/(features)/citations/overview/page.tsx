"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  MapPin, 
  Building, 
  TrendingUp, 
  Globe,
  Plus,
  Zap,
  Settings,
  CheckCircle,
  Star,
  Network,
  Clock
} from "lucide-react";
import Link from "next/link";
import Script from 'next/script';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Info, Sparkles } from 'lucide-react';

export default function CitationsOverviewPage() {
  // Purely presentational toggle (no payment yet)
  const [aiEnabled, setAiEnabled] = useState<boolean>(true);
  return (
    <div className="container mx-auto py-6 sm:py-8 px-2">
      
      {/* Hero Section */}
      <div className="text-center mb-8 sm:mb-16 mt-4 sm:mt-8">
        <div className="mb-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-200">
            ✨ 100% Free to Try
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-bold mb-3 sm:mb-4">Improve your local rankings</h1>
        <p className="text-sm sm:text-lg text-muted-foreground mb-2 max-w-2xl mx-auto px-4">
          By creating 350+ verified citations with one-click!
        </p>
        {/* Primary CTA */}
        <Button asChild size="lg" className="text-sm sm:text-lg px-6 sm:px-8 py-2 sm:py-3">
          <Link href="/citations">
            <Plus className="h-5 w-5 mr-2" />
            Add business and rank higher now
          </Link>
        </Button>
      </div>

      {/* Safety Clarification Section */}
      <div className="max-w-4xl mx-auto mb-8 sm:mb-12">
        <Card className="border-green-200 bg-gradient-to-br from-green-50/40 to-white">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-green-900 mb-2 flex items-center gap-2">
                  <span>Zero Risk & 100% Safe Citations</span>
                </h3>
                <p className="text-sm text-gray-700 mb-3">
                  Our citations are legitimate, unbranded business listings on verified directories that 
                  boost your Google Business Profile in local map rankings through increased trust signals. 
                  Completely safe and Google guideline compliant.
                </p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Verified directory listings</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Unbranded citations</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Google guideline compliant</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8 sm:gap-12 mb-8 sm:mb-12 items-center">
        {/* Left Column - Video */}
        <div className="pl-6 pr-2">
          <div style={{ width: '100%', paddingTop: '56.25%', position: 'relative' }}>
            <wistia-player 
              media-id="s8g2niw2w5" 
              aspect="1.7777777777777777" 
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', borderRadius: '12px' }}
            ></wistia-player>
          </div>
        </div>

        {/* Right Column - Social Proof & How it works */}
        <div className="lg:pl-4 lg:pr-8 w-full">
          {/* Social Proof */}
          <div className="mb-8 sm:mb-12 px-3">
            <div className="flex items-center mb-3">
              <div className="flex text-yellow-400">
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
              </div>
              <span className="ml-2 text-sm sm:text-base text-muted-foreground">4.9/5 on Google</span>
            </div>
            <p className="text-sm sm:text-base italic text-muted-foreground max-w-md">
              "Local rankings improved significantly!"
              <br />
              - Mike Toz, Small Business Owner
            </p>
          </div>

          {/* How it works section */}
          <div className="px-3">
            <h2 className="text-lg sm:text-xl font-bold mb-6">How it works</h2>
            <div className="space-y-4">
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-full">
                  <Building className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">1. Add your business</h3>
                  <p className="text-xs text-muted-foreground">Works for any business worldwide (NZ, AU, UK, US, CA)</p>
                </div>
              </div>
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-full">
                  <Globe className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">2. Build citations</h3>
                  <p className="text-xs text-muted-foreground">350+ global directories (works better internationally)</p>
                </div>
              </div>
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-full">
                  <TrendingUp className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">3. Boost rankings</h3>
                  <p className="text-xs text-muted-foreground">More citations mean higher trust scores and better rankings.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Citation Timeline */}
      <div className="max-w-4xl mx-auto mt-12 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl text-center">How should I rank my business with LocalRank Citations?</CardTitle>
            <CardDescription className="text-center">Maximize your local rankings with our proven sequence</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Step 1 - Citations */}
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="font-bold text-blue-600">1</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-lg">Start Now - Citations</h3>
                    <Badge variant="secondary">450+ Citations</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">Build your foundation with 450+ verified business listings immediately.</p>
                  <Button asChild size="sm">
                    <Link href="/citations">
                      <Zap className="h-4 w-4 mr-2" />
                      Start Citations Now
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Step 2 - LocalBoost */}
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="font-bold text-purple-600">2</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-lg">After 2 Weeks - LocalBoost</h3>
                    <Badge variant="secondary">Enhanced Power</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">Amplify your presence with LocalBoost for accelerated ranking improvements.</p>
                </div>
              </div>

              {/* Step 3 - SuperBoost */}
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="font-bold text-green-600">3</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-lg">After 4 Weeks - SuperBoost</h3>
                    <Badge variant="secondary">Maximum Impact</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">Dominate local search with SuperBoost - our most powerful ranking solution.</p>
                </div>
              </div>
            </div>

            {/* Results Timeline */}
            <div className="mt-8 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-blue-600" />
                <h4 className="font-semibold text-blue-900">Expected Results Timeline</h4>
              </div>
              <p className="text-sm text-blue-800">
                Most businesses see initial improvements within <strong>1 week</strong> of building citations. 
                Following our complete timeline maximizes your ranking potential over 4-6 weeks.
              </p>
              <p className="text-sm text-blue-800 mt-2">
                <strong>Pro tip:</strong> If you're in a Tier 1 city (major metropolitan area), 
                consider going straight to SuperBoost for maximum impact!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Content + Indexing (organized section above FAQ) */}
      <div className="max-w-3xl mx-auto mt-8 sm:mt-12">
        <Card className="border-blue-100 bg-gradient-to-br from-blue-50/60 to-white">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <h3 className="font-semibold text-blue-900">AI Content + Indexing</h3>
                </div>
                <p className="text-sm text-gray-700">
                  Generate AI‑written titles and descriptions for each citation and submit them for indexing automatically. Improves discovery and rankings.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="aiOverviewToggle" checked={aiEnabled} onCheckedChange={setAiEnabled} className={aiEnabled ? 'data-[state=checked]:bg-blue-600' : ''} />
                <Label htmlFor="aiOverviewToggle" className={`text-sm font-medium ${aiEnabled ? 'text-blue-600' : ''}`}>Enabled</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button type="button" className="text-gray-500 hover:text-gray-700" aria-label="More details">
                      <Info className="h-4 w-4" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">What you get</p>
                      <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                        <li>Consistent, on‑brand AI content across 350+ directories</li>
                        <li>Automatic indexing submissions for faster visibility</li>
                        <li>No payment required in this step</li>
                      </ul>
                      <Link href="/citations" className="inline-block mt-2 text-blue-600 underline text-sm">Connect a business →</Link>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Global Coverage FAQ */}
      <div className="max-w-2xl mx-auto mt-8 sm:mt-12 mb-8">
        <Card className="border-green-100 bg-gradient-to-br from-green-50 to-white">
          <CardContent className="p-6">
            <h3 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Frequently Asked Question
            </h3>
            <div className="space-y-3">
              <div>
                <p className="font-medium text-gray-900 text-sm">Q: Does this work for businesses outside the USA?</p>
                <p className="text-sm text-gray-700 mt-1">
                  <strong>A: Yes!</strong> Our citations work worldwide and often perform even better internationally. 
                  Perfect for businesses in New Zealand, Australia, UK, Canada, and all countries.
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">Q: Do your citations get indexed by Google?</p>
                <p className="text-sm text-gray-700 mt-1">
                  <strong>A: Yes!</strong> Our citations get indexed by Google (89% indexation rate).
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">Q: When will I see results?</p>
                <p className="text-sm text-gray-700 mt-1">
                  <strong>A: Typically within 1 week!</strong> Most businesses see improvements in their local rankings within 7 days of building citations.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Info Section */}
      <div className="text-center mt-4 mb-4">
        <p className="text-xs sm:text-sm text-muted-foreground flex items-center justify-center gap-1">
          <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
          Only takes 2-4 minutes to complete
        </p>
      </div>
      
      {/* Wistia Scripts */}
      <Script src="https://fast.wistia.com/player.js" strategy="lazyOnload" />
      <Script src="https://fast.wistia.com/embed/s8g2niw2w5.js" strategy="lazyOnload" type="module" />
    </div>
  );
}
