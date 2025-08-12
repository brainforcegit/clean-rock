"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Wand2, 
  FileText, 
  Zap,
  CheckCircle,
  Star,
  Clock,
  Sparkles,
  Copy,
  PenTool
} from "lucide-react";
import Link from "next/link";

export default function MarketingAssetsOverviewPage() {
  return (
    <div className="container mx-auto py-6 sm:py-8 px-2">
      {/* Hero Section */}
      <div className="text-center mb-8 sm:mb-16 mt-4 sm:mt-8">
        <div className="mb-4">
          <Badge variant="secondary" className="px-4 py-2">
            <Sparkles className="h-4 w-4 mr-2" aria-hidden="true" />
            AI-Powered Content
          </Badge>
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold mb-4 sm:mb-6 tracking-tight">
          Create marketing content in seconds
        </h1>
        <p className="text-base sm:text-xl text-muted-foreground mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
          Transform any URL into ready-to-use marketing assets
        </p>
        {/* Primary CTA */}
        <Link 
          href="/marketing-assets/generate"
          className="inline-flex items-center justify-center text-base sm:text-lg px-8 sm:px-10 py-3 sm:py-4 min-h-[48px] font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Wand2 className="h-5 w-5 mr-2" />
          Start generating content
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 mb-8 sm:mb-12 items-start">
        {/* Left Column - Features */}
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">What you can create</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="hover:shadow-md transition-shadow focus-within:ring-2 focus-within:ring-primary">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-100 rounded-lg" aria-hidden="true">
                      <Copy className="h-5 w-5 text-blue-600" />
                    </div>
                    <CardTitle className="text-lg">Social Media</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground">
                    Facebook ads, Twitter threads, LinkedIn posts
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <PenTool className="h-5 w-5 text-green-600" />
                    </div>
                    <CardTitle className="text-base">Email Copy</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Cold outreach, newsletters, follow-ups
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <FileText className="h-5 w-5 text-purple-600" />
                    </div>
                    <CardTitle className="text-base">Long-form</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    YouTube scripts, blog posts, guides
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <Sparkles className="h-5 w-5 text-orange-600" />
                    </div>
                    <CardTitle className="text-base">Marketing Assets</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Swipe files, hooks, value props
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* AI Models */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Powered by leading AI models</h3>
            <div className="flex gap-3">
              <Badge variant="secondary" className="py-2 px-4">
                GPT-4 Turbo
              </Badge>
              <Badge variant="secondary" className="py-2 px-4">
                Claude 4 Sonnet
              </Badge>
            </div>
          </div>
        </div>

        {/* Right Column - How it works */}
        <div className="lg:pl-8">
          {/* Social Proof */}
          <div className="mb-8 sm:mb-12">
            <div className="flex items-center mb-3">
              <div className="flex text-yellow-400">
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
                <Star className="w-5 h-5 fill-current" />
              </div>
              <span className="ml-2 text-sm sm:text-base text-muted-foreground">Used by 1,000+ marketers</span>
            </div>
            <p className="text-sm sm:text-base italic text-muted-foreground max-w-md">
              "This tool saves me hours every week. The content quality is incredible!"
              <br />
              - Sarah Chen, Content Manager
            </p>
          </div>

          {/* How it works section */}
          <div>
            <h2 className="text-xl sm:text-2xl font-bold mb-6">How it works</h2>
            <div className="space-y-4">
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-full">
                  <Wand2 className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">1. Add your source</h3>
                  <p className="text-xs text-muted-foreground">Paste a URL or upload a document</p>
                </div>
              </div>
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-full">
                  <FileText className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">2. Choose formats</h3>
                  <p className="text-xs text-muted-foreground">Select the types of content you need</p>
                </div>
              </div>
              <div className="flex flex-row items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-full">
                  <Zap className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">3. Generate & customize</h3>
                  <p className="text-xs text-muted-foreground">Get AI-generated content you can edit and use</p>
                </div>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-4">Key features</h3>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Brand voice consistency</p>
                  <p className="text-xs text-muted-foreground">Train the AI on your brand tone</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Multiple variations</p>
                  <p className="text-xs text-muted-foreground">Generate different versions to A/B test</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Template library</p>
                  <p className="text-xs text-muted-foreground">Save and reuse your best content</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Info Section */}
      <div className="text-center mt-8 sm:mt-12 mb-4">
        <p className="text-xs sm:text-sm text-muted-foreground flex items-center justify-center gap-1">
          <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
          Generate professional content in under 30 seconds
        </p>
      </div>
    </div>
  );
}