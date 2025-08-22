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
      <main className="flex-1 p-4 overflow-hidden">
        <div className="max-w-5xl mx-auto h-full flex flex-col justify-center space-y-6">
          
          {/* Success Header */}
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center shadow-lg">
                <CheckIcon className="w-8 h-8 text-primary" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Welcome to trackings.ai!
              </h1>
              <p className="text-base lg:text-lg text-muted-foreground max-w-2xl mx-auto">
                You're now part of the future of AI search ranking. Let's get you started with your first project.
              </p>
            </div>
          </div>

          {/* Primary CTA */}
          <div className="text-center">
            <Link href="/dashboard/projects/new">
              <Button size="lg" className="text-lg px-12 py-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                <Plus className="mr-3 w-5 h-5" />
                Create Your First Project
              </Button>
            </Link>
          </div>

          {/* Two Column Layout for Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Founder Message */}
            <Card className="border-border/50 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-sm shadow-xl">
              <CardContent className="p-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-full overflow-hidden shadow-2xl ring-4 ring-primary/10">
                        <Image
                          src="/jacky.png"
                          alt="Jacky Chou, Founder"
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="absolute -top-1 -right-1">
                        <Quote className="w-6 h-6 text-primary/60" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-center space-y-3">
                    <blockquote className="text-sm text-muted-foreground italic leading-relaxed">
                      "I started trackings.ai after watching countless local businesses struggle to get found online. 
                      Traditional SEO was already complex, and now AI search engines like ChatGPT and Claude are 
                      changing everything again. I'm genuinely excited to help you navigate this new landscape."
                    </blockquote>
                    
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">Jacky Chou</p>
                      <p className="text-xs text-muted-foreground">Founder & CEO, trackings.ai</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Local SEO Academy CTA */}
            <Card className="border-border/50 bg-gradient-to-r from-card/50 to-muted/20 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="space-y-4 text-center">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">Master Local SEO</h3>
                  </div>
                  
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    While you're tracking AI search rankings, don't forget about traditional search. 
                    Learn advanced local SEO strategies to dominate both AI and Google search results.
                  </p>
                  
                  <div className="space-y-3">
                    <Button variant="outline" size="sm" className="text-sm px-6 py-3 hover:bg-primary hover:text-primary-foreground transition-all duration-300" asChild>
                      <a href="https://localrank.so/academy" target="_blank" rel="noopener noreferrer">
                        Visit Local SEO Academy →
                      </a>
                    </Button>
                    
                    <Button variant="outline" size="sm" className="text-sm px-6 py-3 hover:bg-primary hover:text-primary-foreground transition-all duration-300" asChild>
                      <a href="https://localrank.so/academy" target="_blank" rel="noopener noreferrer">
                        Master Local SEO →
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}