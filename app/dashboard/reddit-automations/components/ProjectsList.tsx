"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Trash2,
  Globe,
  Hash,
  Calendar,
  MessageSquare,
  TrendingUp,
  Activity,
  Star,
  Search,
} from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useRedditProjectsWithMetrics,
  useDeleteRedditProject,
} from "../logic/useRedditAutomations";
import { Id } from "../../../../convex/_generated/dataModel";
import KeywordsModal from "./KeywordsModal";

interface ProjectsListProps {
  onCreateNew: () => void;
}

export default function ProjectsList({ onCreateNew }: ProjectsListProps) {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjectsWithMetrics(convexUser?._id);
  const deleteProject = useDeleteRedditProject();
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isKeywordsModalOpen, setIsKeywordsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleProjectClick = (projectId: string) => {
    router.push(`/dashboard/reddit-automations/${projectId}`);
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

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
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
    return null; // This will trigger NoProjectsView in parent
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl lg:text-4xl leading-tight">
            Reddit Automations
          </h1>
          <p className="text-balance text-xs leading-relaxed text-muted-foreground md:text-sm">
            Manage your Reddit Automations.
          </p>
        </div>
        <Button onClick={onCreateNew} size="lg">
          Create New Project
        </Button>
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

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProjects.length === 0 && searchQuery ? (
          <div className="col-span-full text-center py-12">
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
              className="aspect-square border border-primary/20 bg-background cursor-pointer transition-all duration-200 hover:border-primary/40 hover:shadow-lg hover:-translate-y-1 p-6 flex flex-col"
              onClick={() => handleProjectClick(project._id)}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold line-clamp-2 leading-tight">
                    {project.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge
                      variant="secondary"
                      className={`${getStatusColor(project.status)} text-xs`}
                    >
                      {project.status}
                    </Badge>
                    {project.testMode && (
                      <Badge
                        variant="outline"
                        className="bg-orange-50 text-orange-600 border-orange-200 text-xs"
                      >
                        Test
                      </Badge>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-red-500 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteProject(e, project._id, project.name);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Metrics - 2x2 Grid */}
              <div className="grid grid-cols-2 gap-4 flex-1">
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Hash className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Keywords</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {project.keywords?.length || 0}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Traffic</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {formatNumber(project.estimatedMonthlyTraffic || 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    visits/month
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Activity className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Threads</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {project.totalRedditThreads || 0}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">SERP Rank</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {getMedianSerpRanking(project)}
                  </div>
                </div>
              </div>

              {/* Keywords Preview */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground uppercase">
                      Keywords
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-primary hover:text-primary/80"
                      onClick={(e) => handleViewAllKeywords(e, project)}
                    >
                      View All ({project.keywords.length})
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {project.keywords
                      .slice(0, 3)
                      .map((keywordObj, index) => (
                        <span
                          key={index}
                          className="text-xs bg-muted px-2 py-1 rounded truncate max-w-[100px]"
                          title={keywordObj.keyword}
                        >
                          {keywordObj.keyword}
                        </span>
                      ))}
                    {project.keywords.length > 3 && (
                      <span className="text-xs text-muted-foreground">
                        +{project.keywords.length - 3} more
                      </span>
                    )}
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
