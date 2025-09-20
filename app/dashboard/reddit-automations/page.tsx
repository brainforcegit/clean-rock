"use client";

import React, { useState } from "react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditProjects } from "./logic/useRedditAutomations";
import ProjectsList from "./components/ProjectsList";
import NoProjectsView from "./components/NoProjectsView";

export default function RedditAutomationsPage() {
  const [showCreateNew, setShowCreateNew] = useState(false);
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjects(convexUser?._id);

  // Show loading state while user or projects are loading
  if (!convexUser || projects === undefined) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-sm text-muted-foreground">Loading projects...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show create new form if explicitly requested or no projects exist
  const hasProjects = projects && projects.length > 0;
  const shouldShowCreateForm = showCreateNew || !hasProjects;

  const handleCreateNew = () => {
    setShowCreateNew(true);
  };

  const handleProjectCreated = () => {
    setShowCreateNew(false);
    // Projects will auto-update via real-time Convex subscription
  };

  if (shouldShowCreateForm) {
    return (
      <NoProjectsView
        onProjectCreated={handleProjectCreated}
        hasExistingProjects={hasProjects}
        onBackToProjects={() => setShowCreateNew(false)}
      />
    );
  }

  return (
    <ProjectsList
      onCreateNew={handleCreateNew}
    />
  );
}
