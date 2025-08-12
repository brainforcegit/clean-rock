"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { 
  Eye, 
  Plus, 
  Users, 
  ChevronDown, 
  AlertCircle, 
  Mail,
  Phone,
  MapPin,
  Globe,
  Building2,
  Sparkles,
  TrendingUp,
  Target,
  Filter,
  Search,
  Download,
  CreditCard,
  Zap,
  CheckCircle
} from "lucide-react";

export default function SkeletonLeadsPage() {
  const industries = ["Technology", "Healthcare", "Finance", "Retail", "Manufacturing", "Real Estate"];
  const leadRows = Array(8).fill(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-3 sm:p-4 md:p-6">
      {/* Enhanced Header with Gradient Background */}
      <div className="relative mb-6">
        {/* Floating orbs */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-200 rounded-full blur-3xl animate-pulse opacity-30" />
        <div className="absolute -bottom-10 -left-10 w-60 h-60 bg-purple-200 rounded-full blur-3xl animate-pulse opacity-20" style={{ animationDelay: "1.5s" }} />
        
        <div className="relative space-y-4">
          {/* Title and Actions Row */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg animate-bounce" style={{ animationDuration: "2s" }}>
                  <Target className="h-8 w-8 text-blue-600" />
                </div>
                <Skeleton className="h-10 w-40 bg-gradient-to-r from-blue-200 to-indigo-200" />
              </div>
              <Skeleton className="h-5 w-96 bg-gray-200" style={{ animationDelay: "100ms" }} />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {[
                { icon: Eye, color: "from-green-100 to-emerald-100", delay: 150 },
                { icon: Users, color: "from-purple-100 to-pink-100", delay: 250 },
                { icon: CreditCard, color: "from-yellow-100 to-orange-100", delay: 350 }
              ].map((item, index) => (
                <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-shadow duration-300">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 bg-gradient-to-br ${item.color} rounded-md`}>
                        <item.icon className="h-4 w-4 text-gray-700" />
                      </div>
                      <Skeleton className="h-4 w-20" style={{ animationDelay: `${item.delay}ms` }} />
                      {index === 2 && <ChevronDown className="h-3.5 w-3.5 text-gray-400 ml-1" />}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Credit Alert Banner */}
      <div className="mb-6">
        <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-r from-amber-50 to-orange-50">
          <CardContent className="p-0">
            <div className="p-4 border-l-4 border-amber-400">
              <div className="flex gap-3">
                <div className="p-2 bg-amber-100 rounded-lg animate-pulse">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-5 w-48 mb-2" />
                  <Skeleton className="h-4 w-full max-w-xl mb-3 bg-amber-100" />
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Skeleton className="h-10 w-36 bg-gradient-to-r from-amber-200 to-orange-200 rounded-lg" style={{ animationDelay: "200ms" }} />
                    <Skeleton className="h-10 w-40 bg-gradient-to-r from-blue-200 to-indigo-200 rounded-lg" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main content with enhanced responsive layout */}
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-[calc(100vh-16rem)]">
        {/* Enhanced Filters Section */}
        <div className="w-full lg:w-1/4 lg:min-w-[300px]">
          <Card className="shadow-xl border-0 overflow-hidden bg-white/90 backdrop-blur">
            <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg animate-pulse">
                  <Filter className="h-5 w-5 text-blue-600" />
                </div>
                <Skeleton className="h-6 w-32 bg-blue-200" />
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Location Filter with Icon */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <Skeleton className="h-11 w-full bg-gray-100 rounded-lg" style={{ animationDelay: "100ms" }} />
              </div>

              {/* Country Filter with Icon */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="h-4 w-4 text-gray-400" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-11 w-full bg-gray-100 rounded-lg" style={{ animationDelay: "150ms" }} />
              </div>

              {/* Industries Filter with Badges */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="h-4 w-4 text-gray-400" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-11 w-full bg-gray-100 rounded-lg mb-3" style={{ animationDelay: "200ms" }} />
                <div className="flex flex-wrap gap-2">
                  {industries.slice(0, 4).map((_, i) => (
                    <Skeleton 
                      key={i} 
                      className="h-7 w-20 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full" 
                      style={{ animationDelay: `${250 + i * 50}ms` }}
                    />
                  ))}
                </div>
              </div>

              {/* Contact Info with Enhanced Icons */}
              <div>
                <Skeleton className="h-4 w-36 mb-3" />
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                    <Mail className="h-4 w-4 text-blue-500" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                    <Phone className="h-4 w-4 text-green-500" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </div>
              </div>

              {/* Quantity with Number Input */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-gray-400" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-11 w-full bg-gray-100 rounded-lg" style={{ animationDelay: "350ms" }} />
              </div>

              {/* Test Mode Toggle */}
              <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                <Skeleton className="h-5 w-10 rounded-full bg-purple-200" />
                <Skeleton className="h-4 w-28" />
              </div>

              {/* Enhanced Search Button */}
              <Skeleton className="h-14 w-full bg-gradient-to-r from-blue-200 to-indigo-200 rounded-lg" style={{ animationDelay: "400ms" }} />
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Results Section */}
        <div className="hidden lg:block lg:w-3/4 xl:w-2/3 flex-1 min-h-0">
          <Card className="shadow-xl border-0 overflow-hidden bg-white/90 backdrop-blur h-full">
            {/* Results Header with Stats */}
            <CardHeader className="border-b bg-gradient-to-r from-indigo-50 to-purple-50">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 rounded-lg animate-pulse">
                    <Search className="h-5 w-5 text-indigo-600" />
                  </div>
                  <Skeleton className="h-7 w-36 bg-indigo-200" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-24 bg-gray-200 rounded-lg" />
                  <Skeleton className="h-9 w-28 bg-gradient-to-r from-green-200 to-emerald-200 rounded-lg" />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <Skeleton className="h-4 w-32 bg-blue-200" />
                <Skeleton className="h-4 w-28 bg-green-200" />
                <Skeleton className="h-4 w-36 bg-purple-200" />
              </div>
            </CardHeader>

            {/* Enhanced Table Header */}
            <div className="p-4 border-b bg-gradient-to-r from-gray-50 to-gray-100">
              <div className="grid grid-cols-5 gap-4 text-sm">
                {["Name", "Location", "Industry", "Contact", "Actions"].map((header, index) => (
                  <Skeleton key={header} className="h-4 w-20" style={{ animationDelay: `${index * 50}ms` }} />
                ))}
              </div>
            </div>

            {/* Enhanced Table Rows */}
            <div className="divide-y overflow-auto">
              {leadRows.map((_, i) => (
                <div 
                  key={i} 
                  className="p-4 hover:bg-blue-50/50 transition-colors duration-200"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="grid grid-cols-5 gap-4 items-center">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Skeleton className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-200 to-indigo-200" />
                        {i % 3 === 0 && (
                          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-20 bg-blue-100" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24 bg-gray-200" />
                    </div>
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-28 bg-purple-100" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-6 w-6 rounded bg-blue-200" />
                      <Skeleton className="h-6 w-6 rounded bg-green-200" />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton className="h-8 w-8 rounded-lg bg-gray-200" />
                      <Skeleton className="h-8 w-8 rounded-lg bg-blue-200" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Enhanced Pagination */}
            <div className="p-4 border-t bg-gray-50">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-40" />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-9 w-24 rounded-lg" />
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-9 w-9 rounded-lg" style={{ animationDelay: `${i * 50}ms` }} />
                  ))}
                  <Skeleton className="h-9 w-24 rounded-lg" />
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Floating Stats Cards */}
      <div className="fixed bottom-8 right-8 hidden xl:block">
        <div className="space-y-3">
          {[
            { icon: Zap, color: "from-yellow-400 to-orange-400" },
            { icon: CheckCircle, color: "from-green-400 to-emerald-400" }
          ].map((stat, index) => (
            <div 
              key={index}
              className="p-3 bg-gradient-to-r shadow-2xl rounded-full animate-bounce"
              style={{ animationDelay: `${index * 0.5}s`, animationDuration: "3s" }}
            >
              <div className={`p-2 bg-gradient-to-r ${stat.color} rounded-full`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shimmer animation styles */}
      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}