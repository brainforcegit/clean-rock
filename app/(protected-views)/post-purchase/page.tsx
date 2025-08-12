"use client";

import Script from 'next/script';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Calendar, ArrowRight, Play } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/ui/confetti";

export default function PostPurchasePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams?.get("stripe_session_id");
  const [isLoading, setIsLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  
  useEffect(() => {
    setIsLoading(false);
    if (sessionId) {
      setShowConfetti(true);
    }
  }, [sessionId]);

  useEffect(() => {
    if (!isLoading && !sessionId) {
      router.push('/dashboard');
    }
  }, [isLoading, sessionId, router]);

  if (isLoading) {
    return <div className="container flex h-screen w-full flex-col items-center justify-center">Loading...</div>;
  }

  if (!sessionId) {
    return null;
  }

  return (
    <>
      <Script
        id="tally-js"
        src="https://tally.so/widgets/embed.js"
        onLoad={() => {
          if (typeof window !== 'undefined' && (window as any).Tally) {
            (window as any).Tally.loadEmbeds();
          }
        }}
      />
      <div className="container mx-auto px-4 py-8 max-w-6xl">
      {showConfetti && <Confetti />}
      
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <CheckCircle className="h-16 w-16 text-green-500" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Thank You for Your Purchase!</h1>
        <p className="text-lg text-gray-600">
          Welcome to LocalRank! Let's get you started on dominating local search.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <Card className="lg:col-span-2">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center gap-2">
              <Play className="h-6 w-6 text-blue-600" />
              Personal Welcome from Our Founder
            </CardTitle>
            <CardDescription>
              Watch this personal message from Jacky Chou and get a quick walkthrough of your new dashboard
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

        <Card className="lg:col-span-2">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center gap-2">
              <Calendar className="h-6 w-6 text-blue-600" />
              Schedule Your Onboarding Call
            </CardTitle>
            <CardDescription>
              Book a time that works for you to get personalized guidance on using LocalRank
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="calendly-inline-widget" data-url="https://calendly.com/buildfastnow/localrank-demo?hide_event_type_details=1&hide_gdpr_banner=1" style={{minWidth: '320px', height: '630px'}}></div>
            <Script type="text/javascript" src="https://assets.calendly.com/assets/external/widget.js" strategy="lazyOnload" />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Tell Us About Your Business</CardTitle>
            <CardDescription>
              Help us customize your LocalRank experience by answering a few quick questions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <iframe
              data-tally-src="https://tally.so/embed/mBo1QQ?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1"
              loading="lazy"
              width="100%"
              height="500"
              frameBorder="0"
              marginHeight={0}
              marginWidth={0}
              title="[IMPORTANT] LocalRank.so ONBOARDING"
            ></iframe>
          </CardContent>
        </Card>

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
            <Button asChild className="w-full">
              <Link href="/dashboard">
                <ArrowRight className="h-4 w-4 mr-2" />
                Go to Dashboard
              </Link>
            </Button>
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
            <Button asChild className="w-full" variant="outline">
              <Link href="/citations">
                View Citations Dashboard
              </Link>
            </Button>
            <Button asChild className="w-full" variant="outline">
              <Link href="/scan">
                Start Rank Tracking
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Card className="bg-green-50 border-green-200">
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
            onClick={() => window.open('https://calendly.com/buildfastnow/localrank-demo', '_blank')}
          >
            <Calendar className="w-4 h-4 mr-2" />
            Book Your Free Onboarding Call
          </Button>
          <p className="text-sm text-green-600">
            Or reach out via live chat in the bottom right corner - we're here 16 hours a day!
          </p>
        </CardContent>
      </Card>
      </div>
    </>
  );
}
