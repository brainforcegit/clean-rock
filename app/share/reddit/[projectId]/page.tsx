"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VerificationBadge } from "@/components/VerificationBadge";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import {
  Hash,
  TrendingUp,
  MessageSquare,
  Target,
  BarChart3,
  CheckCircle2,
  Eye
} from "lucide-react";

export default function ShareRedditProjectPage() {
  const params = useParams();
  const projectId = params.projectId as Id<"redditAutomationProjects">;

  // Fetch project data without authentication using public query
  const project = useQuery(api.redditAutomations.getPublicRedditProject, { projectId });

  // Format date in human-friendly format
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) {
      return "Today";
    } else if (diffInDays === 1) {
      return "Yesterday";
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`;
    } else if (diffInDays < 30) {
      const weeks = Math.floor(diffInDays / 7);
      return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
    } else if (diffInDays < 365) {
      const months = Math.floor(diffInDays / 30);
      return `${months} ${months === 1 ? 'month' : 'months'} ago`;
    } else {
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }
  };

  // Loading state
  if (project === undefined) {
    return (
      <>
        <VerificationBadge />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card>
            <CardHeader>
              <CardTitle>Loading project...</CardTitle>
            </CardHeader>
            <div className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-8 bg-gradient-to-r from-muted/50 to-muted/20 rounded w-3/4"></div>
                <div className="h-4 bg-gradient-to-r from-muted/50 to-muted/20 rounded w-1/2"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-24 bg-gradient-to-r from-muted/50 to-muted/20 rounded"></div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </>
    );
  }

  // Error state
  if (!project) {
    return (
      <>
        <VerificationBadge />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card>
            <CardHeader>
              <CardTitle>Project not found</CardTitle>
            </CardHeader>
            <div className="p-6">
              <p className="text-muted-foreground">
                The project you're looking for doesn't exist or is no longer available.
              </p>
            </div>
          </Card>
        </div>
      </>
    );
  }

  // Use stored totalSearchVolume, fallback to calculation if not set
  const getTotalSearchVolume = () => {
    // First try to use the stored value (calculated on project creation)
    if (project.totalSearchVolume !== undefined && project.totalSearchVolume > 0) {
      return project.totalSearchVolume;
    }
    // Fallback: calculate from keywords if stored value is missing
    if (project.keywords && project.keywords.length > 0) {
      return project.keywords
        .filter((kw: { source?: string }) => kw.source !== "openrouter")
        .reduce((total: number, kw: { searchVolume: number }) => total + (kw.searchVolume || 0), 0);
    }
    return 0;
  };

  const totalSearchVolume = getTotalSearchVolume();

  // Build stats array conditionally
  const stats = [];

  // Only show Total Search Volume if it's greater than 0
  if (totalSearchVolume > 0) {
    stats.push({
      label: "Total Search Volume",
      value: new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(totalSearchVolume),
      icon: Eye,
      description: "Monthly searches across all keywords",
    });
  }

  stats.push(
    {
      label: "Reddit Threads Tracked",
      value: project.totalRedditThreads || 0,
      icon: MessageSquare,
      description: "High-ranking discussions identified",
    },
    {
      label: "Est. Monthly Traffic",
      value: project.estimatedMonthlyTraffic && project.estimatedMonthlyTraffic > 0
        ? new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(project.estimatedMonthlyTraffic)
        : "N/A",
      icon: TrendingUp,
      description: "Potential visitors from discovered threads",
    },
    {
      label: "Engagement Opportunities",
      value: project.totalComments || 0,
      icon: MessageSquare,
      description: "Comments available for engagement",
    },
    {
      label: "Active Engagements",
      value: project.threadsReplied || 0,
      icon: CheckCircle2,
      description: "Conversations participated in",
    },
    {
      label: "Avg Google Ranking",
      value: project.averageSerpRank ? `#${project.averageSerpRank}` : "N/A",
      icon: Target,
      description: "Average position in search results",
    }
  );

  return (
    <>
      <VerificationBadge />
      <div className="container bg-primary/5 mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Test Mode Banner */}
        {project.testMode && (
          <div className="relative rounded-lg border border-warning/20 overflow-hidden">
            <div className="relative p-4">
              <div className="flex items-center justify-center">
                <Badge variant="secondary" className="text-warning bg-primary/5 border-warning/20">
                  Test Mode Project - Sample Data
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Project Header */}
        <Card>
          <CardHeader>
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <CardTitle className="text-3xl font-semibold mb-2">{project.name}</CardTitle>
                {project.description && (
                  <p className="text-muted-foreground text-sm mb-3 line-clamp-2">{project.description}</p>
                )}
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-normal">
                    {project.status === "completed" ? "Active Campaign" : "In Progress"}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    • Started {formatDate(project.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                      <p className="text-3xl font-semibold tracking-tight">{stat.value}</p>
                      <p className="text-xs text-muted-foreground">{stat.description}</p>
                    </div>
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Keywords Overview */}
        {project.keywords && project.keywords.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-normal flex items-center gap-2">
                <Hash className="h-5 w-5 text-primary" />
                Target Keywords ({project.keywords.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {project.keywords.slice(0, 15).map((kw: { keyword: string; searchVolume: number }, index: number) => (
                  <Badge key={index} variant="secondary" className="font-normal">
                    {kw.keyword}
                    {kw.searchVolume > 0 && (
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        ({new Intl.NumberFormat('en-US', { notation: 'compact' }).format(kw.searchVolume)}/mo)
                      </span>
                    )}
                  </Badge>
                ))}
                {project.keywords.length > 15 && (
                  <Badge variant="outline" className="font-normal">
                    +{project.keywords.length - 15} more keywords
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Performance Summary */}
        {project.status === "completed" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-normal flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Campaign Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Best Google Ranking</span>
                  </div>
                  <span className="text-sm font-medium">
                    {project.medianSerpRank ? `Position #${project.medianSerpRank}` : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Threads Engaged</span>
                  </div>
                  <span className="text-sm font-medium">
                    {project.threadsReplied || 0} of {project.totalRedditThreads || 0}
                  </span>
                </div>
                {totalSearchVolume > 0 && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Total Reach Potential</span>
                    </div>
                    <span className="text-sm font-medium">
                      {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(totalSearchVolume)}/month
                    </span>
                  </div>
                )}
                {project.estimatedMonthlyTraffic && project.estimatedMonthlyTraffic > 0 && (
                  <div className={`flex items-center justify-between ${totalSearchVolume > 0 ? 'pt-3 border-t' : ''}`}>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Estimated Traffic Unlocked</span>
                    </div>
                    <span className="text-sm font-medium">
                      {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(project.estimatedMonthlyTraffic)}/month
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            Results powered by <span className="font-semibold text-primary">trackings.ai</span>
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            AI-powered Reddit engagement and analytics platform
          </p>
        </div>
      </div>
    </>
  );
}
