"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Trash2,
  Hash,
  TrendingUp,
  Activity,
  Star,
  Search,
  ArrowLeft,
} from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useRedditProjectsWithMetrics,
  useDeleteRedditProject,
  useGetRedditProject,
} from "../logic/useRedditAutomations";
import { Id } from "../../../../convex/_generated/dataModel";
import KeywordsModal from "./KeywordsModal";
import ProjectDetailsView from "../[id]/components/ProjectDetailsView";

export default function ProjectsInlineList() {
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjectsWithMetrics(convexUser?._id);
  const deleteProject = useDeleteRedditProject();
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    null,
  );
  const [isKeywordsModalOpen, setIsKeywordsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Get full project details for expanded project
  const expandedProject = useGetRedditProject(
    expandedProjectId as Id<"redditAutomationProjects"> | undefined,
    convexUser?._id,
  );

  const handleProjectClick = (projectId: string) => {
    if (expandedProjectId === projectId) {
      setExpandedProjectId(null);
    } else {
      setExpandedProjectId(projectId);
    }
  };

  const handleBackToProjects = () => {
    setExpandedProjectId(null);
    setSearchQuery("");
  };

  const handleDeleteProject = async (
    e: React.MouseEvent,
    projectId: Id<"redditAutomationProjects">,
    projectName: string,
  ) => {
    e.stopPropagation(); // Prevent card click

    if (
      !confirm(
        `Are you sure you want to delete "${projectName}"? This action cannot be undone.`,
      )
    ) {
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
      toast.error(
        error instanceof Error ? error.message : "Failed to delete project",
      );
    }
  };

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Get median SERP ranking from project data (calculated by backend)
  const getMedianSerpRanking = (project: any) => {
    return project.medianSerpRank !== null
      ? project.medianSerpRank.toString()
      : "—";
  };

  const handleViewAllKeywords = (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    setSelectedProject(project);
    setIsKeywordsModalOpen(true);
  };

  // Filter projects based on search query (title only)
  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    if (!searchQuery.trim()) return projects;

    const query = searchQuery.toLowerCase();
    return projects.filter((project: any) => {
      return project.name.toLowerCase().includes(query);
    });
  }, [projects, searchQuery]);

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
    return null;
  }

  // If a project is expanded, show only the project details view
  if (expandedProjectId && expandedProject) {
    return (
      <div className="mt-12 w-full max-w-7xl mx-auto">
        {/* Back to Projects Button */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={handleBackToProjects}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Projects
          </Button>
        </div>

        {/* Full Project Details View */}
        <ProjectDetailsView project={expandedProject} />
      </div>
    );
  }

  return (
    <div className="mt-12 w-full max-w-6xl mx-auto">
      {/* Section Header */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground mb-2">
          Your Reddit Automations
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage your existing Reddit automation projects.
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search projects by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        {searchQuery && (
          <p className="text-sm text-muted-foreground mt-2">
            {filteredProjects.length} of {projects.length} projects shown
          </p>
        )}
      </div>

      {/* Projects List */}
      <div className="space-y-6">
        {filteredProjects.length === 0 && searchQuery ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              No projects found matching "{searchQuery}"
            </p>
            <Button
              variant="ghost"
              onClick={() => setSearchQuery("")}
              className="mt-2"
            >
              Clear search
            </Button>
          </div>
        ) : (
          filteredProjects.map((project) => (
            <div
              key={project._id}
              className="w-full border-primary/20 border-dashed border-[1px] rounded-lg bg-background cursor-pointer transition-all duration-200 shadow-md shadow-primary/20 hover:shadow-lg hover:border-border hover:-translate-y-0.5"
              onClick={() => handleProjectClick(project._id)}
            >
              {/* Project Header */}
              <div className="flex items-center justify-between p-4 border-b">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold truncate">
                      {project.name}
                    </h3>
                    <Badge
                      variant="secondary"
                      className={getStatusColor(project.status)}
                    >
                      {project.status}
                    </Badge>
                    {project.testMode && (
                      <Badge
                        variant="outline"
                        className="bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800 text-[10px] px-2 py-0.5 h-auto"
                      >
                        ✨ Test Mode
                      </Badge>
                    )}
                  </div>
                  {project.description && (
                    <p className="text-sm text-muted-foreground mt-1 truncate">
                      {project.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProjectClick(project._id);
                    }}
                  >
                    View Details
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProject(e, project._id, project.name);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-4 divide-x border-b">
                <div className="p-3 space-y-1">
                  <div className="flex items-center gap-1">
                    <Hash className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Keywords Tracked
                    </span>
                  </div>
                  <div className="text-xl font-bold">
                    {project.keywords?.length || 0}
                  </div>
                </div>

                <div className="p-3 space-y-1">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Est. Traffic
                    </span>
                  </div>
                  <div className="text-xl font-bold">
                    {formatNumber(project.estimatedMonthlyTraffic || 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    visits/month
                  </div>
                </div>

                <div className="p-3 space-y-1">
                  <div className="flex items-center gap-1">
                    <Activity className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Reddit Threads
                    </span>
                  </div>
                  <div className="text-xl font-bold">
                    {project.totalRedditThreads || 0}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    currently monitored
                  </div>
                </div>

                <div className="p-3 space-y-1">
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Median SERP Rank
                    </span>
                  </div>
                  <div className="text-xl font-bold">
                    {getMedianSerpRanking(project)}
                  </div>
                  <div className="text-xs text-muted-foreground">position</div>
                </div>
              </div>

              {/* Progress Bar (if processing) */}
              {project.status === "running" &&
                project.progress !== undefined && (
                  <div className="p-4 border-b">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Processing Progress
                        </span>
                        <span className="font-medium">{project.progress}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      {project.progressMessage && (
                        <p className="text-xs text-muted-foreground">
                          {project.progressMessage}
                        </p>
                      )}
                    </div>
                  </div>
                )}

              {/* Keywords Preview */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="border-t">
                  <div className="flex">
                    <div className="bg-gray-100 dark:bg-gray-800 px-4 py-1.5 border-r flex items-center justify-center min-w-[80px]">
                      <span className="text-xs font-semibold uppercase font-mono text-black/80 dark:text-black">
                        Keywords
                      </span>
                    </div>
                    <div className="flex flex-1 relative overflow-hidden">
                      <div className="flex overflow-x-hidden scrollbar-none">
                        {project.keywords
                          .slice(0, 10)
                          .map((keywordObj, index) => (
                            <div
                              key={index}
                              className="px-3 py-1.5 flex-shrink-0 flex items-center border-r border-border last:border-r-0 whitespace-nowrap max-w-[150px]"
                            >
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs font-medium text-muted-foreground/80 whitespace-nowrap truncate">
                                  {keywordObj.keyword}
                                </span>
                                {keywordObj.searchVolume > 0 && (
                                  <span className="text-[10px] text-muted-foreground/60 whitespace-nowrap">
                                    {keywordObj.searchVolume.toLocaleString()}
                                    /mo
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>

                      {/* Fade overlay */}
                      {project.keywords.length > 0 && (
                        <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-r from-transparent via-white/50 to-white dark:from-transparent dark:via-black/50 dark:to-black pointer-events-none z-10"></div>
                      )}

                      {/* View All button */}
                      {project.keywords.length > 0 && (
                        <div className="absolute top-0 right-0 h-full flex items-center bg-white dark:bg-black border-l border-border px-3 z-20">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-1 text-xs font-medium text-primary hover:text-primary/80"
                            onClick={(e) => handleViewAllKeywords(e, project)}
                          >
                            View All ({project.keywords.length})
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Keywords Modal */}
      <KeywordsModal
        isOpen={isKeywordsModalOpen}
        onClose={() => setIsKeywordsModalOpen(false)}
        keywords={selectedProject?.keywords || []}
        projectName={selectedProject?.name || ""}
      />
    </div>
  );
}
