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
  Loader2,
  ArrowUpRight,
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
import SimpleScanModal from "./SimpleScanModal";
import Image from "next/image";
import Link from "next/link";

export default function ProjectsInlineList() {
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjectsWithMetrics(convexUser?._id);
  const deleteProject = useDeleteRedditProject();
  
  const isFreeTier = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";
  const hasNoCredits = (convexUser?.currentCycleCreditsAvailable || 0) === 0;
  const shouldShowUpgrade = isFreeTier && hasNoCredits;
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    null,
  );
  const [isKeywordsModalOpen, setIsKeywordsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(
    null,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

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

    setDeletingProjectId(projectId);

    try {
      await deleteProject({ projectId, userId: convexUser._id });
      toast.success(`Project "${projectName}" deleted successfully`);
    } catch (error) {
      console.error("Failed to delete project:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to delete project",
      );
    } finally {
      setDeletingProjectId(null);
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

  // Filter projects based on search query (title only) and exclude deleting projects
  const filteredProjects = useMemo(() => {
    if (!projects) return [];

    let filtered = projects;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((project: any) => {
        return project.name.toLowerCase().includes(query);
      });
    }

    // Hide projects that are being deleted
    filtered = filtered.filter((project: any) => {
      return project._id !== deletingProjectId;
    });

    return filtered;
  }, [projects, searchQuery, deletingProjectId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
      case "processing":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  if (!projects || projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
        {/* Centered heading and subheading */}
        <Image
          src="/favicon.ico"
          alt="trackings.ai"
          width={64}
          height={64}
          className="rounded-sm mb-3"
        />

        <div className="text-center space-y-2 w-96">
          <h1 className="text-4xl tracking-tight font-bold text-foreground">
            Find Reddit threads that rank for your keywords
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm text-center">
            Enter your keywords and we'll find ranking Reddit conversations
            where you can engage with AI-ready replies.
          </p>
        </div>

        {/* Start Scan button */}
        {shouldShowUpgrade ? (
          <Link href="/dashboard/billing">
            <Button
              size="lg"
              className="px-12 py-4 text-sm w-48 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
            >
              <ArrowUpRight className="mr-2 h-4 w-4" />
              Upgrade
            </Button>
          </Link>
        ) : (
          <Button
            size="lg"
            className="px-12 py-4 text-sm w-48"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsModalOpen(true);
            }}
          >
            Start Scan
          </Button>
        )}

        {/* Video taking 80% screen width */}
        <div className="w-[80vw] max-w-4xl">
          <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
            <iframe
              src="https://www.youtube.com/embed/Yv4_SC8h7MI?autoplay=1&mute=1&start=3&controls=1&modestbranding=1&rel=0&loop=1&playlist=Yv4_SC8h7MI"
              title="Reddit Automations Demo"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>

        {/* Simple Scan Modal (mounted in empty state too) */}
        <SimpleScanModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          keywords={[]}
          onProjectCreated={() => setIsModalOpen(false)}
        />
      </div>
    );
  }

  // If a project is expanded, show only the project details view
  if (expandedProjectId && expandedProject) {
    return (
      <div className="w-full max-w-7xl mx-auto">
        {/* Back to Projects Button */}
        <div className="mb-0">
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
    <div className="w-full max-w-6xl mx-auto">
      {/* Section Header, Search Bar and Button in one row */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-xl font-semibold text-foreground">
            Your Reddit Scans
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage your existing Reddit scans.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative max-w-md flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search projects by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          {shouldShowUpgrade ? (
            <Link href="/dashboard/billing">
              <Button 
                size="sm" 
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
              >
                <ArrowUpRight className="mr-2 h-4 w-4" />
                Upgrade
              </Button>
            </Link>
          ) : (
            <Button size="sm" onClick={() => setIsModalOpen(true)}>
              New Scan
            </Button>
          )}
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
              className="w-full rounded-none border border-gray-400 shadow-xl border-dashed dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md p-4 flex flex-col group"
              onClick={() => handleProjectClick(project._id)}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
                    {project.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Badge
                      variant="secondary"
                      className={`${getStatusColor(project.status)} text-[10px] px-2 py-0.5 h-auto`}
                    >
                      {project.status}
                    </Badge>
                    {project.testMode && (
                      <Badge
                        variant="outline"
                        className="bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-700 text-xs px-2 py-0.5 h-auto"
                      >
                        Test
                      </Badge>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  disabled={deletingProjectId === project._id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteProject(e, project._id, project.name);
                  }}
                >
                  {deletingProjectId === project._id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                </Button>
              </div>

              {/* Metrics - Clean rows */}
              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Keywords Tracked
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {project.keywords?.length || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Est. Traffic (searches/mo)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {formatNumber(project.estimatedMonthlyTraffic || 0)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 -mt-1">
                    <Activity className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Reddit Threads
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {project.totalRedditThreads || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Median SERP Rank
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {getMedianSerpRanking(project)}
                  </span>
                </div>
              </div>

              {/* Keywords Preview */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Keywords
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                      onClick={(e) => handleViewAllKeywords(e, project)}
                    >
                      View All ({project.keywords.length})
                    </Button>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {project.keywords
                      .slice(0, 6)
                      .map((keywordObj, index) => keywordObj.keyword)
                      .join(", ")}
                    {project.keywords.length > 6 && (
                      <span className="text-slate-400 dark:text-slate-500">
                        {" "}
                        +{project.keywords.length - 6} more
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

      {/* Simple Scan Modal - Debug: isModalOpen = {isModalOpen ? 'true' : 'false'} */}
      <SimpleScanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        keywords={[]}
        onProjectCreated={() => setIsModalOpen(false)}
      />
    </div>
  );
}
