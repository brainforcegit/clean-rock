"use client";

import React from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Zap,
  Target,
  TrendingUp,
  Users,
  MessageSquare,
  BarChart3,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Crown,
  Shield,
  Clock,
} from "lucide-react";

interface DoneForYouTabProps {
  project: {
    _id: string;
    name: string;
  };
}

export default function DoneForYouTab({ project }: DoneForYouTabProps) {
  const handleGetStarted = () => {
    // Open external checkout page
    window.open("https://shill.spp.co/order/reddit", "_blank");
  };

  const handleViewPricing = () => {
    // Scroll to pricing section
    const pricingSection = document.getElementById("pricing-section");
    if (pricingSection) {
      pricingSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <TabsContent value="done-for-you" className="space-y-16 mt-6 pb-16">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 dark:from-primary/10 dark:via-primary/20 dark:to-primary/10 p-12 text-center">
        <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <Badge className="mb-2 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
            <Crown className="h-3 w-3 mr-1" />
            Premium Service
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Let Us Handle Your <span className="text-primary">Reddit Growth</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Scale your Reddit presence with our fully-managed AI-powered service.
            We handle everything - from strategic content placement to engagement amplification.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4">
            <Button size="lg" onClick={handleGetStarted} className="gap-2">
              <Sparkles className="h-4 w-4" />
              Get Started
            </Button>
            <Button size="lg" variant="outline" className="gap-2" onClick={handleViewPricing}>
              View Pricing
            </Button>
          </div>
        </div>
      </div>

      {/* Value Proposition */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h2 className="text-3xl font-bold">Why Reddit Is an Untapped Goldmine</h2>
        <p className="text-lg text-muted-foreground">
          While your competitors focus on saturated channels, Reddit's engaged communities are waiting for authentic solutions.
          Our AI-powered service ensures your brand appears naturally where it matters most.
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: Target,
            title: "Strategic Placement",
            description: "AI-powered content placement across high-traffic subreddits relevant to your niche",
            features: [
              "Automated subreddit discovery",
              "Optimal timing analysis",
              "Competitive intelligence",
            ],
          },
          {
            icon: MessageSquare,
            title: "Engagement Amplification",
            description: "Scale authentic engagement with strategic upvotes, comments, and replies",
            features: [
              "Natural comment stacking",
              "Upvote velocity control",
              "Reply thread management",
            ],
          },
          {
            icon: BarChart3,
            title: "Full Analytics",
            description: "Track performance with detailed metrics and monthly campaign summaries",
            features: [
              "Real-time dashboard",
              "ROI tracking",
              "Conversion attribution",
            ],
          },
        ].map((feature, index) => (
          <Card key={index} className="border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {feature.features.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* How It Works */}
      <div className="space-y-6">
        <h2 className="text-3xl font-bold text-center">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: "1",
              title: "Discovery Call",
              description: "We learn about your business, target audience, and growth goals",
            },
            {
              step: "2",
              title: "Strategy Development",
              description: "Our team creates a custom Reddit growth strategy for your brand",
            },
            {
              step: "3",
              title: "Execution",
              description: "AI-powered automation handles posting, engagement, and scaling",
            },
            {
              step: "4",
              title: "Optimization",
              description: "Continuous monitoring and refinement for maximum ROI",
            },
          ].map((step, index) => (
            <div key={index} className="relative">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="h-16 w-16 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary">{step.step}</span>
                </div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
              {index < 3 && (
                <ArrowRight className="hidden md:block absolute top-8 -right-3 h-6 w-6 text-primary/30" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Tiers */}
      <div id="pricing-section" className="space-y-6 scroll-mt-6">
        <div className="text-center space-y-2 mb-12">
          <h2 className="text-3xl font-bold">Choose Your Growth Plan</h2>
          <p className="text-muted-foreground">All plans include AI-powered automation and dedicated support</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: "Starter",
              price: "$497",
              description: "Perfect for testing Reddit waters",
              features: [
                "50+ subreddit monitoring",
                "25 seeded mentions",
                "Basic engagement lift",
                "Monthly campaign summary",
                "Email support",
              ],
              highlighted: false,
            },
            {
              name: "Growth",
              price: "$2,497",
              description: "Ideal for scaling presence",
              features: [
                "200+ subreddit placements",
                "150 seeded mentions",
                "Strategic comment stacking",
                "1,500 engagement boosts",
                "Full analytics dashboard",
                "Priority support",
              ],
              highlighted: true,
            },
            {
              name: "Enterprise",
              price: "$4,997",
              description: "Maximum Reddit domination",
              features: [
                "Unlimited campaign launches",
                "300 seeded mentions",
                "5,000 engagement boosts",
                "Dedicated account manager",
                "Custom AI integration",
                "24/7 support",
              ],
              highlighted: false,
            },
          ].map((plan, index) => (
            <Card
              key={index}
              className={`relative ${
                plan.highlighted
                  ? "border-primary shadow-lg shadow-primary/20 scale-105"
                  : "border-border/50"
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              <CardHeader className="pb-4">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={plan.highlighted ? "default" : "outline"}
                  onClick={() => window.open("https://shill.spp.co/order/reddit", "_blank")}
                >
                  Get Started
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Trust Signals */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="space-y-2">
              <Shield className="h-12 w-12 mx-auto text-primary" />
              <h3 className="font-semibold">Reddit Guidelines Compliant</h3>
              <p className="text-sm text-muted-foreground">
                All activity follows Reddit's community guidelines and TOS
              </p>
            </div>
            <div className="space-y-2">
              <Clock className="h-12 w-12 mx-auto text-primary" />
              <h3 className="font-semibold">Fast Setup</h3>
              <p className="text-sm text-muted-foreground">
                Launch your first campaign within 48 hours of onboarding
              </p>
            </div>
            <div className="space-y-2">
              <Zap className="h-12 w-12 mx-auto text-primary" />
              <h3 className="font-semibold">AI-Powered</h3>
              <p className="text-sm text-muted-foreground">
                Advanced algorithms ensure natural, high-converting engagement
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Final CTA */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
        <CardContent className="p-12 text-center space-y-6">
          <h2 className="text-3xl font-bold">Ready to Dominate Reddit?</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join hundreds of brands leveraging Reddit's engaged communities for explosive growth.
            Get started today with our AI-powered Reddit marketing service.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={() => window.open("https://shill.spp.co/order/reddit", "_blank")}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Get Started Now
            </Button>
            <Button size="lg" variant="outline" onClick={handleViewPricing}>
              View Pricing Plans
            </Button>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
