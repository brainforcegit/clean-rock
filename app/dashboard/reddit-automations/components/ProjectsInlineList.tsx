"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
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
  MessageSquare,
  ExternalLink,
  ThumbsUp,
  Users,
  MoreVertical,
  RefreshCw,
  Rocket,
  X,
  Edit,
} from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import {
  useRedditProjectsWithMetrics,
  useDeleteRedditProject,
  useGetRedditProject,
  useRescanProject,
  useUpdateProjectSettings,
} from "../logic/useRedditAutomations";
import { Id } from "../../../../convex/_generated/dataModel";
import EditKeywordsModal from "./EditKeywordsModal";
import ProjectDetailsView from "../[id]/components/ProjectDetailsView";
import SimpleScanModal from "./SimpleScanModal";
import Image from "next/image";
import Link from "next/link";

export default function ProjectsInlineList() {
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjectsWithMetrics(convexUser?._id);
  const deleteProject = useDeleteRedditProject();
  const rescanProject = useRescanProject();
  const updateProjectSettings = useUpdateProjectSettings();
  
  const isFreeTier = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";
  const hasNoCredits = (convexUser?.currentCycleCreditsAvailable || 0) === 0;
  const shouldShowUpgrade = isFreeTier && hasNoCredits;

  // Sorting and filtering state
  const [sortBy, setSortBy] = useState<"traffic" | "threads" | "serpRank" | "status" | "recent">("recent");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [trafficFilter, setTrafficFilter] = useState<string>("all");
  const [threadsFilter, setThreadsFilter] = useState<string>("all");
  const [serpRankFilter, setSerpRankFilter] = useState<string>("all");
  
  // Quick action states
  const [rescanningProjectId, setRescanningProjectId] = useState<string | null>(null);
  const [togglingAutopilotId, setTogglingAutopilotId] = useState<string | null>(null);

  // Mock data for Reddit dashboard preview
  const redditPreviewRows = [
    { 
      thread: "Best SEO tools for local businesses in 2024", 
      subreddit: "SEO", 
      upvotes: 247, 
      comments: 89, 
      rank: 3,
      traffic: 1250 
    },
    { 
      thread: "How to improve your website's Google ranking", 
      subreddit: "webdev", 
      upvotes: 156, 
      comments: 43, 
      rank: 7,
      traffic: 890 
    },
    { 
      thread: "Local SEO strategies that actually work", 
      subreddit: "marketing", 
      upvotes: 312, 
      comments: 67, 
      rank: 2,
      traffic: 2100 
    },
    { 
      thread: "Content marketing tips for small businesses", 
      subreddit: "entrepreneur", 
      upvotes: 89, 
      comments: 23, 
      rank: 12,
      traffic: 450 
    },
    { 
      thread: "Building backlinks without getting penalized", 
      subreddit: "SEO", 
      upvotes: 198, 
      comments: 54, 
      rank: 5,
      traffic: 980 
    },
  ];
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    null,
  );
  const [isEditKeywordsModalOpen, setIsEditKeywordsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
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
    setEditingProject(project);
    setIsEditKeywordsModalOpen(true);
  };

  const handleRescan = async (e: React.MouseEvent, projectId: Id<"redditAutomationProjects">) => {
    e.stopPropagation();
    if (!convexUser) return;

    setRescanningProjectId(projectId);
    try {
      await rescanProject({ projectId, userId: convexUser._id });
      toast.success("Rescan started successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start rescan");
    } finally {
      setRescanningProjectId(null);
    }
  };

  const handleToggleAutopilot = async (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    if (!convexUser) return;

    setTogglingAutopilotId(project._id);
    try {
      const newAutopilotValue = !project.autopilot;
      await updateProjectSettings({
        projectId: project._id,
        userId: convexUser._id,
        name: project.name,
        description: project.description,
        autopilot: newAutopilotValue,
      });
      toast.success(`Autopilot ${newAutopilotValue ? "enabled" : "disabled"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to toggle autopilot");
    } finally {
      setTogglingAutopilotId(null);
    }
  };

  const handleEditKeywords = (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    setEditingProject(project);
    setIsEditKeywordsModalOpen(true);
  };


  // Filter and sort projects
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

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((project: any) => project.status === statusFilter);
    }

    // Filter by traffic
    if (trafficFilter !== "all") {
      filtered = filtered.filter((project: any) => {
        const traffic = project.estimatedMonthlyTraffic || 0;
        switch (trafficFilter) {
          case "low": return traffic < 1000;
          case "medium": return traffic >= 1000 && traffic < 5000;
          case "high": return traffic >= 5000;
          default: return true;
        }
      });
    }

    // Filter by thread count
    if (threadsFilter !== "all") {
      filtered = filtered.filter((project: any) => {
        const threads = project.totalRedditThreads || 0;
        switch (threadsFilter) {
          case "none": return threads === 0;
          case "few": return threads > 0 && threads < 10;
          case "many": return threads >= 10;
          default: return true;
        }
      });
    }

    // Filter by SERP rank
    if (serpRankFilter !== "all") {
      filtered = filtered.filter((project: any) => {
        const rank = project.medianSerpRank;
        if (rank === null || rank === undefined) return serpRankFilter === "none";
        switch (serpRankFilter) {
          case "top5": return rank <= 5;
          case "top10": return rank > 5 && rank <= 10;
          case "below10": return rank > 10;
          case "none": return false;
          default: return true;
        }
      });
    }

    // Hide projects that are being deleted
    filtered = filtered.filter((project: any) => {
      return project._id !== deletingProjectId;
    });

    // Sort projects
    filtered.sort((a: any, b: any) => {
      let comparison = 0;
      
      switch (sortBy) {
        case "recent":
          comparison = (b.createdAt || 0) - (a.createdAt || 0);
          break;
        case "traffic":
          comparison = (a.estimatedMonthlyTraffic || 0) - (b.estimatedMonthlyTraffic || 0);
          break;
        case "threads":
          comparison = (a.totalRedditThreads || 0) - (b.totalRedditThreads || 0);
          break;
        case "serpRank":
          const aRank = a.medianSerpRank ?? 999;
          const bRank = b.medianSerpRank ?? 999;
          comparison = aRank - bRank;
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        default:
          // Default to most recent first
          comparison = (b.createdAt || 0) - (a.createdAt || 0);
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [projects, searchQuery, deletingProjectId, statusFilter, trafficFilter, threadsFilter, serpRankFilter, sortBy, sortOrder]);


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

        {/* Reddit Dashboard Preview */}
        <div className="w-[80vw] max-w-4xl">
          <Card className="p-4 sm:p-6 shadow-none border-0 relative overflow-hidden pointer-events-none select-none">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/80 z-20" />
            <div className="mb-3">
              <h2 className="text-lg font-semibold opacity-30">Reddit Dashboard (preview)</h2>
              <p className="text-sm text-muted-foreground opacity-30">
                Discover trending Reddit threads and engage with AI-powered replies
              </p>
            </div>
            <div className="blur-[3px] opacity-80">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reddit Thread</TableHead>
                    <TableHead className="text-center">Subreddit</TableHead>
                    <TableHead className="text-center">Upvotes</TableHead>
                    <TableHead className="text-center">Comments</TableHead>
                    <TableHead className="text-center">Rank</TableHead>
                    <TableHead className="text-center">Traffic</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {redditPreviewRows.map((row, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium max-w-xs truncate">
                        {row.thread}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="text-xs">
                          r/{row.subreddit}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <ThumbsUp className="h-3 w-3" />
                          {row.upvotes}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {row.comments}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant={row.rank <= 5 ? "default" : row.rank <= 10 ? "secondary" : "outline"}
                          className="text-xs"
                        >
                          #{row.rank}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Users className="h-3 w-3" />
                          {row.traffic}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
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

      {/* Filters and Sorting - Simplified */}
      <div className="mb-6 flex items-center gap-3">
        <span className="text-sm text-muted-foreground">Sort by:</span>
        <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most Recent</SelectItem>
            <SelectItem value="traffic">Est. Traffic</SelectItem>
            <SelectItem value="threads">Thread Count</SelectItem>
            <SelectItem value="serpRank">Median Rank</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
          title={sortOrder === "asc" ? "Ascending" : "Descending"}
        >
          {sortOrder === "asc" ? "↑" : "↓"}
        </Button>
        {(statusFilter !== "all" || trafficFilter !== "all" || threadsFilter !== "all" || serpRankFilter !== "all") && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter("all");
              setTrafficFilter("all");
              setThreadsFilter("all");
              setSerpRankFilter("all");
            }}
          >
            <X className="h-4 w-4 mr-1" />
            Clear Filters
          </Button>
        )}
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
            <Card
              key={project._id}
              className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 h-full flex flex-col py-3 group"
              onClick={() => handleProjectClick(project._id)}
            >
              <CardContent className="pt-0 gap-y-2 space-y-0 flex-1 flex flex-col">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                      <div className="min-w-0">
                        <CardTitle className="text-base line-clamp-1 pr-2">{project.name}</CardTitle>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-2 py-0.5 h-auto"
                      >
                        {project.status}
                      </Badge>
                      {project.testMode && (
                        <Badge variant="outline" className="text-xs">
                          Test
                        </Badge>
                      )}
                      {/* Three dot menu */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreVertical className="h-3 w-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenuItem
                            onClick={(e) => handleRescan(e, project._id)}
                            disabled={rescanningProjectId === project._id}
                          >
                            {rescanningProjectId === project._id ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4 mr-2" />
                            )}
                            Rescan
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => handleEditKeywords(e, project)}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Keywords
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => handleToggleAutopilot(e, project)}
                            disabled={togglingAutopilotId === project._id}
                          >
                            {togglingAutopilotId === project._id ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Rocket className={`h-4 w-4 mr-2 ${project.autopilot ? 'text-primary' : ''}`} />
                            )}
                            <span className="flex-1">Toggle Autopilot</span>
                            <span className={`text-xs ${project.autopilot ? 'text-primary' : 'text-muted-foreground'}`}>
                              {project.autopilot ? 'ON' : 'OFF'}
                            </span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={(e) => handleDeleteProject(e, project._id, project.name)}
                            disabled={deletingProjectId === project._id}
                            className="text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
                          >
                            {deletingProjectId === project._id ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 mr-2" />
                            )}
                            Delete Project
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>

                <div className="text-sm">
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground whitespace-nowrap">Keywords:</span>
                    <span>{project.keywords?.length || 0}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground whitespace-nowrap">Est. Traffic:</span>
                    <span>{formatNumber(project.estimatedMonthlyTraffic || 0)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground whitespace-nowrap">Threads:</span>
                    <span>{project.totalRedditThreads || 0}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground whitespace-nowrap">Median Rank:</span>
                    <span>{getMedianSerpRanking(project)}</span>
                  </div>
                </div>

                {/* Keywords Preview */}
                {project.keywords && project.keywords.length > 0 && (
                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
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
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      {project.keywords
                        .slice(0, 6)
                        .map((keywordObj, index) => keywordObj.keyword)
                        .join(", ")}
                      {project.keywords.length > 6 && (
                        <span className="text-muted-foreground/60">
                          {" "}
                          +{project.keywords.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Edit Keywords Modal */}
      <EditKeywordsModal
        isOpen={isEditKeywordsModalOpen}
        onClose={() => {
          setIsEditKeywordsModalOpen(false);
          setEditingProject(null);
        }}
        keywords={editingProject?.keywords || []}
        projectId={editingProject?._id}
        projectName={editingProject?.name || ""}
        onKeywordsUpdated={() => {
          setIsEditKeywordsModalOpen(false);
          setEditingProject(null);
        }}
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
