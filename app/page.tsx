"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <main className="max-w-4xl mx-auto text-center space-y-8">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <div className="text-3xl font-bold text-primary">trackings.ai</div>
        </div>

        {/* Hero Section */}
        <div className="space-y-6">
          <h1 className="text-5xl font-bold tracking-tight">
            AI Search Rankings,
            <span className="text-primary block">Simplified</span>
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Track how your clients' brands rank across Perplexity, Gemini, ChatGPT, and other AI search platforms. Built for SEO agencies managing multiple clients.
          </p>
        </div>

        {/* Key Benefits */}
        <div className="grid md:grid-cols-3 gap-6 my-12">
          <Card>
            <CardContent className="p-6 text-center">
              <h3 className="font-semibold mb-2">Multi-Platform Tracking</h3>
              <p className="text-sm text-muted-foreground">Monitor rankings across ChatGPT, Perplexity, Claude, and Gemini</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <h3 className="font-semibold mb-2">Agency-Focused</h3>
              <p className="text-sm text-muted-foreground">Manage multiple client brands and campaigns from one dashboard</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <h3 className="font-semibold mb-2">Real-Time Data</h3>
              <p className="text-sm text-muted-foreground">Get live ranking updates with historical tracking and reporting</p>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="space-y-4">
          <Link href="/auth">
            <Button size="lg" className="text-lg px-8 py-6">
              Start Tracking Rankings
            </Button>
          </Link>
          <p className="text-sm text-muted-foreground">
            Email-based access • No credit card required
          </p>
        </div>
      </main>
    </div>
  );
}