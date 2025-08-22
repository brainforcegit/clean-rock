"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { CheckIcon, Sparkles, ArrowRight, Mail, BookOpen, Users } from "lucide-react";
import { useCurrentConvexUser } from "../hooks/useCurrentConvexUser";

export default function ThankYouPurchasePage() {
  const [timeVisible, setTimeVisible] = useState(false);
  const convexUser = useCurrentConvexUser();

  useEffect(() => {
    // Animate in the content after a brief delay
    const timer = setTimeout(() => setTimeVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      {/* Header with Logo */}
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <span className="text-2xl font-bold text-primary">trackings.ai</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className={`text-center space-y-8 transition-all duration-1000 ${timeVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          
          {/* Success Icon & Message */}
          <div className="space-y-6">
            <div className="flex justify-center">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center animate-pulse">
                <CheckIcon className="w-10 h-10 text-primary" />
              </div>
            </div>
            
            <div className="space-y-3">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground">
                Thank You for Your Purchase!
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Welcome to the future of AI search ranking tracking. Your account has been upgraded and you're ready to start monitoring your brand visibility across AI platforms.
              </p>
            </div>

            {convexUser && (
              <div className="flex items-center justify-center space-x-2">
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                  <Sparkles className="w-3 h-3 mr-1" />
                  {convexUser.subscriptionTier} Plan Active
                </Badge>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <ArrowRight className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">Start Tracking</h3>
                <p className="text-sm text-muted-foreground">
                  Create your first project and begin monitoring AI search rankings
                </p>
                <Link href="/dashboard/projects/new">
                  <Button size="sm" className="w-full">
                    Create Project
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">Getting Started Guide</h3>
                <p className="text-sm text-muted-foreground">
                  Learn how to set up projects, add keywords, and run your first scan
                </p>
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <a href="mailto:support@trackings.ai?subject=Getting Started Guide">
                    Request Guide
                  </a>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">Need Support?</h3>
                <p className="text-sm text-muted-foreground">
                  Our team is here to help you get the most out of AI search tracking
                </p>
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <a href="mailto:support@trackings.ai">
                    Contact Support
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* What's Next Section */}
          <div className="mt-16 p-8 bg-card/30 rounded-lg border border-border/40 backdrop-blur-sm">
            <h2 className="text-2xl font-semibold mb-6 text-foreground">What's Next?</h2>
            <div className="grid md:grid-cols-2 gap-6 text-left">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">1</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Create Your First Project</h4>
                    <p className="text-sm text-muted-foreground">Add your brand information and website details</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">2</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Add Keywords</h4>
                    <p className="text-sm text-muted-foreground">Upload keywords via CSV or add them manually</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">3</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Run Your First Scan</h4>
                    <p className="text-sm text-muted-foreground">Monitor rankings across ChatGPT, Claude, Gemini, and Perplexity</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">4</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Track & Optimize</h4>
                    <p className="text-sm text-muted-foreground">Analyze results and optimize your AI search presence</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="space-y-6 mt-12">
            <Link href="/dashboard">
              <Button size="lg" className="text-lg px-8 py-6">
                Go to Dashboard
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            
            <p className="text-sm text-muted-foreground">
              Questions? Email us at{" "}
              <a href="mailto:support@trackings.ai" className="text-primary hover:text-primary/80 underline">
                support@trackings.ai
              </a>
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-background/80 backdrop-blur-sm mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; 2025 trackings.ai. Built for the future of AI search tracking.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}