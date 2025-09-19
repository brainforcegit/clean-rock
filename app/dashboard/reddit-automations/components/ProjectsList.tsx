"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Globe, Hash, Calendar } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditProjects, useDeleteRedditProject } from "../logic/useRedditAutomations";
import { Id } from "../../../../convex/_generated/dataModel";

interface ProjectsListProps {
  onCreateNew: () => void;
}

export default function ProjectsList({ onCreateNew }: ProjectsListProps) {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjects(convexUser?._id);
  const deleteProject = useDeleteRedditProject();

  const handleProjectClick = (projectId: string) => {
    router.push(`/dashboard/reddit-automations/${projectId}`);
  };

  const handleDeleteProject = async (e: React.MouseEvent, projectId: Id<"redditAutomationProjects">, projectName: string) => {
    e.stopPropagation(); // Prevent card click

    if (!confirm(`Are you sure you want to delete "${projectName}"? This action cannot be undone.`)) {
      return;
    }

    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    try {
      await deleteProject({ projectId, userId: convexUser._id });
      toast.success(`Project "${projectName}" deleted successfully`);
    } catch (error) {
      console.error("Failed to delete project:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete project");
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "processing":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  if (!projects || projects.length === 0) {
    return null; // This will trigger NoProjectsView in parent
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Reddit Automations
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your Reddit automation projects
          </p>
        </div>
        <Button onClick={onCreateNew} size="lg">
          Create New Project
        </Button>
      </div>

      {/* Projects Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <Card
            key={project._id}
            className="cursor-pointer transition-all hover:shadow-md hover:border-primary/20"
            onClick={() => handleProjectClick(project._id)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg font-semibold truncate">
                    {project.name}
                  </CardTitle>
                  {project.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {project.description}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 ml-2"
                  onClick={(e) => handleDeleteProject(e, project._id, project.name)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-0 space-y-3">
              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <Badge
                  variant="secondary"
                  className={getStatusColor(project.status)}
                >
                  {project.status}
                </Badge>
                {project.testMode && (
                  <Badge variant="outline" className="text-orange-600 border-orange-200">
                    Test Mode
                  </Badge>
                )}
              </div>

              {/* Project Stats */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  {project.keywordSource === "domain_extraction" ? (
                    <Globe className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Hash className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="text-muted-foreground">
                    {project.keywordSource === "domain_extraction" ? "Domains" : "Keywords"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-medium">
                    {project.keywordSource === "domain_extraction"
                      ? project.domains?.length || 0
                      : project.keywords?.length || 0
                    }
                  </span>
                </div>
              </div>

              {/* Keywords Count */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Keywords</span>
                  </div>
                  <div className="text-right">
                    <span className="font-medium">{project.keywords.length}</span>
                  </div>
                </div>
              )}

              {/* Reddit Stats */}
              {((project.totalRedditThreads ?? 0) > 0 || (project.totalComments ?? 0) > 0) && (
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="text-muted-foreground">Reddit Data</div>
                  <div className="text-right text-xs">
                    <div>{project.totalRedditThreads || 0} threads</div>
                    <div>{project.totalComments || 0} comments</div>
                  </div>
                </div>
              )}

              {/* Created Date */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                <Calendar className="h-3 w-3" />
                <span>Created {formatDate(project.createdAt)}</span>
              </div>

              {/* Progress Bar (if processing) */}
              {project.status === "running" && project.progress !== undefined && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5">
                    <div
                      className="bg-primary h-1.5 rounded-full transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                  {project.progressMessage && (
                    <p className="text-xs text-muted-foreground">
                      {project.progressMessage}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}