"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Crown, 
  DollarSign, 
  Trophy,
  Lightbulb,
  GalleryVerticalEnd,
  Wallet,
  Phone,
  Settings,
  ExternalLink,
  ArrowRight
} from "lucide-react";
import Link from "next/link";

export default function ExtraPage() {
  return (
    <div className="container mx-auto py-6 sm:py-8 px-2">
      
      <div className="text-center mb-8 sm:mb-16 mt-4 sm:mt-8">
        <div className="mb-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200">
            ✨ Extra Features
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-bold mb-3 sm:mb-4">Explore Additional Features</h1>
        <p className="text-sm sm:text-lg text-muted-foreground mb-2 max-w-2xl mx-auto px-4">
          Discover premium perks, billing options, games, and more tools to enhance your LocalRank experience.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              What's New
            </CardTitle>
            <CardDescription>
              Stay updated with the latest features and improvements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/extra/whats-new">
                View Updates
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow border-yellow-200 bg-gradient-to-br from-yellow-50 to-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-yellow-600" />
              PRO PERK
            </CardTitle>
            <CardDescription>
              Exclusive benefits for premium users
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/extra/pro-perks">
                Explore Perks
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              Billing & Upgrade
            </CardTitle>
            <CardDescription>
              Manage your subscription and billing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/extra/billing">
                Manage Billing
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow border-purple-200 bg-gradient-to-br from-purple-50 to-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-purple-600" />
              LocalRank Games
            </CardTitle>
            <CardDescription>
              Fun games and challenges for SEO enthusiasts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/extra/games">
                Play Games
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow border-green-200 bg-gradient-to-br from-green-50 to-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-green-600" />
              Earn $$
            </CardTitle>
            <CardDescription>
              Referral program and earning opportunities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/extra/earn">
                Start Earning
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-blue-600" />
              Customer Success
            </CardTitle>
            <CardDescription>
              Get help and support from our team
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/extra/customer-success">
                Get Support
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

      </div>

      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Community & Feedback</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Lightbulb className="h-5 w-5 text-orange-600" />
                Suggest a Feature
              </CardTitle>
              <CardDescription>
                Help us improve by suggesting new features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="https://localrank.featurebase.app/" target="_blank" rel="noopener noreferrer">
                  Submit Idea
                  <ExternalLink className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <GalleryVerticalEnd className="h-5 w-5 text-gray-600" />
                Changelog
              </CardTitle>
              <CardDescription>
                See what's new in recent updates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="https://localrank.so/changelog" target="_blank" rel="noopener noreferrer">
                  View Changes
                  <ExternalLink className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>

        </div>
      </div>

      <div className="text-center mt-8 mb-4">
        <p className="text-xs sm:text-sm text-muted-foreground">
          Explore all the additional features and tools available in LocalRank
        </p>
      </div>
    </div>
  );
}
