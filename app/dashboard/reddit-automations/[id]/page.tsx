"use client";

import React from "react";
import { notFound } from "next/navigation";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useGetRedditProject } from "../logic/useRedditAutomations";
import { Id } from "../../../../convex/_generated/dataModel";
import ProjectDetailsView from "./components/ProjectDetailsView";

interface ProjectPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function ProjectPage({ params }: ProjectPageProps) {
  const convexUser = useCurrentConvexUser();
  const resolvedParams = React.use(params);
  const projectId = resolvedParams.id as Id<"redditAutomationProjects">;
  const project = useGetRedditProject(projectId, convexUser?._id);

  // Show loading state while data is being fetched
  if (project === undefined) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-4 bg-muted rounded w-1/2"></div>
          <div className="space-y-3">
            <div className="h-4 bg-muted rounded"></div>
            <div className="h-4 bg-muted rounded w-3/4"></div>
            <div className="h-4 bg-muted rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  // Project not found
  if (project === null) {
    notFound();
  }

  // Verify user ownership
  if (!convexUser || project.userId !== convexUser._id) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h1>
          <p className="text-muted-foreground">
            You don't have permission to view this project.
          </p>
        </div>
      </div>
    );
  }

  return <ProjectDetailsView project={project} />;
}