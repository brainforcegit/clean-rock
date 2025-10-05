"use client";

import React, { useState, useEffect, useRef } from "react";

import Link from "next/link";
import Image from "next/image";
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
  ExternalLink,
  LinkIcon,
  Globe,
  Download,
  ChevronLeft,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardDescription,
  CardFooter,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import CustomYouTubeModal from "./components/CustomYouTubeModal";
import { VerifiedPill } from "./sentiment/components/VerifiedPill";

export default function DashboardPage() {
  const { isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  // Helper function to normalize URLs for safe linking
  const normalizeUrl = (rawUrl: string) => {
    const u = (rawUrl || "").trim();
    if (!u) return "#";
    return /^https?:\/\//i.test(u) ? u : `https://${u}`;
  };

  // Helper function to extract domain from URL
  const extractDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return url;
    }
  };

  // Fetch user data from Convex using existing pattern
  const convexUser = useCurrentConvexUser();
  const projects = useQuery(
    api.projects.getUserProjects,
    convexUser?._id ? { userId: convexUser._id } : "skip",
  );
  const hasScans = useQuery(
    api.projectScanRuns.hasUserScanRuns,
    convexUser?._id ? { userId: convexUser._id } : "skip",
  );
  // Use global data for cited sources - fetched asynchronously from Next.js API route
  type SourceData = {
    domain: string;
    count: number;
    lastSeen: number;
    sampleTitle: string;
  };
  type CitedSourcesByEngine = Record<string, SourceData[]>;
  const [citedSourcesByEngine, setCitedSourcesByEngine] =
    useState<CitedSourcesByEngine | null>(null);

  // Redirect free users to billing page
  useEffect(() => {
    if (convexUser && convexUser.subscriptionTier === "free") {
      router.push("/dashboard/billing");
    }
  }, [convexUser, router]);

  // State for onboarding checklist
  const [onboardingSteps, setOnboardingSteps] = useState([
    {
      id: 1,
      title: "Complete your profile",
      description: "Add your details and preferences",
      completed: true,
      link: "/dashboard",
    },
    {
      id: 2,
      title: "Create your first project",
      description: "Set up your first AI ranking project",
      completed: false,
      link: "/dashboard/projects/new",
    },
    {
      id: 3,
      title: "Run your first scan",
      description: "Check your ranking across AI search platforms",
      completed: false,
      link: "/dashboard/projects",
    },
  ]);

  const [showChecklist, setShowChecklist] = useState(true);
  const [showVideoModal, setShowVideoModal] = useState(false);

  // Async load for global top sources from API route (decoupled from Convex live query)
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/global-top-sources", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setCitedSourcesByEngine(data);
      } catch {
        // ignore
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Carousel state for sources
  const engines = [
    "chatgpt",
    "perplexity",
    "claude",
    "gemini",
    "google_ai_overview",
    "google_organic",
  ] as const;
  const [currentEngineIndex, setCurrentEngineIndex] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate progress
  const completedSteps = onboardingSteps.filter(
    (step) => step.completed,
  ).length;
  const progress = Math.round((completedSteps / onboardingSteps.length) * 100);

  // Toggle step completion
  const toggleStep = (id: number) => {
    setOnboardingSteps(
      onboardingSteps.map((step) =>
        step.id === id ? { ...step, completed: !step.completed } : step,
      ),
    );
  };

  // Auto-complete steps based on data
  useEffect(() => {
    if (projects && projects.length > 0) {
      setOnboardingSteps((prev) =>
        prev.map((step) =>
          step.id === 2 ? { ...step, completed: true } : step,
        ),
      );
    }

    if (hasScans === true) {
      setOnboardingSteps((prev) =>
        prev.map((step) =>
          step.id === 3 ? { ...step, completed: true } : step,
        ),
      );
    }
  }, [projects, hasScans]);

  // Auto-scroll carousel every 10 seconds
  useEffect(() => {
    if (citedSourcesByEngine) {
      intervalRef.current = setInterval(() => {
        setCurrentEngineIndex((prevIndex) => (prevIndex + 1) % engines.length);
      }, 10000);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [citedSourcesByEngine, engines.length]);

  // Navigation functions for manual control
  const goToNextEngine = () => {
    setCurrentEngineIndex((prevIndex) => (prevIndex + 1) % engines.length);
    // Reset the auto-scroll timer when manually navigating
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => {
        setCurrentEngineIndex((prevIndex) => (prevIndex + 1) % engines.length);
      }, 10000);
    }
  };

  const goToPrevEngine = () => {
    setCurrentEngineIndex(
      (prevIndex) => (prevIndex - 1 + engines.length) % engines.length,
    );
    // Reset the auto-scroll timer when manually navigating
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => {
        setCurrentEngineIndex((prevIndex) => (prevIndex + 1) % engines.length);
      }, 10000);
    }
  };

  // Touch/swipe handling
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      goToNextEngine();
    } else if (isRightSwipe) {
      goToPrevEngine();
    }
  };

  // Helper function to get engine display name
  const getEngineDisplayName = (engine: string) => {
    const names: Record<string, string> = {
      chatgpt: "ChatGPT",
      perplexity: "Perplexity",
      claude: "Claude",
      gemini: "Gemini",
      google_ai_overview: "Google AI Overview",
      google_organic: "Google Organic",
    };
    return names[engine] || engine;
  };

  // Helper function to get engine color
  const getEngineColor = (engine: string) => {
    const colors: Record<string, string> = {
      chatgpt: "bg-primary/60",
      perplexity: "bg-primary/80",
      claude: "bg-secondary/60",
      gemini: "bg-secondary/70",
      google_ai_overview: "bg-blue-500/70", // Google's signature blue
      google_organic: "bg-blue-500/60",
    };
    return colors[engine] || "bg-gray-500";
  };

  // Helper function to get engine icon
  const getEngineIcon = (engine: string) => {
    const icons: Record<string, string> = {
      chatgpt: "/3.png",
      perplexity: "/perplexity.png",
      claude: "/1.png",
      gemini: "/2.png",
      google_ai_overview: "/2.png", // Using Gemini icon as placeholder for now (Google product)
      google_organic: "/google.png",
    };
    return icons[engine] || "/3.png";
  };

  // CSV export functionality
  const exportToCSV = () => {
    if (!citedSourcesByEngine) return;

    const csvData = [];
    csvData.push([
      "Engine",
      "Domain",
      "Citation Count",
      "Last Seen",
      "Sample Citation",
    ]);

    engines.forEach((engine) => {
      const engineData = citedSourcesByEngine[engine] || [];
      engineData.forEach((source) => {
        csvData.push([
          getEngineDisplayName(engine),
          source.domain,
          source.count.toString(),
          new Date(source.lastSeen).toLocaleDateString(),
          `"${source.sampleTitle.replace(/"/g, '""')}"`, // Escape quotes in CSV
        ]);
      });
    });

    const csvContent = csvData.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `global-data-sources-${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Show loading skeleton while any data is loading
  const isDataLoading =
    isAuthLoading ||
    !convexUser ||
    projects === undefined ||
    hasScans === undefined ||
    citedSourcesByEngine === undefined;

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
            <span
              className="inline-block animate-wave mr-2"
              style={{
                transformOrigin: "70% 70%",
                animationDelay: "1s",
                animationFillMode: "both",
              }}
            >
              👋
            </span>
            Welcome to trackings.ai
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            AI Search Engine Ranking Tracker
          </p>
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
              <CardTitle className="text-lg sm:text-xl">
                Get started with trackings.ai
              </CardTitle>
              <CardDescription className="text-sm sm:text-base">
                Complete these steps to start tracking AI search rankings
              </CardDescription>

              <div className="mt-2">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span>
                    {completedSteps} of {onboardingSteps.length} completed
                  </span>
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
                        <p
                          className={`text-sm sm:text-base font-medium ${step.completed ? "text-muted-foreground line-through" : "text-foreground group-hover:text-primary"}`}
                        >
                          {step.title}
                        </p>
                        <p
                          className={`text-xs sm:text-sm ${step.completed ? "text-muted-foreground/60" : "text-muted-foreground"}`}
                        >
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
                <span className="text-sm text-foreground font-medium">
                  All steps completed!
                </span>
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
          <div className="flex flex-row justify-center items-center gap-5 max-w-4xl mx-auto">
            {/* Create New Project */}
            <Link href="/dashboard/projects/new" className="block">
              <div className="max-w-xs h-96 bg-card/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 group hover:scale-[1.02] rounded-lg border border-border/50 p-4 flex flex-col items-center text-center">
                <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-primary/20 flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-primary/30 transition-colors">
                  <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 sm:mb-3 text-foreground">
                  Create New Project
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground mb-4 flex-grow leading-relaxed">
                  Set up a new client project and start tracking their AI search
                  visibility across all major platforms.
                </p>
                <Button
                  variant="default"
                  className="w-full inline-flex items-center justify-center gap-2 text-sm sm:text-base h-9 shadow-md"
                >
                  Create Project
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
                <p className="text-xs text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  2-3 minutes setup
                </p>
              </div>
            </Link>

            {/* Top Data Sources with verification badge above */}
            <div className="flex flex-col items-center">
              {/* Verification badge above the card */}
              <div className="mb-3">
                <VerifiedPill />
              </div>

              {/* Top Data Sources */}
              <div className="max-w-xs h-96 bg-card/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 group relative rounded-lg border border-border/50 p-3 flex flex-col">
              <div
                className="flex items-center justify-center relative"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                {/* Header with touch/swipe support */}
                <div className="text-center w-full flex flex-col justify-center items-center bg-transparent">
                  <div
                    style={{
                      backgroundImage: `url('${getEngineIcon(engines[currentEngineIndex])}')`,
                    }}
                    className="bg-contain bg-no-repeat bg-center h-10 w-1/3 my-2 dark:invert flex items-center justify-center transition-all duration-500"
                  ></div>
                  <h3 className="text-base sm:text-lg font-semibold text-foreground">
                    Top Data Sources
                  </h3>
                  <p className="text-sm text-muted-foreground flex items-center justify-center gap-3">
                    {/* Left Navigation Arrow */}
                    {citedSourcesByEngine && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 rounded-full hover:bg-primary/10 border border-primary/20 text-primary hover:text-primary hover:border-primary/40 transition-all duration-200"
                        onClick={goToPrevEngine}
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </Button>
                    )}

                    <span className="text-xs">
                      {citedSourcesByEngine &&
                        getEngineDisplayName(engines[currentEngineIndex])}{" "}
                      citations (global)
                    </span>

                    {/* Right Navigation Arrow */}
                    {citedSourcesByEngine && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 rounded-full hover:bg-primary/10 border border-primary/20 text-primary hover:text-primary hover:border-primary/40 transition-all duration-200"
                        onClick={goToNextEngine}
                      >
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    )}
                  </p>
                </div>
              </div>

              <div
                className="flex flex-col mt-5"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                {citedSourcesByEngine === null ? (
                  // Loading state
                  <>
                    <div className="overflow-y-auto h-full">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <Skeleton className="h-3 w-3 rounded" />
                              <Skeleton className="h-4 w-40" />
                            </div>
                            <Skeleton className="h-3 w-8 ml-2" />
                          </div>
                          <Skeleton className="h-1.5 w-full" />
                        </div>
                      ))}
                    </div>

                    <div className="mt-1 pt-1 border-t border-border space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                      <Button
                        disabled
                        variant="secondary"
                        size="sm"
                        className="w-full text-xs mt-2"
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Preparing data...
                      </Button>
                    </div>
                  </>
                ) : citedSourcesByEngine &&
                  citedSourcesByEngine[engines[currentEngineIndex]]?.length >
                    0 ? (
                  <>
                    <div className="flex-1 space-y-1 overflow-y-auto max-h-40 scrollbar-hide">
                      {(() => {
                        const currentEngineData =
                          citedSourcesByEngine[engines[currentEngineIndex]];
                        const maxCount = Math.max(
                          ...currentEngineData.map((d) => d.count),
                        );

                        return currentEngineData.map((source, index) => {
                          const percentage =
                            maxCount > 0 ? (source.count / maxCount) * 100 : 0;

                          return (
                            <div key={source.domain} className="space-y-0.5">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <ExternalLink
                                    onClick={() => {
                                      window.open("https://" + source.domain);
                                    }}
                                    className="h-3 w-3 text-muted-foreground shrink-0 cursor-pointer"
                                  />
                                  <span className="text-sm font-medium text-foreground truncate">
                                    {source.domain}
                                  </span>
                                </div>
                                <span className="text-xs text-muted-foreground shrink-0 ml-2">
                                  {source.count}
                                </span>
                              </div>
                              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${getEngineColor(engines[currentEngineIndex])} transition-all duration-1000 ease-out`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>

                    <div className="mt-1 pt-1 border-t border-border space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Database className="h-3 w-3" />
                          {
                            citedSourcesByEngine[engines[currentEngineIndex]]
                              .length
                          }{" "}
                          domains
                        </span>
                        <span>
                          {citedSourcesByEngine[
                            engines[currentEngineIndex]
                          ].reduce((sum, s) => sum + s.count, 0)}{" "}
                          citations
                        </span>
                      </div>

                      <button
                        onClick={exportToCSV}
                        className="w-full text-xs mt-4 text-primary hover:text-primary/80 underline transition-colors cursor-pointer"
                      >
                        <Download className="h-3 w-3 mr-1 inline" />
                        Export All Data to CSV
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center flex-1 text-center py-3">
                    <BarChart3 className="h-8 w-8 text-muted-foreground/50 mb-2" />
                    <p className="text-sm text-muted-foreground mb-1">
                      No sources tracked yet
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Run keyword scans to see data sources
                    </p>
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* Need help getting started section */}
      <div className="max-w-5xl mx-auto">
        <Card className="border border-border bg-gradient-to-r from-muted/30 to-background">
          <CardContent className="py-0">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-center sm:text-left">
                <h3 className="text-sm font-semibold text-foreground">
                  Need help getting started?
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  We're here to help! Get support or watch our intro video to
                  learn how to track AI rankings.
                </p>
              </div>

              <div className="flex gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      // Try multiple selectors for Charla widget
                      const selectors = [
                        'charla-widget .widget',
                        'charla-icon',
                        'charla-widget',
                        '.charla-launcher',
                        '[class*="widget"]'
                      ];

                      for (const selector of selectors) {
                        const element = document.querySelector(selector) as HTMLElement;
                        if (element) {
                          console.log(`Found element with selector: ${selector}`, element);
                          element.click();
                          return;
                        }
                      }
                      console.log('No Charla widget element found');
                    }
                  }}
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Contact Support
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                  onClick={() => setShowVideoModal(true)}
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  Watch Intro Video
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* YouTube Video Modal */}
      <CustomYouTubeModal
        isOpen={showVideoModal}
        onClose={() => setShowVideoModal(false)}
        videoUrl="https://www.youtube.com/watch?v=Yv4_SC8h7MI&list=TLGG1ZbgmqG8l-4yODA4MjAyNQ"
        title="trackings.ai Intro Video"
      />
    </div>
  );
}
