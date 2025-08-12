'use client'

import { useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, Calendar, Mail, Zap, CheckCircle, ArrowRight, Search, Shield, Sparkles, HeadphonesIcon, RefreshCw, Award, ChevronDown } from 'lucide-react'
import { useAnalytics } from '@/hooks/use-analytics'

export default function DFYPage() {
  const analytics = useAnalytics()

  useEffect(() => {
    analytics.track('dfy_page_viewed', {
      timestamp: new Date().toISOString(),
    })
  }, [analytics])

  const handleGetStarted = () => {
    analytics.track('dfy_cta_clicked', {
      timestamp: new Date().toISOString(),
    })

    // Open Crisp chat with message
    if (typeof window !== 'undefined' && (window as any).$crisp) {
      try {
        (window as any).$crisp.push(["do", "chat:open"])
        (window as any).$crisp.push(["do", "message:send", ["text", "I am interested in DFY agency"]])
      } catch (error) {
        console.error('Failed to open Crisp chat:', error)
      }
    }
  }

  return (
    <div className="container mx-auto py-4 px-2 max-w-6xl">
      {/* Hero Section - Reduced spacing */}
      <div className="text-center mb-4">
        <Badge className="mb-2 bg-blue-100 text-blue-800 border-blue-200 text-xs">
          Done-For-You Service
        </Badge>
        <h1 className="text-xl sm:text-2xl font-bold mb-2">
          We handle everything
        </h1>
        <p className="text-sm text-muted-foreground mb-3 max-w-2xl mx-auto">
          Get 12 positive leads booked for your agency
        </p>
      </div>

      {/* Main Content Card - Compact */}
      <Card className="border-2 mb-6">
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
            {/* Left Column - What You Get */}
            <div>
              <h2 className="text-base sm:text-lg font-bold mb-3">What you get</h2>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">12 positive leads</p>
                    <p className="text-xs text-muted-foreground">Decision-makers only</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Complete cold email campaigns</p>
                    <p className="text-xs text-muted-foreground">We write and send everything</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Calendar booking handled</p>
                    <p className="text-xs text-muted-foreground">Meetings scheduled automatically</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">100% money-back guarantee</p>
                    <p className="text-xs text-muted-foreground">No positive leads, no payment</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - How it works */}
            <div>
              <h2 className="text-base sm:text-lg font-bold mb-3">How it works</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 rounded-full">
                    <Users className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">1. Tell us your ideal client</p>
                    <p className="text-xs text-muted-foreground">Quick strategy call</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 rounded-full">
                    <Mail className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">2. We handle outreach</p>
                    <p className="text-xs text-muted-foreground">Cold emails sent daily</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 rounded-full">
                    <Calendar className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">3. Meetings appear on calendar</p>
                    <p className="text-xs text-muted-foreground">Just show up and close</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing - Bottom section */}
          <div className="bg-gray-50 rounded-lg p-4 text-center mt-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-left">
                <p className="text-2xl font-bold text-gray-900">$1,500/mo</p>
                <p className="text-xs text-muted-foreground">12 positive leads • No contracts</p>
                <p className="text-xs text-muted-foreground mt-1">$125 per call • Get less? We refund the difference • Get more? No extra charge</p>
              </div>
              <Button 
                onClick={handleGetStarted}
                className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto"
                size="sm"
              >
                Get Started Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Capabilities */}
      <h2 className="text-lg font-bold mb-4">What our system does</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Card className="border">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Search className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-sm mb-1">Targeted Research</h3>
                <p className="text-xs text-muted-foreground">
                  We find businesses matching your exact criteria
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Shield className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium text-sm mb-1">Email Verification</h3>
                <p className="text-xs text-muted-foreground">
                  All addresses verified to avoid bounces
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Sparkles className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-medium text-sm mb-1">AI Personalization</h3>
                <p className="text-xs text-muted-foreground">
                  Every message customized to the recipient
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Mail className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <h3 className="font-medium text-sm mb-1">Multi-Channel Outreach</h3>
                <p className="text-xs text-muted-foreground">
                  Email sequences with optimal timing
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <RefreshCw className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-medium text-sm mb-1">Follow-up Automation</h3>
                <p className="text-xs text-muted-foreground">
                  Persistent but respectful follow-ups
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <Calendar className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-medium text-sm mb-1">Calendar Integration</h3>
                <p className="text-xs text-muted-foreground">
                  Meetings booked directly on your calendar
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alternative Pricing Note */}
      <Card className="border-2 border-dashed border-gray-300 mb-8">
        <CardContent className="p-4 text-center">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-gray-900">Alternative pricing:</span> Need more than 12 positive leads? 
            Ask about our $2,500/mo plan for 20 guaranteed positive leads
          </p>
        </CardContent>
      </Card>

      {/* FAQ Section */}
      <div className="mb-8">
        <h2 className="text-lg font-bold mb-4">Frequently Asked Questions</h2>
        <div className="space-y-3">
          <details className="group">
            <summary className="flex justify-between items-center cursor-pointer list-none p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="font-medium text-sm">What counts as a "positive lead"?</span>
              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-4 text-sm text-muted-foreground">
              A positive lead is a decision-maker who shows genuine interest in your services during the call. They must be from your target market and have the authority to make purchasing decisions.
            </div>
          </details>

          <details className="group">
            <summary className="flex justify-between items-center cursor-pointer list-none p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="font-medium text-sm">How long does it take to get 12 leads?</span>
              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-4 text-sm text-muted-foreground">
              Typically within 12-15 days. We start outreach within 48 hours of our strategy call and begin booking meetings in the first week.
            </div>
          </details>

          <details className="group">
            <summary className="flex justify-between items-center cursor-pointer list-none p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="font-medium text-sm">What if I don't get 12 positive leads?</span>
              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-4 text-sm text-muted-foreground">
              We offer a full refund for the difference. If you only get 8 positive leads, we refund you for 4 leads (4 × $125 = $500).
            </div>
          </details>

          <details className="group">
            <summary className="flex justify-between items-center cursor-pointer list-none p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="font-medium text-sm">Can I pause or cancel anytime?</span>
              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-4 text-sm text-muted-foreground">
              Yes! There are no contracts. You can pause or cancel your service at any time with 7 days notice.
            </div>
          </details>

          <details className="group">
            <summary className="flex justify-between items-center cursor-pointer list-none p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="font-medium text-sm">What industries do you work with?</span>
              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-4 text-sm text-muted-foreground">
              We work with B2B agencies and service businesses across all industries. Our system adapts to your specific target market and ideal client profile.
            </div>
          </details>

          <details className="group">
            <summary className="flex justify-between items-center cursor-pointer list-none p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="font-medium text-sm">Do you handle the sales calls?</span>
              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-4 text-sm text-muted-foreground">
              No, we book the meetings and you handle the calls. This ensures prospects speak directly with someone who deeply understands your services.
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}