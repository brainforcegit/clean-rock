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
            
            <div className="space-y-2">
              <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Welcome to trackings.ai!
              </h1>
              <p className="text-sm lg:text-base text-muted-foreground max-w-2xl mx-auto">
                You're now part of the future of AI search ranking. Let's get you started with your first project.
              </p>
            </div>
          </div>

          {/* Compact Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 max-w-5xl mx-auto">
            
            {/* Primary CTA Card */}
            <Card className="lg:col-span-1 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Plus className="w-6 h-6 text-primary" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-foreground">Get Started</h3>
                  <p className="text-xs text-muted-foreground">Create your first AI ranking project</p>
                </div>
                <Link href="/dashboard/projects/new" className="block">
                  <Button size="sm" className="w-full">
                    Create Your First Project
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Founder Message Card */}
            <Card className="lg:col-span-2 border-border/50 bg-gradient-to-br from-card/80 to-card/40">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full overflow-hidden shadow-lg ring-2 ring-primary/10">
                        <Image
                          src="/jacky.png"
                          alt="Jacky Chou, Founder"
                          width={64}
                          height={64}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="absolute -top-1 -right-1">
                        <Quote className="w-4 h-4 text-primary/60" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-3">
                    <blockquote className="text-xs lg:text-sm text-muted-foreground italic leading-relaxed">
                      "I started trackings.ai after watching countless local businesses struggle to get found online. 
                      Traditional SEO was already complex, and now AI search engines like ChatGPT and Claude are 
                      changing everything again. I'm genuinely excited to help you navigate this new landscape."
                    </blockquote>
                    
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">Jacky Chou</p>
                      <p className="text-xs text-muted-foreground">Founder & CEO, trackings.ai</p>
                    </div>
                  </div>
                </div>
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