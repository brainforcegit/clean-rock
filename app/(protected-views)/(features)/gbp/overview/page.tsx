"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Map, 
  Newspaper, 
  MessageSquareText, 
  TrendingUp, 
  Users,
  Star,
  Calendar,
  CheckCircle,
  Settings,
  Clock
} from "lucide-react";
import Link from "next/link";
import Script from 'next/script';

export default function GbpOverviewPage() {
  return (
    <div className="container mx-auto py-6 sm:py-8 px-2">
      {/* Hero Section */}
      <div className="text-center mb-8 sm:mb-16 mt-4 sm:mt-8">
        <h1 className="text-2xl sm:text-4xl font-bold mb-3 sm:mb-4">I want to manage my Google Business Profile</h1>
        <p className="text-sm sm:text-lg text-muted-foreground mb-2 max-w-2xl mx-auto px-4">
          Automate posts, respond to reviews, and track performance to boost your local presence
        </p>
        {/* Primary CTA */}
        <Button asChild size="lg" className="text-sm sm:text-lg px-6 sm:px-8 py-2 sm:py-3">
          <Link href="/gbp">
            <Map className="h-5 w-5 mr-2" />
            Manage Your GBP
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8 sm:gap-12 mb-8 sm:mb-12 items-center">
        {/* Left Column - Video */}
        <div className="pl-6 pr-2">
          <div style={{ width: '100%', paddingTop: '56.25%', position: 'relative' }}>
            <iframe 
              src="https://www.loom.com/embed/45f7f76518d349ef8a9795ace721cc10" 
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', borderRadius: '12px' }}
              frameBorder="0"
              allowFullScreen
            ></iframe>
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
              "Our GBP engagement has skyrocketed since using this platform!"
              <br />
              - Sarah K., Marketing Manager
            </p>
          </div>

          {/* How it works section */}
          <div className="px-3">
            <h2 className="text-lg sm:text-xl font-bold mb-6">How it works</h2>
            <div className="space-y-4">
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Map className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">1. Connect your GBP</h3>
                  <p className="text-xs text-muted-foreground">Link your Google Business Profile</p>
                </div>
              </div>
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Newspaper className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">2. Automate posts</h3>
                  <p className="text-xs text-muted-foreground">Schedule engaging content</p>
                </div>
              </div>
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <MessageSquareText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">3. Manage reviews</h3>
                  <p className="text-xs text-muted-foreground">Respond and track feedback</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Info Section */}
      <div className="text-center mt-8 sm:mt-12 mb-4">
        <p className="text-xs sm:text-sm text-muted-foreground flex items-center justify-center gap-1">
          <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
          Only takes 2-4 minutes to complete
        </p>
      </div>
      
    </div>
  );
}
