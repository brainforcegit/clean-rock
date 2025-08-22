"use client";

import React from "react";
import Link from "next/link";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { CheckIcon, Sparkles, Plus, GraduationCap } from "lucide-react";
import { useCurrentConvexUser } from "../hooks/useCurrentConvexUser";
import { Sidebar } from "../dashboard/components/Sidebar";

export default function ThankYouPurchasePage() {
  const convexUser = useCurrentConvexUser();

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <div className="max-w-2xl mx-auto text-center space-y-8">
          
          {/* Success Icon & Message */}
          <div className="space-y-6">
            <div className="flex justify-center">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                <CheckIcon className="w-10 h-10 text-primary" />
              </div>
            </div>
            
            <div className="space-y-3">
              <h1 className="text-4xl font-bold text-foreground">
                Welcome to trackings.ai!
              </h1>
              <p className="text-lg text-muted-foreground">
                Your account is ready. Start tracking your AI search rankings now.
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

          {/* Primary CTA */}
          <div className="space-y-4">
            <Link href="/dashboard/projects/new">
              <Button size="lg" className="text-lg px-12 py-6">
                <Plus className="mr-2 w-5 h-5" />
                Create Your First Project
              </Button>
            </Link>
          </div>

          {/* Local SEO Academy CTA */}
          <div className="mt-8 p-6 bg-card/30 rounded-lg border border-border/40">
            <div className="flex items-center justify-center gap-2 mb-3">
              <GraduationCap className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold">Learn Local SEO</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Master local search optimization strategies
            </p>
            <Button variant="outline" size="sm" asChild>
              <a href="https://localrank.so/academy" target="_blank" rel="noopener noreferrer">
                Visit Academy
              </a>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}