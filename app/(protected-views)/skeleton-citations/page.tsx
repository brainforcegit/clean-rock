"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { 
  MapPin, 
  Building2, 
  Globe, 
  Phone, 
  Mail, 
  Clock, 
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Sparkles,
  Shield,
  Zap,
  Target,
  BarChart3
} from "lucide-react";

export default function SkeletonCitationsPage() {
  // Create array for citation items with staggered animations
  const citationCategories = [
    { icon: Globe, label: "Search Engines", count: 45 },
    { icon: MapPin, label: "Local Directories", count: 85 },
    { icon: Building2, label: "Industry Specific", count: 75 },
    { icon: BarChart3, label: "Data Aggregators", count: 50 },
    { icon: Shield, label: "Government Sites", count: 25 },
    { icon: Target, label: "Niche Platforms", count: 70 }
  ];

  const topCitations = Array(8).fill(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6 lg:p-8">
      {/* Hero Section with Business Input */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="text-center mb-8 animate-pulse">
          <div className="inline-flex items-center gap-2 mb-4">
            <Sparkles className="h-8 w-8 text-purple-400 animate-spin" style={{ animationDuration: "3s" }} />
            <Skeleton className="h-10 w-64 bg-gradient-to-r from-purple-200 to-blue-200" />
          </div>
          <Skeleton className="h-6 w-96 mx-auto mb-2 bg-gray-200" />
          <Skeleton className="h-4 w-80 mx-auto bg-gray-200" style={{ animationDelay: "100ms" }} />
        </div>

        {/* Business Input Card */}
        <Card className="max-w-2xl mx-auto shadow-xl border-2 border-purple-100 bg-white/80 backdrop-blur">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg animate-pulse">
                  <Building2 className="h-6 w-6 text-purple-600" />
                </div>
                <Skeleton className="h-6 w-48 bg-purple-200" />
              </div>
              <Skeleton className="h-8 w-8 rounded-full bg-green-200" style={{ animationDelay: "200ms" }} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24 bg-gray-200" />
              <Skeleton className="h-12 w-full bg-gray-100 rounded-lg" style={{ animationDelay: "150ms" }} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-20 bg-gray-200" style={{ animationDelay: "200ms" }} />
                <Skeleton className="h-10 w-full bg-gray-100 rounded-lg" style={{ animationDelay: "250ms" }} />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-16 bg-gray-200" style={{ animationDelay: "300ms" }} />
                <Skeleton className="h-10 w-full bg-gray-100 rounded-lg" style={{ animationDelay: "350ms" }} />
              </div>
            </div>
            <Skeleton className="h-12 w-full bg-gradient-to-r from-purple-200 to-blue-200 rounded-lg" style={{ animationDelay: "400ms" }} />
          </CardContent>
        </Card>
      </div>

      {/* Stats Overview */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { icon: Zap, color: "from-yellow-200 to-orange-200", delay: 100 },
            { icon: TrendingUp, color: "from-green-200 to-emerald-200", delay: 200 },
            { icon: CheckCircle2, color: "from-blue-200 to-cyan-200", delay: 300 },
            { icon: Clock, color: "from-purple-200 to-pink-200", delay: 400 }
          ].map((stat, index) => (
            <Card key={index} className="border-0 shadow-lg bg-white/70 backdrop-blur">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-20 bg-gray-200" style={{ animationDelay: `${stat.delay}ms` }} />
                    <Skeleton className={`h-10 w-24 bg-gradient-to-r ${stat.color}`} style={{ animationDelay: `${stat.delay + 50}ms` }} />
                  </div>
                  <div className={`p-3 bg-gradient-to-br ${stat.color} rounded-xl animate-pulse`} style={{ animationDelay: `${stat.delay}ms` }}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Citation Categories */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg animate-pulse">
            <Target className="h-6 w-6 text-blue-600" />
          </div>
          <Skeleton className="h-7 w-48 bg-blue-200" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {citationCategories.map((category, index) => (
            <Card key={index} className="group hover:shadow-xl transition-all duration-300 border-2 border-gray-100 bg-white/60 backdrop-blur">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl animate-pulse group-hover:scale-110 transition-transform`} style={{ animationDelay: `${index * 100}ms` }}>
                      <category.icon className="h-6 w-6 text-purple-600" />
                    </div>
                    <Skeleton className="h-5 w-32 bg-gray-200" style={{ animationDelay: `${index * 100 + 50}ms` }} />
                  </div>
                  <Skeleton className="h-8 w-12 bg-purple-200 rounded-full" style={{ animationDelay: `${index * 100 + 100}ms` }} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-3 w-20 bg-gray-200" style={{ animationDelay: `${index * 100 + 150}ms` }} />
                    <Skeleton className="h-3 w-16 bg-green-200" style={{ animationDelay: `${index * 100 + 200}ms` }} />
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-purple-400 to-blue-400 animate-pulse rounded-full"
                      style={{ 
                        width: `${category.count}%`,
                        animationDelay: `${index * 100 + 250}ms`
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Top Citations Preview */}
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg animate-pulse">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <Skeleton className="h-7 w-40 bg-green-200" />
          </div>
          <Skeleton className="h-10 w-32 bg-blue-200 rounded-lg" style={{ animationDelay: "300ms" }} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topCitations.map((_, index) => (
            <Card key={index} className="border-l-4 border-l-purple-400 hover:shadow-lg transition-shadow bg-white/70 backdrop-blur">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <Skeleton className="h-12 w-12 rounded-lg bg-gradient-to-br from-purple-200 to-blue-200" style={{ animationDelay: `${index * 75}ms` }} />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-40 bg-gray-200" style={{ animationDelay: `${index * 75 + 25}ms` }} />
                      <Skeleton className="h-3 w-32 bg-gray-200" style={{ animationDelay: `${index * 75 + 50}ms` }} />
                      <div className="flex items-center gap-2 mt-2">
                        <Skeleton className="h-6 w-16 bg-green-200 rounded-full" style={{ animationDelay: `${index * 75 + 75}ms` }} />
                        <Skeleton className="h-6 w-20 bg-blue-200 rounded-full" style={{ animationDelay: `${index * 75 + 100}ms` }} />
                      </div>
                    </div>
                  </div>
                  <Skeleton className="h-8 w-8 rounded-full bg-gray-200" style={{ animationDelay: `${index * 75 + 125}ms` }} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-8 right-8 animate-bounce" style={{ animationDuration: "2s" }}>
        <div className="p-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full shadow-2xl animate-pulse">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );
}