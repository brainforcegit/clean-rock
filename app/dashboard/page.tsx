"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCurrentConvexUser } from "../hooks/useCurrentConvexUser";
import { 
  MapPin, 
  History, 
  Settings, 
  BarChart3, 
  ArrowUpRight, 
  TrendingUp,
  AlertCircle,
  Search,
  Clock,
  ChevronRight,
  CheckCircle2,
  Circle,
  X,
  Trophy,
  Target,
  Users,
  MessageSquareText,
  Building2,
  Database,
  Zap,
  PlayCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardDescription, CardFooter, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";

export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  
  // Fetch user data from Convex using existing pattern
  const convexUser = useCurrentConvexUser();
  const projects = useQuery(
    api.projects.getUserProjects,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const hasScans = useQuery(
    api.projectScanRuns.hasUserScanRuns,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  // Redirect free users to billing page
  useEffect(() => {
    if (convexUser && convexUser.subscriptionTier === "free") {
      router.push("/dashboard/billing");
    }
  }, [convexUser, router]);
  
  // State for onboarding checklist
  const [onboardingSteps, setOnboardingSteps] = useState([
    { id: 1, title: "Complete your profile", description: "Add your details and preferences", completed: true, link: "/dashboard" },
    { id: 2, title: "Create your first project", description: "Set up your first AI ranking project", completed: false, link: "/dashboard/projects/new" },
    { id: 3, title: "Run your first scan", description: "Check your ranking across AI search platforms", completed: false, link: "/dashboard/projects" },
  ]);
  
  const [showChecklist, setShowChecklist] = useState(true);
  
  // Calculate progress
  const completedSteps = onboardingSteps.filter(step => step.completed).length;
  const progress = Math.round((completedSteps / onboardingSteps.length) * 100);
  
  // Toggle step completion
  const toggleStep = (id: number) => {
    setOnboardingSteps(onboardingSteps.map(step => 
      step.id === id ? { ...step, completed: !step.completed } : step
    ));
  };
  
  // Auto-complete steps based on data
  useEffect(() => {
    if (projects && projects.length > 0) {
      setOnboardingSteps(prev => 
        prev.map(step => 
          step.id === 2 ? { ...step, completed: true } : step
        )
      );
    }
    
    if (hasScans === true) {
      setOnboardingSteps(prev => 
        prev.map(step => 
          step.id === 3 ? { ...step, completed: true } : step
        )
      );
    }
  }, [projects, hasScans]);

  // Show loading skeleton while any data is loading
  const isDataLoading = isAuthLoading || !convexUser || projects === undefined || hasScans === undefined;
  
  if (isDataLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        <div className="text-center mb-8">
          <Skeleton className="h-8 w-64 mx-auto mb-2" />
          <Skeleton className="h-4 w-48 mx-auto mb-12" />
          <Skeleton className="h-12 w-96 mx-auto" />
        </div>
        <Skeleton className="h-48 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
      <div className="text-center mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            <span className="inline-block animate-wave mr-2" style={{ transformOrigin: '70% 70%', animationDelay: '1s', animationFillMode: 'both' }}>👋</span>
            Welcome to airank.so
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">AI Search Engine Ranking Tracker</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mt-12">
            How can we help you <span className="text-primary italic">track</span> and <span className="text-primary italic">optimize</span> AI rankings?
          </h1>
        </div>
      </div>


      {/* Onboarding Checklist - Show when not complete */}
      {showChecklist && progress < 100 && (
        <div className="relative onboarding-checklist">
          <Card className="border border-border shadow-sm bg-gradient-to-r from-muted/30 to-background overflow-hidden">
            <Button 
              onClick={() => setShowChecklist(false)} 
              variant="ghost" 
              size="sm" 
              className="absolute top-3 right-3 h-8 w-8 p-0 rounded-full hover:bg-muted"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </Button>
            
            <CardHeader className="pb-4 sm:pb-6">
              <CardTitle className="text-lg sm:text-xl">Get started with airank.so</CardTitle>
              <CardDescription className="text-sm sm:text-base">Complete these steps to start tracking AI search rankings</CardDescription>
              
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span>{completedSteps} of {onboardingSteps.length} completed</span>
                  <span className="font-medium">{progress}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden mt-1">
                  <div 
                    className="h-full bg-primary transition-all duration-500" 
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
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted-foreground" />
                      )}
                    </button>
                    
                    <div className="flex-1">
                      <Link href={step.link} className="group">
                        <p className={`text-sm sm:text-base font-medium ${step.completed ? 'text-muted-foreground line-through' : 'text-foreground group-hover:text-primary'}`}>
                          {step.title}
                        </p>
                        <p className={`text-xs sm:text-sm ${step.completed ? 'text-muted-foreground/60' : 'text-muted-foreground'}`}>
                          {step.description}
                        </p>
                      </Link>
                    </div>
                    
                    <Link 
                      href={step.link}
                      className="ml-2 shrink-0 text-primary hover:text-primary/80 transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
            
            {progress === 100 && (
              <CardFooter className="bg-muted/30 border-t border-border flex justify-between">
                <span className="text-sm text-foreground font-medium">All steps completed!</span>
                <Button 
                  onClick={() => setShowChecklist(false)} 
                  variant="ghost" 
                  size="sm" 
                  className="text-primary hover:text-primary/80 hover:bg-primary/10"
                >
                  Dismiss
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      )}

      {/* Main Action Cards - Only show when onboarding is complete */}
      {progress === 100 && (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 max-w-5xl mx-auto">
          {/* Manage Projects */}
          <Link 
            href="/dashboard/projects" 
            className="block h-full"
          >
            <Card className="border-0 h-full bg-card/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 group hover:scale-[1.02]">
              <CardContent className="p-3 sm:p-8 flex flex-col items-center text-center h-full">
                <div className="h-8 w-8 sm:h-16 sm:w-16 rounded-full bg-blue-600/20 flex items-center justify-center mb-2 sm:mb-4 group-hover:bg-blue-600/30 transition-colors">
                  <Building2 className="h-4 w-4 sm:h-8 sm:w-8 text-blue-400" />
                </div>
                <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-3 text-foreground">Manage Projects</h3>
                <p className="text-xs sm:text-base text-muted-foreground mb-2 sm:mb-4 flex-grow leading-tight">
                  Create and manage client brands. Track their performance across AI search platforms.
                </p>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white w-3/4 sm:w-full inline-flex items-center justify-center gap-2 text-xs sm:text-base h-8 sm:h-10 shadow-md">
                  View Projects
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
                <p className="text-xs text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  {projects?.length || 0} projects
                </p>
              </CardContent>
            </Card>
          </Link>

          {/* Track Rankings */}
          <Link 
            href="/dashboard/projects" 
            className="block h-full"
          >
            <Card className="border-0 h-full bg-card/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 group hover:scale-[1.02]">
              <CardContent className="p-3 sm:p-8 flex flex-col items-center text-center h-full">
                <div className="h-8 w-8 sm:h-16 sm:w-16 rounded-full bg-green-600/20 flex items-center justify-center mb-2 sm:mb-4 group-hover:bg-green-600/30 transition-colors">
                  <BarChart3 className="h-4 w-4 sm:h-8 sm:w-8 text-green-400" />
                </div>
                <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-3 text-foreground">Track AI Rankings</h3>
                <p className="text-xs sm:text-base text-muted-foreground mb-2 sm:mb-4 flex-grow leading-tight">
                  Monitor rankings across ChatGPT, Perplexity, Claude, and Gemini search results.
                </p>
                <Button className="bg-green-600 hover:bg-green-700 text-white w-3/4 sm:w-full inline-flex items-center justify-center gap-2 text-xs sm:text-base h-8 sm:h-10 shadow-md">
                  Start Tracking
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
                <p className="text-xs text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  4 AI platforms
                </p>
              </CardContent>
            </Card>
          </Link>
          
          {/* Create New Project */}
          <Link 
            href="/dashboard/projects/new" 
            className="block h-full"
          >
            <Card className="border-0 h-full bg-card/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 group hover:scale-[1.02]">
              <CardContent className="p-3 sm:p-8 flex flex-col items-center text-center h-full">
                <div className="h-8 w-8 sm:h-16 sm:w-16 rounded-full bg-orange-600/20 flex items-center justify-center mb-2 sm:mb-4 group-hover:bg-orange-600/30 transition-colors">
                  <Zap className="h-4 w-4 sm:h-8 sm:w-8 text-orange-400" />
                </div>
                <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-3 text-foreground">Create New Project</h3>
                <p className="text-xs sm:text-base text-muted-foreground mb-2 sm:mb-4 flex-grow leading-tight">
                  Set up a new client project and start tracking their AI search visibility.
                </p>
                <Button className="bg-orange-600 hover:bg-orange-700 text-white w-3/4 sm:w-full inline-flex items-center justify-center gap-2 text-xs sm:text-base h-8 sm:h-10 shadow-md">
                  Create Project
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
                <p className="text-xs text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  2-3 minutes
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
        </div>
      )}

      {/* Need help getting started section */}
      <div className="max-w-5xl mx-auto">
        <Card className="border border-border bg-gradient-to-r from-muted/30 to-background">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-center sm:text-left">
                <h3 className="text-sm font-semibold text-foreground">
                  Need help getting started?
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  We're here to help! Get support or watch our intro video to learn how to track AI rankings.
                </p>
              </div>
              
              <div className="flex gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                  asChild
                >
                  <Link href="mailto:support@airank.so">
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Contact Support
                  </Link>
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                  asChild
                >
                  <Link href="https://www.youtube.com" target="_blank" rel="noopener noreferrer">
                    <PlayCircle className="h-3.5 w-3.5" />
                    Watch Intro Video
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}