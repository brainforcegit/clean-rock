"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, 
  TrendingUp, 
  Target, 
  Calendar, 
  Search, 
  AlertCircle, 
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Trophy,
  Clock,
  Globe,
  Sparkles,
  ChartLine,
  Zap,
  Shield,
  Award
} from "lucide-react";

export default function SkeletonRankTrackerPage() {
  const historicalScans = Array(5).fill(null);
  const keywordPerformance = Array(6).fill(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-6">
      {/* Enhanced Main Card with Glassmorphism */}
      <Card className="shadow-2xl border-0 overflow-hidden bg-white/80 backdrop-blur">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-purple-50 opacity-30" />
        
        <CardHeader className="relative border-b bg-white/50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <div className="p-3 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl animate-bounce" style={{ animationDuration: "3s" }}>
                  <ChartLine className="h-6 w-6 text-blue-600" />
                </div>
                <span>Rank Tracker</span>
                <Skeleton className="h-5 w-32 bg-gradient-to-r from-green-200 to-emerald-200 rounded-full" />
              </CardTitle>
              <CardDescription className="mt-3">
                <Skeleton className="h-4 w-96 mb-2" />
                <div className="flex items-center gap-2 mt-2">
                  <div className="p-1 bg-amber-100 rounded animate-pulse">
                    <AlertCircle className="h-3 w-3 text-amber-600" />
                  </div>
                  <Skeleton className="h-3 w-full max-w-xl bg-amber-100" />
                </div>
              </CardDescription>
            </div>
            <Skeleton className="h-12 w-36 bg-gradient-to-r from-blue-200 to-indigo-200 rounded-lg" style={{ animationDelay: "200ms" }} />
          </div>
        </CardHeader>

        <CardContent className="relative p-6">
          <div className="space-y-6">
            {/* Enhanced Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { icon: TrendingUp, gradient: "from-green-100 to-emerald-100", iconColor: "text-green-600", value: "23.4", label: "Average Position" },
                { icon: Target, gradient: "from-blue-100 to-cyan-100", iconColor: "text-blue-600", value: "156", label: "Keywords Tracked" },
                { icon: Trophy, gradient: "from-yellow-100 to-orange-100", iconColor: "text-yellow-600", value: "42", label: "Top 10 Rankings" },
                { icon: Clock, gradient: "from-purple-100 to-pink-100", iconColor: "text-purple-600", value: "2h", label: "Last Updated" }
              ].map((stat, index) => (
                <Card key={index} className="border-0 shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 group">
                  <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-20 group-hover:opacity-30 transition-opacity`} />
                  <CardContent className="relative p-5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-24 text-xs" style={{ animationDelay: `${index * 100}ms` }} />
                        <Skeleton className="h-10 w-16" style={{ animationDelay: `${index * 100 + 50}ms` }} />
                      </div>
                      <div className={`p-3 bg-gradient-to-br ${stat.gradient} rounded-xl group-hover:scale-110 transition-transform`}>
                        <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {/* Enhanced Historical Scans Section */}
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-indigo-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg animate-pulse">
                      <Calendar className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <Skeleton className="h-6 w-48 mb-2" />
                      <Skeleton className="h-4 w-80 bg-blue-100" />
                    </div>
                  </div>
                  <Skeleton className="h-9 w-28 bg-blue-200 rounded-lg" />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {historicalScans.map((_, index) => (
                    <div 
                      key={index} 
                      className="p-5 hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-indigo-50/50 transition-colors duration-200 border-l-4 border-l-transparent hover:border-l-blue-400"
                      style={{ animationDelay: `${index * 120}ms` }}
                    >
                      <div className="flex items-center justify-between">
                        {/* Left: Enhanced Keywords and Rank Display */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-4 mb-3">
                            {/* Rank Badge */}
                            <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-indigo-50">
                              <CardContent className="p-3">
                                <div className="flex items-center gap-2">
                                  <Skeleton className="h-10 w-14" />
                                  <div className="flex flex-col">
                                    <Skeleton className="h-3 w-8" />
                                    {index % 2 === 0 ? 
                                      <ArrowUp className="h-3 w-3 text-green-500 mt-1" /> : 
                                      <ArrowDown className="h-3 w-3 text-red-500 mt-1" />
                                    }
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                            
                            {/* Keywords with enhanced badges */}
                            <div className="flex-1">
                              <div className="flex flex-wrap gap-2 mb-2">
                                {[...Array(3)].map((_, idx) => (
                                  <Skeleton 
                                    key={idx} 
                                    className="h-7 w-24 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full" 
                                    style={{ animationDelay: `${(index * 3 + idx) * 50}ms` }}
                                  />
                                ))}
                                {index === 0 && <Skeleton className="h-7 w-12 bg-purple-200 rounded-full" />}
                              </div>
                              <div className="flex items-center gap-3 text-sm">
                                <div className="flex items-center gap-1">
                                  <Globe className="h-3 w-3 text-gray-400" />
                                  <Skeleton className="h-4 w-24" />
                                </div>
                                <div className="flex items-center gap-1">
                                  <Shield className="h-3 w-3 text-gray-400" />
                                  <Skeleton className="h-4 w-20" />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Right: Enhanced Date and Actions */}
                        <div className="flex items-center gap-4 ml-4">
                          <div className="text-right">
                            <Skeleton className="h-5 w-24 mb-1" />
                            <Skeleton className="h-3 w-16" />
                          </div>
                          <div className="flex gap-2">
                            <Skeleton className="h-9 w-9 rounded-lg bg-gray-200" />
                            <Skeleton className="h-9 w-9 rounded-lg bg-blue-200" />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Enhanced Load More Section */}
                <div className="p-6 text-center border-t bg-gradient-to-r from-gray-50 to-gray-100">
                  <Skeleton className="h-5 w-56 mb-3 mx-auto" />
                  <Skeleton className="h-10 w-36 mx-auto bg-gradient-to-r from-blue-200 to-indigo-200 rounded-lg" />
                </div>
              </CardContent>
            </Card>
            
            {/* Enhanced Keyword Performance Section */}
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardHeader className="border-b bg-gradient-to-r from-purple-50 to-pink-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg animate-pulse">
                      <Award className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <Skeleton className="h-6 w-56 mb-2" />
                      <Skeleton className="h-4 w-96 bg-purple-100" />
                    </div>
                  </div>
                  <Skeleton className="h-9 w-32 bg-purple-200 rounded-lg" />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {keywordPerformance.map((_, index) => (
                    <div 
                      key={index} 
                      className="p-5 flex justify-between items-center hover:bg-gradient-to-r hover:from-purple-50/50 hover:to-pink-50/50 transition-colors duration-200"
                      style={{ animationDelay: `${(index + 5) * 100}ms` }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <Skeleton className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-200 to-pink-200" />
                          <div className="absolute -bottom-1 -right-1">
                            {index < 3 && <Trophy className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                          </div>
                        </div>
                        <div>
                          <Skeleton className="h-5 w-48 mb-2" />
                          <div className="flex items-center gap-4">
                            <Skeleton className="h-3 w-32" />
                            <Skeleton className="h-3 w-24 bg-green-200" />
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <Skeleton className="h-6 w-12 mb-1" />
                          <div className="flex items-center gap-1 justify-end">
                            {index % 3 === 0 ? 
                              <ArrowUp className="h-3 w-3 text-green-500" /> : 
                              <ArrowDown className="h-3 w-3 text-red-500" />
                            }
                            <Skeleton className="h-3 w-8" />
                          </div>
                        </div>
                        <Skeleton className="h-8 w-8 rounded-lg bg-blue-200" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-8 right-8 flex flex-col gap-3">
        <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full shadow-2xl animate-bounce group hover:scale-110 transition-transform cursor-pointer" style={{ animationDuration: "3s" }}>
          <Search className="h-6 w-6 text-white group-hover:rotate-12 transition-transform" />
        </div>
        <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full shadow-2xl animate-pulse group hover:scale-110 transition-transform cursor-pointer">
          <Zap className="h-5 w-5 text-white" />
        </div>
      </div>

      {/* Background Decorations */}
      <div className="fixed top-20 right-20 w-72 h-72 bg-blue-200 rounded-full blur-3xl opacity-20 animate-pulse" />
      <div className="fixed bottom-20 left-20 w-96 h-96 bg-purple-200 rounded-full blur-3xl opacity-15 animate-pulse" style={{ animationDelay: "2s" }} />
    </div>
  );
}