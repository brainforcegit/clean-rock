"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "../components/ui/button";
import Script from "next/script";
import { Card, CardContent } from "../components/ui/card";
import { CheckIcon, Plus, GraduationCap, Quote } from "lucide-react";
import { Sidebar } from "../dashboard/components/Sidebar";
import confetti from "canvas-confetti";

export default function ThankYouPurchasePage() {

  useEffect(() => {
    if (window.location.search.includes('session_id')) {
      confetti();
    }
  }, []);

  return (
    <>
      <Script src="https://tally.so/widgets/embed.js" async />
      <div className="flex min-h-screen bg-background pt-10">
        {/* Sidebar */}
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6">
          <div className="max-w-6xl mx-auto h-screen flex flex-col justify-center">
          
          {/* Compact Success Header */}
          <div className="text-center space-y-4 mb-8">
            <div className="flex justify-center">
              <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center shadow-lg">
                <CheckIcon className="w-6 h-6 text-primary" />
              </div>
            </div>
            
            <div className="space-y-4">
              <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Welcome to trackings.ai!
              </h1>
              <blockquote className="text-sm lg:text-base text-muted-foreground italic max-w-2xl mx-auto leading-relaxed">
                "I'm excited to help you navigate the future of AI search ranking."
              </blockquote>
              <p className="text-xs text-muted-foreground">
                — Jacky Chou, Founder & CEO
              </p>
            </div>
          </div>

          {/* Large Centered CTA Card */}
          <div className="flex justify-center mb-8">
            <Card className="w-full max-w-md border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
              <CardContent className="p-8 text-center space-y-6">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Plus className="w-8 h-8 text-primary" />
                </div>
                <Link href="/dashboard/projects/new" className="block">
                  <Button size="lg" className="w-full text-lg py-6">
                    Create Your First Project
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Section - Local SEO Academy */}
          <div className="mt-8 max-w-5xl mx-auto">
            <Card className="border-border/50 bg-gradient-to-r from-card/50 to-muted/20">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row items-center gap-6">
                  <div className="flex items-center gap-3 lg:flex-shrink-0">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold">Master Local SEO</h3>
                  </div>

                  <div className="flex-1 text-center lg:text-left">
                    <p className="text-sm text-muted-foreground">
                      While you're tracking AI search rankings, don't forget about traditional search.
                      Learn advanced local SEO strategies to dominate both AI and Google search results.
                    </p>
                  </div>

                  <div className="flex-shrink-0">
                    <Button variant="outline" size="sm" className="text-sm px-6" asChild>
                      <a href="https://localrank.so/academy" target="_blank" rel="noopener noreferrer">
                        Visit Local SEO Academy →
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

        </div>
        <div className="mt-8 max-w-6xl mx-auto h-[600px]">
          <iframe
            data-tally-src="https://tally.so/r/w2p7Np?transparentBackground=1"
            width="100%"
            height="100%"
            frameBorder="0"
            marginHeight={0}
            marginWidth={0}
            title="Trackings.ai ONBOARDING"
          ></iframe>
        </div>
      </main>
    </div>
    </>
  );
}