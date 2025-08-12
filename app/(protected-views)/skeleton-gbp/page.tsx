"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { 
  Newspaper, 
  MessageSquareText, 
  Building2, 
  MapPin, 
  Star, 
  TrendingUp,
  Users,
  Calendar,
  Shield,
  Zap,
  Globe,
  Settings,
  ChevronRight,
  Sparkles
} from "lucide-react";

export default function SkeletonGBPPage() {
  // Animation variants
  const shimmerAnimation = "bg-gradient-to-r from-transparent via-white/20 to-transparent bg-[length:200%_100%] animate-shimmer";
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4 md:p-6 lg:p-8">
      {/* Enhanced Header with Floating Elements */}
      <div className="relative max-w-7xl mx-auto mb-8">
        {/* Floating decorative elements */}
        <div className="absolute -top-4 -left-4 w-20 h-20 bg-blue-200 rounded-full blur-xl animate-pulse opacity-40" />
        <div className="absolute -top-4 -right-4 w-32 h-32 bg-purple-200 rounded-full blur-2xl animate-pulse opacity-30" style={{ animationDelay: "1s" }} />
        
        <div className="relative text-center space-y-4 py-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl animate-bounce" style={{ animationDuration: "2s" }}>
              <Building2 className="h-8 w-8 text-blue-600" />
            </div>
            <Skeleton className={`h-10 w-72 bg-gradient-to-r from-blue-200 to-purple-200 ${shimmerAnimation}`} />
          </div>
          <Skeleton className="h-5 w-96 mx-auto bg-gray-200" style={{ animationDelay: "100ms" }} />
          <div className="flex gap-3 justify-center mt-6">
            <Skeleton className="h-12 w-40 bg-gradient-to-r from-blue-200 to-cyan-200 rounded-lg" style={{ animationDelay: "200ms" }} />
            <Skeleton className="h-12 w-36 bg-gradient-to-r from-purple-200 to-pink-200 rounded-lg" style={{ animationDelay: "300ms" }} />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { icon: Star, gradient: "from-yellow-200 to-orange-200", value: "4.8", label: "Avg Rating" },
            { icon: TrendingUp, gradient: "from-green-200 to-emerald-200", value: "32%", label: "Growth" },
            { icon: Users, gradient: "from-blue-200 to-cyan-200", value: "1.2K", label: "Reviews" },
            { icon: Zap, gradient: "from-purple-200 to-pink-200", value: "98%", label: "Verified" }
          ].map((stat, index) => (
            <Card key={index} className="border-0 shadow-lg overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-10 group-hover:opacity-20 transition-opacity`} />
              <CardContent className="relative p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-16" style={{ animationDelay: `${index * 100}ms` }} />
                    <Skeleton className="h-4 w-20 bg-gray-200" style={{ animationDelay: `${index * 100 + 50}ms` }} />
                  </div>
                  <div className={`p-3 bg-gradient-to-br ${stat.gradient} rounded-xl animate-pulse`} style={{ animationDelay: `${index * 100}ms` }}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Main Content with Enhanced Cards */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connected Accounts */}
        <Card className="shadow-xl border-0 overflow-hidden bg-white/80 backdrop-blur">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-purple-50 opacity-50" />
          <CardHeader className="relative border-b bg-white/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg animate-pulse">
                  <Globe className="h-6 w-6 text-blue-600" />
                </div>
                <Skeleton className="h-7 w-48 bg-blue-200" />
              </div>
              <Skeleton className="h-10 w-28 bg-blue-200 rounded-lg" style={{ animationDelay: "200ms" }} />
            </div>
            <Skeleton className="h-4 w-80 mt-2 bg-gray-200" style={{ animationDelay: "150ms" }} />
          </CardHeader>
          <CardContent className="relative p-6 space-y-4">
            {[...Array(3)].map((_, i) => (
              <div 
                key={i} 
                className="group border-2 border-gray-100 hover:border-blue-200 rounded-xl p-5 transition-all duration-300 hover:shadow-lg bg-white/70"
                style={{ animationDelay: `${i * 150}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <Skeleton className="h-14 w-14 rounded-full bg-gradient-to-br from-blue-200 to-purple-200" />
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-36" />
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-3 w-3 rounded-full bg-green-200" />
                        <Skeleton className="h-3 w-24 bg-blue-200" />
                      </div>
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, starIndex) => (
                          <Star key={starIndex} className="w-3 h-3 text-yellow-300 fill-yellow-300 animate-pulse" style={{ animationDelay: `${starIndex * 50}ms` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-9 w-9 rounded-lg bg-gray-200" />
                    <Skeleton className="h-9 w-20 rounded-lg bg-blue-200" />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Locations */}
        <Card className="shadow-xl border-0 overflow-hidden bg-white/80 backdrop-blur">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-pink-50 opacity-50" />
          <CardHeader className="relative border-b bg-white/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg animate-pulse">
                  <MapPin className="h-6 w-6 text-purple-600" />
                </div>
                <Skeleton className="h-7 w-32 bg-purple-200" />
              </div>
              <Skeleton className="h-10 w-32 bg-purple-200 rounded-lg" style={{ animationDelay: "200ms" }} />
            </div>
            <Skeleton className="h-4 w-72 mt-2 bg-gray-200" style={{ animationDelay: "150ms" }} />
          </CardHeader>
          <CardContent className="relative p-6 space-y-4">
            {[...Array(2)].map((_, i) => (
              <div 
                key={i} 
                className="group border-2 border-gray-100 hover:border-purple-200 rounded-xl p-5 transition-all duration-300 hover:shadow-lg bg-white/70"
                style={{ animationDelay: `${(i + 3) * 150}ms` }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-44" />
                    <Skeleton className="h-7 w-20 bg-green-200 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-full bg-gray-200" />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg">
                      <Calendar className="w-4 h-4 text-blue-500" />
                      <Skeleton className="h-3 w-20 bg-blue-200" />
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-purple-50 rounded-lg">
                      <Shield className="w-4 h-4 text-purple-500" />
                      <Skeleton className="h-3 w-24 bg-purple-200" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-8 rounded-lg bg-gray-200" />
                    <Skeleton className="h-8 w-8 rounded-lg bg-gray-200" />
                    <Skeleton className="h-8 flex-1 rounded-lg bg-blue-200" />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      
      {/* Enhanced What's Next Section */}
      <div className="max-w-7xl mx-auto mt-8">
        <Card className="shadow-xl border-0 overflow-hidden bg-gradient-to-r from-blue-50 to-purple-50">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg animate-pulse">
                <Sparkles className="h-6 w-6 text-yellow-600" />
              </div>
              <Skeleton className="h-7 w-36 bg-yellow-200" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { icon: Newspaper, color: "blue", title: "Create Posts", desc: "Share updates and engage with customers" },
                { icon: MessageSquareText, color: "purple", title: "Respond to Reviews", desc: "Build trust by responding to customer feedback" }
              ].map((item, index) => (
                <div key={index} className="group p-5 border-2 border-gray-200 hover:border-blue-300 rounded-xl transition-all duration-300 hover:shadow-lg bg-white/80">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 bg-${item.color}-100 rounded-xl group-hover:scale-110 transition-transform`}>
                      <item.icon className={`h-6 w-6 text-${item.color}-600`} />
                    </div>
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-36" style={{ animationDelay: `${index * 100}ms` }} />
                      <Skeleton className={`h-4 w-full bg-${item.color}-100`} style={{ animationDelay: `${index * 100 + 50}ms` }} />
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-8 right-8 animate-bounce" style={{ animationDuration: "2s" }}>
        <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full shadow-2xl group hover:scale-110 transition-transform cursor-pointer">
          <Settings className="h-6 w-6 text-white group-hover:rotate-180 transition-transform duration-500" />
        </div>
      </div>

      {/* CSS for shimmer animation */}
      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .animate-shimmer {
          animation: shimmer 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}