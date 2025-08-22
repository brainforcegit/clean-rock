"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { CheckIcon, Plus, GraduationCap, Quote } from "lucide-react";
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
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-3xl mx-auto space-y-12">
          
          {/* Success Header */}
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-24 h-24 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center shadow-lg">
                <CheckIcon className="w-12 h-12 text-primary" />
              </div>
            </div>
            
            <div className="space-y-4">
              <h1 className="text-5xl font-bold bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Welcome to trackings.ai!
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                You're now part of the future of AI search ranking. Let's get you started with your first project.
              </p>
            </div>

          </div>

          {/* Primary CTA */}
          <div className="text-center">
            <Link href="/dashboard/projects/new">
              <Button size="lg" className="text-xl px-16 py-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                <Plus className="mr-3 w-6 h-6" />
                Create Your First Project
              </Button>
            </Link>
          </div>

          {/* Founder Message */}
          <Card className="border-border/50 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-sm shadow-xl">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="flex-shrink-0">
                  <div className="relative">
                    <div className="w-32 h-32 rounded-full overflow-hidden shadow-2xl ring-4 ring-primary/10">
                      <Image
                        src="/jacky.png"
                        alt="Jacky Chou, Founder"
                        width={128}
                        height={128}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="absolute -top-2 -right-2">
                      <Quote className="w-8 h-8 text-primary/60" />
                    </div>
                  </div>
                </div>
                
                <div className="flex-1 text-center md:text-left space-y-4">
                  <blockquote className="text-lg text-muted-foreground italic leading-relaxed">
                    "I started trackings.ai after watching countless local businesses struggle to get found online. 
                    Traditional SEO was already complex, and now AI search engines like ChatGPT and Claude are 
                    changing everything again. I'm genuinely excited to help you navigate this new landscape and 
                    ensure your business thrives in the age of AI discovery. Your success is my mission."
                  </blockquote>
                  
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground text-lg">Jacky Chou</p>
                    <p className="text-sm text-muted-foreground">Founder & CEO, trackings.ai</p>
                  </div>
                  
                  <div className="pt-4">
                    <Button variant="outline" size="sm" className="text-sm px-6 py-3 hover:bg-primary hover:text-primary-foreground transition-all duration-300" asChild>
                      <a href="https://localrank.so/academy" target="_blank" rel="noopener noreferrer">
                        Master Local SEO →
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Local SEO Academy CTA - Bottom Section */}
          <div className="text-center">
            <Card className="border-border/50 bg-gradient-to-r from-card/50 to-muted/20 backdrop-blur-sm">
              <CardContent className="p-8">
                <div className="space-y-6">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <GraduationCap className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-2xl font-semibold">Master Local SEO</h3>
                  </div>
                  
                  <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
                    While you're tracking AI search rankings, don't forget about traditional search. 
                    Learn advanced local SEO strategies to dominate both AI and Google search results.
                  </p>
                  
                  <Button variant="outline" size="lg" className="text-lg px-8 py-6 hover:bg-primary hover:text-primary-foreground transition-all duration-300" asChild>
                    <a href="https://localrank.so/academy" target="_blank" rel="noopener noreferrer">
                      Visit Local SEO Academy →
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Footer spacing */}
          <div className="pb-8"></div>
        </div>
      </main>
    </div>
  );
}