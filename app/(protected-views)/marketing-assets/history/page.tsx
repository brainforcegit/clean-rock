"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/auth-context";
import { 
  Search, 
  Filter, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Loader2,
  FileText,
  ChevronRight,
  Clock,
  Brain,
  Sparkles
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";

export default function HistoryPage() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modelFilter, setModelFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("all");

  const jobs = useQuery(
    api.jobs.getJobsByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "done":
        return (
          <Badge className="bg-green-50 text-green-600 hover:bg-green-50">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      case "processing":
      case "queued":
        return (
          <Badge variant="secondary" className="bg-blue-50 text-blue-600 hover:bg-blue-50">
            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getModelBadge = (model: string) => {
    return model === "claude-4-sonnet" ? (
      <Badge variant="secondary" className="text-xs">
        <Sparkles className="w-3 h-3 mr-1" />
        Claude 4
      </Badge>
    ) : (
      <Badge variant="secondary" className="text-xs">
        <Brain className="w-3 h-3 mr-1" />
        GPT-4
      </Badge>
    );
  };

  const filterJobs = (jobs: any[] | undefined) => {
    if (!jobs) return [];

    let filtered = [...jobs];

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(job => job.status === statusFilter);
    }

    // Model filter
    if (modelFilter !== "all") {
      filtered = filtered.filter(job => (job.model || "gpt-4") === modelFilter);
    }

    // Date range filter
    if (dateRange !== "all") {
      const now = Date.now();
      const ranges: Record<string, number> = {
        today: 24 * 60 * 60 * 1000,
        week: 7 * 24 * 60 * 60 * 1000,
        month: 30 * 24 * 60 * 60 * 1000,
      };
      
      if (ranges[dateRange]) {
        filtered = filtered.filter(job => now - job.createdAt < ranges[dateRange]);
      }
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(job => {
        const source = job.source || {};
        return (
          source.url?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          source.metadata?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.formats.some((f: string) => f.toLowerCase().includes(searchTerm.toLowerCase()))
        );
      });
    }

    return filtered;
  };

  const filteredJobs = filterJobs(jobs);

  if (!user) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-muted-foreground">Please log in to view your generation history</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Generation History</h1>
        <p className="text-muted-foreground">
          View and manage your past content generations
        </p>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="done">Completed</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>

            {/* Model Filter */}
            <Select value={modelFilter} onValueChange={setModelFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Models" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Models</SelectItem>
                <SelectItem value="gpt-4">GPT-4</SelectItem>
                <SelectItem value="claude-4-sonnet">Claude 4 Sonnet</SelectItem>
              </SelectContent>
            </Select>

            {/* Date Range */}
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger>
                <SelectValue placeholder="All Time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {filteredJobs.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              {searchTerm || statusFilter !== "all" || modelFilter !== "all" || dateRange !== "all"
                ? "No generations found matching your filters"
                : "You haven't generated any content yet"}
            </p>
            <Link 
              href="/marketing-assets/generate"
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Start Generating
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredJobs.map((job) => (
            <Link 
              key={job._id} 
              href={job.status === "done" ? `/marketing-assets/edit/${job._id}` : "#"}
              className={job.status === "done" ? "block" : "block pointer-events-none"}
            >
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 hover:bg-muted/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusBadge(job.status)}
                      {getModelBadge(job.model || "gpt-4")}
                      {job.variationCount && job.variationCount > 1 && (
                        <Badge variant="outline" className="text-xs">
                          {job.variationCount} variations
                        </Badge>
                      )}
                    </div>
                    
                    <h3 className="font-medium mb-1">
                      {job.source?.metadata?.title || job.source?.url || "Uploaded content"}
                    </h3>
                    
                    <div className="flex flex-wrap gap-2 mb-2">
                      {job.formats.map((format: string) => (
                        <Badge key={format} variant="secondary" className="text-xs">
                          {format.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                        </Badge>
                      ))}
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDistanceToNow(job.createdAt, { addSuffix: true })}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(job.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  
                  {job.status === "done" && (
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                
                {job.error && (
                  <div className="mt-3 p-3 bg-red-50 rounded text-sm text-red-600">
                    Error: {job.error}
                  </div>
                )}
              </CardContent>
            </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}