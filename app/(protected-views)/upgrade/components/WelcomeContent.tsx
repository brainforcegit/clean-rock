"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Calendar, ArrowRight, Play } from "lucide-react";
import Link from "next/link";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";

export default function WelcomeContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  
  // Get URL parameters
  const sessionId = searchParams?.get("session_id") || "";
  const price = searchParams?.get("price") || "";
  const product = searchParams?.get("product") || "";
  const urlEmail = searchParams?.get("email") || "";
  
  // Use URL email if provided, otherwise use authenticated user email
  const email = urlEmail || user?.email || "";
  const firstName = user?.first_name || "";
  const lastName = user?.last_name || "";
  
  // Build Tally URL with parameters
  const tallyParams = new URLSearchParams({
    alignLeft: "1",
    hideTitle: "1",
    transparentBackground: "1",
    dynamicHeight: "1",
    ...(sessionId && { session_id: sessionId }),
    ...(price && { price: price }),
    ...(product && { product: product }),
    ...(email && { email: email }),
    ...(firstName && { firstName: firstName }),
    ...(lastName && { lastName: lastName })
  });
  
  const tallyUrl = `https://tally.so/embed/mBo1QQ?${tallyParams.toString()}`;
  
  const handleBookCall = () => {
    try {
      window.open('https://calendly.com/buildfastnow/custom-strategy-session-localrank', '_blank');
    } catch (error) {
      console.error('Error opening booking link:', error);
    }
  };

  return (
    <>
      {/* 1. Video - Personal Welcome */}
      <Card className="mb-8">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl flex items-center justify-center gap-2">
            <Play className="h-6 w-6 text-blue-600" />
            Personal Welcome from Our Founder
          </CardTitle>
          <CardDescription>
            Watch this personal message from Jacky Chou and get a quick walkthrough of your dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="aspect-video bg-black rounded-lg overflow-hidden">
            <iframe
              src="https://share.descript.com/embed/4G1kEFON7Dc"
              width="100%"
              height="100%"
              frameBorder="0"
              allowFullScreen
              title="Welcome Video from Jacky Chou"
            />
          </div>
        </CardContent>
      </Card>

      {/* 2. Survey - Tally Form */}
      <Card className="mb-8">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Almost Done! One Quick Step</CardTitle>
          <CardDescription>
            Help us understand your business better so we can provide the best service
          </CardDescription>
        </CardHeader>
        <CardContent>
          <iframe
            data-tally-src={tallyUrl}
            loading="lazy"
            width="100%"
            height="600"
            frameBorder="0"
            marginHeight={0}
            marginWidth={0}
            title="LocalRank - Post Purchase Form"
            className="tally-iframe"
          />
        </CardContent>
      </Card>

      {/* 3. Need Help Getting Started */}
      <Card className="mb-8 bg-green-50 border-green-200">
        <CardHeader className="text-center">
          <Calendar className="h-12 w-12 text-green-600 mx-auto mb-4" />
          <CardTitle className="text-xl text-green-900">Need Help Getting Started?</CardTitle>
          <CardDescription className="text-green-700">
            Book a free onboarding call with our team to get personalized guidance
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <Button 
            className="bg-green-600 hover:bg-green-700 text-white mb-4"
            onClick={handleBookCall}
          >
            <Calendar className="w-4 h-4 mr-2" />
            Book Your Free Onboarding Call
          </Button>
          <p className="text-sm text-green-600">
            Or reach out via live chat in the bottom right corner - we're here 16 hours a day!
          </p>
        </CardContent>
      </Card>

      {/* 4. How to Get Started & 5. Your Benefits - Side by side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">How to Get Started</CardTitle>
            <CardDescription>Follow these steps to maximize your LocalRank experience</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">1</div>
              <div>
                <h4 className="font-medium">Add Your Business</h4>
                <p className="text-sm text-gray-600">Start by adding your business location and details</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">2</div>
              <div>
                <h4 className="font-medium">Track Your Rankings</h4>
                <p className="text-sm text-gray-600">Set up keyword tracking to monitor your local search performance</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">3</div>
              <div>
                <h4 className="font-medium">Build Citations</h4>
                <p className="text-sm text-gray-600">Create consistent business listings across directories</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">4</div>
              <div>
                <h4 className="font-medium">Monitor Progress</h4>
                <p className="text-sm text-gray-600">Watch your rankings improve over time</p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Link 
              href="/dashboard" 
              className="inline-flex items-center justify-center w-full px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium"
            >
              <ArrowRight className="h-4 w-4 mr-2" />
              Go to Dashboard
            </Link>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Your Benefits</CardTitle>
            <CardDescription>Everything included in your LocalRank subscription</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-blue-900">Rank Tracking</h4>
                <p className="text-sm text-blue-700">Monitor keyword rankings across locations</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <div className="w-8 h-8 bg-green-600 rounded flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-green-900">Citations Management</h4>
                <p className="text-sm text-green-700">300+ directory submissions and management</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
              <div className="w-8 h-8 bg-purple-600 rounded flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-purple-900">Google My Business</h4>
                <p className="text-sm text-purple-700">AI-powered GMB optimization</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
              <div className="w-8 h-8 bg-orange-600 rounded flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-orange-900">Lead Generation</h4>
                <p className="text-sm text-orange-700">Find and connect with potential clients</p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Link 
              href="/citations" 
              className="inline-flex items-center justify-center w-full px-4 py-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md transition-colors text-sm font-medium"
            >
              View Citations Dashboard
            </Link>
            <Link 
              href="/scan" 
              className="inline-flex items-center justify-center w-full px-4 py-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md transition-colors text-sm font-medium"
            >
              Start Rank Tracking
            </Link>
          </CardFooter>
        </Card>
      </div>

      <Script
        async
        src="https://tally.so/widgets/embed.js"
        strategy="afterInteractive"
      />
    </>
  );
}