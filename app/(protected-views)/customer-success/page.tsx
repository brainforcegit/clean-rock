"use client";

import React from 'react';
import { useAuth } from "@/contexts/auth-context";
import { hasActiveSubscription } from "@/lib/subscription-utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Lock } from 'lucide-react';
import Link from 'next/link';

export default function CustomerSuccessPage() {
  const { user } = useAuth();
  
  const isPaidUser = hasActiveSubscription(user);
  
  if (!isPaidUser) {
    return (
      <div className="container mx-auto py-8">
        <div className="max-w-2xl mx-auto">
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-8 text-center">
              <Lock className="h-12 w-12 text-amber-600 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-amber-800 mb-2">Premium Feature</h1>
              <p className="text-amber-700 mb-6">
                Customer Success support is available for paid subscribers only.
              </p>
              <Link href="/upgrade">
                <Button className="bg-amber-600 hover:bg-amber-700 text-white">
                  Upgrade to Access Live Demo
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="mb-2 text-3xl font-bold text-center">1:1 Onboarding Session</h1>
        <p className="text-center text-muted-foreground mb-8 text-lg">
          Sign up for a 1:1 to onboard and have all your questions answered!
        </p>
        
        <div className="max-w-3xl mx-auto">
          <Card className="border-green-200 bg-green-50">
            <CardHeader className="text-center pb-4">
              <Calendar className="h-12 w-12 text-green-600 mx-auto mb-4" />
            </CardHeader>
            <CardContent className="text-center">
              <Button 
                className="bg-green-600 hover:bg-green-700 text-white w-full mb-4"
                onClick={() => window.open('https://calendly.com/buildfastnow/custom-strategy-session-localrank', '_blank')}
              >
                <Calendar className="w-4 h-4 mr-2" />
                Schedule Your 1:1 Onboarding
              </Button>
              <div className="bg-white p-4 rounded-lg border border-green-200">
                <iframe
                  src="https://calendly.com/buildfastnow/custom-strategy-session-localrank"
                  width="100%"
                  height="800"
                  frameBorder="0"
                  title="Schedule a demo"
                ></iframe>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
