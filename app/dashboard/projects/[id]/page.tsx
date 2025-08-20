"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
// Removed tabs import - using single page layout
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ProjectHeader from "./components/ProjectHeader";
import KeywordsSection from "./components/KeywordsSection";
import KeywordCompetitorAnalysisDrawer from "./components/KeywordCompetitorAnalysisDrawer";
import CompactScansList from "./components/CompactScansList";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditCard, Hash, Activity, ScanLine } from "lucide-react";





export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as Id<"projects">;
  const user = useCurrentConvexUser();

  // Fetch real project data from Convex
  const project = useQuery(
    api.projects.getProject,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Fetch project scans for upcoming scheduled scans
  const scans = useQuery(
    api.projectScans.getProjectScans,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Fetch project scan runs for recent activity
  const scanRuns = useQuery(
    api.projectScanRuns.getProjectScanRuns,
    user?._id ? { projectId, userId: user._id } : "skip"
  );


  // Loading state
  if (project === undefined) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading project...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state  
  if (!project) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Project not found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              The project you're looking for doesn't exist or you don't have access to it.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Test Mode Banner - Above everything */}
      {project.testMode && (
        <div className="relative rounded-lg border border-amber-500/80 bg-gradient-to-r from-amber-500/30 via-orange-500/30 to-amber-600/30 backdrop-blur-sm overflow-hidden">
          {/* 3D gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-amber-200/10 via-transparent to-amber-900/10 pointer-events-none"></div>
          <div className="relative p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm">
                  ✨ Test Mode Project
                </Badge>
                <div>
                  <p className="text-sm font-medium text-amber-50">
                    You're viewing sample data - no real API calls or credits used
                  </p>
                  <p className="text-xs text-amber-100/80 mt-1">
                    This project contains demo rankings to help you explore the platform features
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="bg-amber-600/60 border-amber-600/80 text-white hover:bg-amber-600/80 backdrop-blur-sm font-medium shadow-sm" onClick={() => router.push('/dashboard/billing')}>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Upgrade Plan
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <ProjectHeader project={project} />
      
      {/* New layout: Keywords table at top, 2-column layout below */}
      <div className="space-y-6">
        {/* Keywords Table - Main focus at the top */}
        <KeywordsSection 
          isOverviewMode={false}
        />
        
        {/* 2-Column Layout: Compact Scans List (left) + Stats Overview (right) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Compact Scans List (2/3 width) */}
          <div className="lg:col-span-2">
            {scans && scanRuns ? (
              <CompactScansList 
                scans={scans}
                scanRuns={scanRuns}
                projectId={projectId}
              />
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="animate-pulse space-y-3">
                    <div className="h-4 bg-muted rounded w-1/3"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          
          {/* Right Column: Stats Overview Cards (1/3 width) */}
          <div className="lg:col-span-1">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <Card className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keywords</p>
                      <p className="text-lg font-light">{project.keywords.length}</p>
                    </div>
                    <Hash className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Total Scans</p>
                      <p className="text-lg font-light">{scans?.length || 0}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Since {new Date(project.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <Activity className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Last Scan</p>
                      <p className="text-sm font-light">
                        {scans && scans.length > 0 
                          ? (() => {
                              const lastScan = scans.reduce((latest, scan) => 
                                (scan.lastRunCompletedAt || scan.createdAt) > (latest.lastRunCompletedAt || latest.createdAt) 
                                  ? scan : latest
                              );
                              const lastTime = lastScan.lastRunCompletedAt || lastScan.createdAt;
                              const diffMs = Date.now() - lastTime;
                              const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                              const diffDays = Math.floor(diffHours / 24);
                              
                              if (diffHours < 1) return "Just now";
                              if (diffHours < 24) return `${diffHours}h ago`;
                              if (diffDays < 7) return `${diffDays}d ago`;
                              return new Date(lastTime).toLocaleDateString();
                            })()
                          : "No scans yet"
                        }
                      </p>
                    </div>
                    <ScanLine className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Global Keyword Competitor Analysis Drawer */}
      <KeywordCompetitorAnalysisDrawer />
    </div>
  );
}