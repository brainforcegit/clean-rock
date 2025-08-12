"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, Users, Gift, Video, Sparkles, Trophy, Zap } from "lucide-react"
import Link from "next/link"

export default function AcademyPage() {
  return (
    <div className="w-full bg-gradient-to-b from-gray-50 to-white h-screen overflow-hidden">
      <div className="container mx-auto px-4 py-4 max-w-6xl h-full">
        <div className="grid lg:grid-cols-2 gap-6 items-center h-full">
          {/* Left Section */}
          <div className="space-y-4">
            {/* Header */}
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold mb-3 leading-tight text-gray-900">
                Land Your First<br />
                <span className="text-orange-500">SEO Client</span><br />
                in 90 Days
              </h1>
              <p className="text-lg text-gray-600 mb-3">
                Transform SEO skills into profitable business
              </p>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-green-800 flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  No Prior Experience Needed
                </p>
                <p className="text-xs text-green-700 mt-1">
                  Learn SEO strategies that actually work today.
                </p>
              </div>
            </div>

            {/* CTA Button */}
            <div className="flex flex-wrap items-center gap-4">
              <Link 
                href="https://localrank.so/academy/" 
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-4 text-base">
                  Join Academy Now →
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Section - Benefits Grid */}
          <div className="grid gap-4">
            {/* No Experience Card */}
            <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
              <CardContent className="flex items-center gap-3 p-3">
                <Users className="h-4 w-4 text-purple-600" />
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Modern SEO That Works</p>
                  <p className="text-xs text-gray-700">Cutting-edge strategies beginners can implement today.</p>
                </div>
              </CardContent>
            </Card>

            {/* Combined Benefits */}
            <Card className="hover:shadow-md transition-all duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-orange-500">What You Get</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2">
                  <Zap className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Real SEO Strategies That Work</p>
                    <p className="text-xs text-gray-600">No outdated tactics - only proven methods</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">15 Exclusive Videos & Guides</p>
                    <p className="text-xs text-gray-600">Master Google Maps ranking strategies</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Live Coaching Calls</p>
                    <p className="text-xs text-gray-600">Get direct feedback from Jacky</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Gift className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Daily Q&A + Custom Looms</p>
                    <p className="text-xs text-gray-600">Personalized video feedback</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Video className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Weekly Live Hotseats</p>
                    <p className="text-xs text-gray-600">Real-time problem solving</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Guarantee Badge */}
            <Card className="relative">
              <CardContent className="flex items-center gap-3 p-3">
                <Trophy className="h-4 w-4 text-yellow-500" />
                <div>
                  <p className="font-semibold text-gray-900 text-sm">90-Day Guarantee</p>
                  <p className="text-xs text-gray-600">Get your first client or full refund</p>
                </div>
              </CardContent>
              {/* Red circle annotation */}
              <div className="absolute -inset-2 border-2 border-red-500 rounded-2xl pointer-events-none" style={{borderStyle: 'dashed'}}></div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}