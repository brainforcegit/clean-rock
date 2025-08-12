"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Script from 'next/script';
import { useAuth } from "@/contexts/auth-context";
import { useScanHistory } from "@/hooks/use-scan-history";
import { useAnalytics } from "@/hooks/use-analytics";

// TypeScript errors removed
import { 
  MapPin, 
  History, 
  Settings, 
  BarChart3, 
  ArrowUpRight, 
  TrendingUp, 
  Award, 
  AlertCircle,
  Search,
  Clock,
  ChevronRight,
  CheckCircle2,
  Circle,
  X,
  Gift,
  Trophy,
  Target,
  Users,
  MessageSquareText,
  Bot,
  Building2,
  Database,
  Mail,
  Zap,
  Calendar,
  PlayCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardDescription, CardFooter, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/hooks/use-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { FeedbackForm } from "./components/feedback-form";
import { GrowthProSkoolBanner } from "@/components/ui/growth-pro-skool-banner";
import { TrainingVideoModal } from "@/components/ui/training-video-modal";

export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const analytics = useAnalytics();
  // Comment out dashboard data fetching since it's not implemented yet
  // const { data, isLoading, error } = useDashboard();
  
  // State for onboarding checklist
  const [onboardingSteps, setOnboardingSteps] = useState([
    { id: 1, title: "Complete your profile", description: "Add your details and preferences", completed: true, link: "/dashboard" },
    { id: 3, title: "Run your first scan", description: "Check your ranking for a keyword", completed: false, link: "/scan" },
    { id: 5, title: "Upgrade to PRO", description: "Get more features and support", completed: false, link: "/upgrade" },
  ]);
  
  // Add state for countdown timer
  const [timeLeft, setTimeLeft] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00'
  });
  
  const [showChecklist, setShowChecklist] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  

  // Track dashboard page view
  useEffect(() => {
    analytics.events.dashboardViewed({
      user_is_premium: user?.is_premium || false,
      subscription_plan: user?.subscription?.plan || 'free',
      onboarding_checklist_visible: showChecklist,
    });
  }, [analytics, user?.is_premium, user?.subscription?.plan, showChecklist]);


  // Add countdown timer effect
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const targetDay = 4; // Thursday
      let daysUntilTarget = targetDay - now.getDay();

      if (daysUntilTarget <= 0) {
        daysUntilTarget += 7;
      }

      const target = new Date(now);
      target.setDate(now.getDate() + daysUntilTarget);
      target.setHours(23, 59, 59, 999);

      const timeLeft = target.getTime() - now.getTime();

      return {
        days: String(Math.floor(timeLeft / (1000 * 60 * 60 * 24))).padStart(2, '0'),
        hours: String(Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0'),
        minutes: String(Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0'),
        seconds: String(Math.floor((timeLeft % (1000 * 60)) / 1000)).padStart(2, '0')
      };
    };

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  
  // Calculate progress
  const completedSteps = onboardingSteps.filter(step => step.completed).length;
  const progress = Math.round((completedSteps / onboardingSteps.length) * 100);
  
  // Toggle step completion
  const toggleStep = (id: number) => {
    const step = onboardingSteps.find(s => s.id === id);
    if (step) {
      const newCompletedState = !step.completed;
      
      // Track onboarding step interaction
      analytics.track('onboarding_step_toggled', {
        step_id: id,
        step_title: step.title,
        completed: newCompletedState,
        total_steps: onboardingSteps.length,
        completed_steps: onboardingSteps.filter(s => s.id === id ? newCompletedState : s.completed).length,
      });
      
      if (newCompletedState) {
        analytics.events.onboardingStepCompleted(id, step.title);
      }
    }
    
    setOnboardingSteps(onboardingSteps.map(step => 
      step.id === id ? { ...step, completed: !step.completed } : step
    ));
  };
  
  // Check if user has scan history and mark "Run your first scan" as completed
  const [hasScanHistory, setHasScanHistory] = useState(false);
  
  // Use the fetchScanHistory function from server-actions/scans.ts
  useEffect(() => {
    const checkScanHistory = async () => {
      try {
        // Import the fetchScanHistory function
        const { fetchScanHistory } = await import('@/lib/server-actions/scans');
        
        // Fetch scan history using the authenticated axios instance
        const data = await fetchScanHistory();
        
        // Debug: Log API response
        console.log('API response from axios:', data);
        
        // Check if scan history exists and is not empty
        // The API response could be either a ScanHistoryResponse with scanHistory
        // or a PaginatedResponse with results and count
        if (data && 'scanHistory' in data && Array.isArray(data.scanHistory) && data.scanHistory.length > 0) {
          console.log('Scan history exists (scanHistory), setting hasScanHistory to true');
          setHasScanHistory(true);
        } else if (data && 'results' in data && Array.isArray((data as any).results) && (data as any).results.length > 0) {
          console.log('Scan history exists (results), setting hasScanHistory to true');
          setHasScanHistory(true);
        } else if (data && 'count' in data && typeof (data as any).count === 'number' && (data as any).count > 0) {
          // Alternative check using count property
          console.log('Scan history exists (count > 0), setting hasScanHistory to true');
          setHasScanHistory(true);
        } else {
          console.log('No scan history found');
        }
      } catch (error) {
        console.error('Error checking scan history:', error);
      }
    };
    
    checkScanHistory();
  }, []);
  
  // Mark the "Run your first scan" step as completed if the user has scan history
  useEffect(() => {
    if (hasScanHistory) {
      console.log('Marking "Run your first scan" step as completed');
      setOnboardingSteps(prevSteps => 
        prevSteps.map(step => 
          step.id === 3 ? { ...step, completed: true } : step
        )
      );
    }
  }, [hasScanHistory]);
  
  
  // Track quick action click
  const handleQuickActionClick = (action: string, title: string, destination: string) => {
    analytics.events.quickActionClicked(action, {
      action_title: title,
      destination,
    });
  };
  
  // Fallback data for when API data is loading or has an error
  const recentScans = [
    { id: 1, business: "Coffee Shop NYC", keyword: "best coffee shop", date: "2 hours ago", pins: 120, rank: 3 },
    { id: 2, business: "Dental Clinic LA", keyword: "emergency dentist", date: "Yesterday", pins: 85, rank: 7 },
    { id: 3, business: "Gym Chicago", keyword: "fitness center", date: "2 days ago", pins: 150, rank: null },
  ];

  // Stats with fallback values
  const stats = {
    overallPerformance: {
      value: 80,
      change: 4
    },
    topRankings: {
      value: 18,
      change: 5
    },
    notFound: {
      value: 7,
      change: -3
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
      <div className="text-center mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A]"><span className="inline-block animate-wave mr-2" style={{ transformOrigin: '70% 70%', animationDelay: '1s', animationFillMode: 'both' }}>👋</span>Welcome to LocalRank</h1>
          <p className="text-sm sm:text-base text-[#757575] mt-1">The #1 Local SEO Platform</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mt-12">
            How can we <span className="text-green-600 italic">help</span> you make <span className="text-green-600 italic">more money</span>?
          </h1>
        </div>
      </div>

      {/* Trial Banner - now handled in layout */}

      {/* Onboarding Checklist */}
      {showChecklist && (
        <div className="relative onboarding-checklist">
          <Card className="border border-gray-100 shadow-sm bg-gradient-to-r from-[#FFF9F8] to-white overflow-hidden">
            <Button 
              onClick={() => {
                // Track checklist dismissal
                analytics.events.onboardingDismissed({
                  completed_steps: completedSteps,
                  total_steps: onboardingSteps.length,
                  progress_percentage: progress,
                });
                setShowChecklist(false);
              }} 
              variant="ghost" 
              size="sm" 
              className="absolute top-3 right-3 h-8 w-8 p-0 rounded-full hover:bg-gray-200/50"
            >
              <X className="h-4 w-4 text-gray-500" />
            </Button>
            
            <CardHeader className="pb-4 sm:pb-6">
              <CardTitle className="text-lg sm:text-xl">Get started with LocalRank</CardTitle>
              <CardDescription className="text-sm sm:text-base">Complete these steps to get the most out of your account</CardDescription>
              
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span>{completedSteps} of {onboardingSteps.length} completed</span>
                  <span className="font-medium">{progress}%</span>
                </div>
                <div className="h-2 bg-[#E0E0E0] rounded-full overflow-hidden mt-1">
                  <div 
                    className="h-full bg-[#3B82F6] transition-all duration-500" 
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0 sm:pt-6">
              <ul className="space-y-2 sm:space-y-3">
                {onboardingSteps.map((step) => (
                  <li key={step.id} className="flex items-start">
                    <button 
                      onClick={() => toggleStep(step.id)}
                      className="mt-0.5 mr-3 shrink-0 focus:outline-none"
                    >
                      {step.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-[#3B82F6]" />
                      ) : (
                        <Circle className="h-5 w-5 text-gray-300" />
                      )}
                    </button>
                    
                    <div className="flex-1">
                      <Link href={step.link} className="group">
                        <p className={`text-sm sm:text-base font-medium ${step.completed ? 'text-gray-500 line-through' : 'text-[#0A0A0A] group-hover:text-[#3B82F6]'}`}>
                          {step.title}
                        </p>
                        <p className={`text-xs sm:text-sm ${step.completed ? 'text-gray-400' : 'text-[#757575]'}`}>
                          {step.description}
                        </p>
                      </Link>
                    </div>
                    
                    <Link 
                      href={step.link}
                      className="ml-2 shrink-0 text-[#3B82F6] hover:text-[#2563EB] transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
            
            {progress === 100 && (
              <CardFooter className="bg-[#F9FAF9] border-t border-gray-100 flex justify-between">
                <span className="text-sm text-[#0A0A0A] font-medium">All steps completed!</span>
                <Button 
                  onClick={() => setShowChecklist(false)} 
                  variant="ghost" 
                  size="sm" 
                  className="text-[#3B82F6] hover:text-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  Dismiss
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      )}

      {/* Growth Pro Skool Banner */}
      <GrowthProSkoolBanner />

      {/* Always show the 3 CTAs for instant loading */}
      <div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 max-w-5xl mx-auto">
            {/* I want to rank higher */}
            <Link 
              href="/citations/overview" 
              className="block h-full"
              onClick={() => handleQuickActionClick('onboarding_rank_higher', 'I want to rank higher', '/citations/overview')}
            >
              <Card className="border border-gray-100 h-full bg-gradient-to-br from-orange-50 to-white">
                <CardContent className="p-3 sm:p-8 flex flex-col items-center text-center h-full">
                  <div className="h-8 w-8 sm:h-16 sm:w-16 rounded-full bg-orange-100 flex items-center justify-center mb-2 sm:mb-4">
                    <MapPin className="h-4 w-4 sm:h-8 sm:w-8 text-orange-600" />
                  </div>
                  <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-3 text-gray-900">I want to rank higher</h3>
                  <p className="text-xs sm:text-base text-gray-600 mb-2 sm:mb-4 flex-grow leading-tight">Rank higher on Google Maps (secure more paying clients). Create 350+ citations with one click</p>
                  <Button className="bg-orange-600 hover:bg-orange-700 text-white w-3/4 sm:w-full inline-flex items-center justify-center gap-2 text-xs sm:text-base h-8 sm:h-10">
                    Learn more
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                  <p className="text-xs text-gray-500 mt-2 flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />
                    2-4 minutes
                  </p>
                </CardContent>
              </Card>
            </Link>

            {/* I want to track my rankings */}
            <Link 
              href="/scan/overview" 
              className="block h-full"
              onClick={() => handleQuickActionClick('onboarding_track_rankings', 'I want to track my rankings', '/scan/overview')}
            >
              <Card className="border border-gray-100 h-full bg-gradient-to-br from-blue-50 to-white">
                <CardContent className="p-3 sm:p-8 flex flex-col items-center text-center h-full">
                  <div className="h-8 w-8 sm:h-16 sm:w-16 rounded-full bg-blue-100 flex items-center justify-center mb-2 sm:mb-4">
                    <BarChart3 className="h-4 w-4 sm:h-8 sm:w-8 text-blue-600" />
                  </div>
                  <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-3 text-gray-900">I want to track my rankings</h3>
                  <p className="text-xs sm:text-base text-gray-600 mb-2 sm:mb-4 flex-grow leading-tight">Track your rankings on Google Maps and help retain clients</p>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white w-3/4 sm:w-full inline-flex items-center justify-center gap-2 text-xs sm:text-base h-8 sm:h-10">
                    Learn more
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                  <p className="text-xs text-gray-500 mt-2 flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />
                    2-4 minutes
                  </p>
                </CardContent>
              </Card>
            </Link>
            
            {/* I want to automate my Google Business Profile */}
            <Link 
              href="/gbp/overview" 
              className="block h-full"
              onClick={() => handleQuickActionClick('onboarding_automate_gbp', 'I want to automate my Google Business Profile', '/gbp/overview')}
            >
              <Card className="border border-gray-100 h-full bg-gradient-to-br from-green-50 to-white">
                <CardContent className="p-3 sm:p-8 flex flex-col items-center text-center h-full">
                  <div className="h-8 w-8 sm:h-16 sm:w-16 rounded-full bg-green-100 flex items-center justify-center mb-2 sm:mb-4">
                    <Zap className="h-4 w-4 sm:h-8 sm:w-8 text-green-600" />
                  </div>
                  <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-3 text-gray-900">I want to automate my Google Business Profile</h3>
                  <p className="text-xs sm:text-base text-gray-600 mb-2 sm:mb-4 flex-grow leading-tight">Automate your Google Business Profile with AI-powered posts and responses</p>
                  <Button className="bg-green-600 hover:bg-green-700 text-white w-3/4 sm:w-full inline-flex items-center justify-center gap-2 text-xs sm:text-base h-8 sm:h-10">
                    Learn more
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                  <p className="text-xs text-gray-500 mt-2 flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />
                    2-4 minutes
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>
      </div>

      {/* Need help getting started section */}
      <div className="max-w-5xl mx-auto">
        <Card className="border border-gray-100 bg-gradient-to-r from-blue-50 to-white">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-center sm:text-left">
                <h3 className="text-sm font-semibold text-gray-900">
                  Need help getting started?
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  We're here to help! Reach out anytime for 1:1 private onboarding.
                </p>
              </div>
              
              <div className="flex gap-2 shrink-0">
                <Button
                  onClick={() => {
                    if (typeof window !== 'undefined' && (window as any).$crisp) {
                      try {
                        (window as any).$crisp.push(["do", "chat:open"]);
                      } catch (error) {
                        console.error('Failed to open Crisp chat:', error);
                      }
                    } else {
                      console.log('Crisp chat not available - this is expected in local development');
                      alert('Chat feature is not available in development mode. Please use the production site for chat support.');
                    }
                  }}
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Ask a question
                </Button>
                
                <Button
                  onClick={() => setShowTrainingModal(true)}
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  Watch Training Video
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>


      {/* Small feedback form at the bottom */}
      {/* <FeedbackForm className="w-full" /> */}

      {/* LocalRank Games */}
      {/* <div>
        <h2 className="text-xl font-semibold mb-4 text-[#0A0A0A] flex items-center gap-2">
          <Trophy className="h-5 w-5 text-orange-500" />
          LocalRank Games
          <div className="flex items-center gap-1 bg-red-100 border border-red-200 text-red-600 text-xs font-bold px-2 py-0.5 rounded">
            LIVE
            <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></span>
          </div>
        </h2>
        <Card className="border border-orange-100 bg-gradient-to-r from-orange-50 to-white">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="h-14 w-14 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                <Target className="h-7 w-7 text-orange-500" />
              </div>
              <div className="flex-grow space-y-3 text-center md:text-left">
                <div>
                  <br/><h3 className="text-xl font-semibold text-gray-900 mb-2">Season 1: Scaling from $0 to $10K</h3>
                  <div className="text-gray-600 space-y-2">
                    <p>Watch real entrepreneurs build their first agency (Local SEO) from scratch to $10K/month.</p>
                    <p>Learn their exact strategies, client acquisition methods, and see their journey unfold in real-time.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                  <div className="bg-white rounded-full px-3 py-1 text-sm flex items-center gap-1 text-orange-600 border border-orange-100">
                    <Target className="h-3.5 w-3.5" />
                    <span>90 Day Challenge</span>
                  </div>
                  <div className="bg-white rounded-full px-3 py-1 text-sm flex items-center gap-1 text-blue-600 border border-blue-100">
                    <Clock className="h-3.5 w-3.5" />
                    <span>May 6 - August 15</span>
                  </div>
                  <div className="bg-white rounded-full px-3 py-1 text-sm flex items-center gap-1 text-green-600 border border-green-100">
                    <Users className="h-3.5 w-3.5" />
                    <span>15 Contestants</span>
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                <Link 
                  href="/games" 
                  className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white shadow-sm rounded-md px-4 py-2 font-medium transition-colors"
                  onClick={() => {
                    analytics.track('localrank_games_clicked', {
                      season: 'Season 1',
                      challenge_title: 'Scaling from $0 to $10K',
                    });
                  }}
                >
                  Watch the challenge
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div> */}




      {/* Tally.so script */}
      <Script src="https://tally.so/widgets/embed.js" strategy="lazyOnload" />
      
      {/* Training Video Modal */}
      <TrainingVideoModal 
        open={showTrainingModal} 
        onOpenChange={setShowTrainingModal} 
      />
    </div>
  );
}
