"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Card, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { VerificationBadge } from "../../components/VerificationBadge";
import KeywordsSection from "../../dashboard/projects/[id]/components/KeywordsSection";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Hash } from "lucide-react";

export default function ShareProjectPage() {
  const params = useParams();
  const projectId = params.id as Id<"projects">;

  // Fetch project data without authentication using public query
  const project = useQuery(api.projects.getPublicProject, { projectId });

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
                <div className="h-8 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
                <div className="space-y-3 mt-6">
                  <div className="h-10 bg-muted rounded"></div>
                  <div className="h-10 bg-muted rounded"></div>
                  <div className="h-10 bg-muted rounded"></div>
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

  return (
    <>
      <VerificationBadge />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Test Mode Banner */}
        {project.testMode && (
          <div className="relative rounded-lg border border-amber-500/80 bg-gradient-to-r from-amber-500/30 via-orange-500/30 to-amber-600/30 backdrop-blur-sm overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-200/10 via-transparent to-amber-900/10 pointer-events-none"></div>
            <div className="relative p-4">
              <div className="flex items-center justify-center">
                <Badge variant="outline" className="bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm">
                  ✨ Test Mode Project - Sample Data
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Project Header */}
        <Card>
          <CardHeader>
            <div className="flex items-start gap-4">
              {project.logo && (
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                  <img 
                    src={project.logo} 
                    alt={`${project.name} logo`}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <CardTitle className="text-2xl font-light mb-2">{project.name}</CardTitle>
                <p className="text-muted-foreground text-sm mb-3">{project.description}</p>
                {project.website && (
                  <a 
                    href={project.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    {project.website}
                  </a>
                )}
                <div className="flex items-center gap-2 mt-3">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {project.keywords.length} keywords tracked
                  </span>
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Reuse the existing KeywordsSection component */}
        <KeywordsSection isOverviewMode={false} isShareMode={true} />

        {/* Footer */}
        <div className="text-center py-6">
          <p className="text-sm text-muted-foreground">
            Powered by <span className="font-semibold text-primary">trackings.ai</span> - AI Search Engine Ranking Tracker
          </p>
        </div>
      </div>
    </>
  );
}