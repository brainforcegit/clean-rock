"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Settings, Share2, Check, Download, Link2, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useUpdateProjectSettings } from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import ProjectSettingsModal from "../../components/ProjectSettingsModal";
import { toast } from "sonner";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";

interface ProjectHeaderProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string; // Add this
    createdAt: number;
    testMode?: boolean;
  };
}

export default function ProjectHeader({ project }: ProjectHeaderProps) {
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const convexUser = useCurrentConvexUser();
  const updateProjectSettings = useUpdateProjectSettings();

  const handleSaveSettings = async (data: {
    name: string;
    description: string;
    customWritingInstructions: string | undefined;
  }) => {
    if (!convexUser) {
      throw new Error("User not authenticated");
    }

    await updateProjectSettings({
      projectId: project._id as Id<"redditAutomationProjects">,
      userId: convexUser._id,
      name: data.name,
      description: data.description,
      customWritingInstructions: data.customWritingInstructions,
    });

    // Update local project data - this would typically be handled by a parent component
    // or global state, but for now we'll rely on the component re-rendering
  };

  const getRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff / (1000 * 60));

    if (days > 0) {
      return `${days} day${days === 1 ? "" : "s"} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    } else if (minutes > 0) {
      return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    } else {
      return "Just now";
    }
  };

  // Check if user has Scale or Enterprise tier
  const tier = convexUser?.subscriptionTier?.toLowerCase() || "free";
  const canShare = tier === "scale" || tier === "enterprise";

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/share/reddit/${project._id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Share link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy link");
    }
  };

  const handleExportCSV = async () => {
    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    setIsExporting(true);
    try {
      // Import convex client
      const { ConvexHttpClient } = await import("convex/browser");
      const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

      // Fetch export data from Convex
      const data = await client.query(api.redditAutomations.exportProjectDataToCSV, {
        projectId: project._id as Id<"redditAutomationProjects">,
        userId: convexUser._id,
      });

      // Convert to CSV
      if (!data || data.length === 0) {
        toast.info("No data available to export");
        return;
      }

      // Create CSV headers
      const headers = [
        "Source",
        "Thread URL",
        "Thread Title",
        "Subreddit",
        "Author",
        "Score",
        "Comments",
        "Keyword",
        "SERP Position",
        "Est. Traffic",
        "AI Reply",
        "Reply Status",
        "Comment Status",
        "Order ID",
        "Reddit Comment ID",
        "Current Rank",
        "Current Score",
        "Created At",
      ];

       // Create CSV rows
       const csvRows = [
         headers.join(","),
         ...data.map((row: any) => {
           return [
             row.source || "",
             row.threadUrl || "",
             `"${(row.threadTitle || "").replace(/"/g, '""')}"`,
             `"${(row.subreddit || "").replace(/"/g, '""')}"`,
             `"${(row.author || "").replace(/"/g, '""')}"`,
             row.score || 0,
             row.numComments || 0,
             `"${(row.keyword || "").replace(/"/g, '""')}"`,
             row.serpPosition || "",
             row.estimatedTraffic || 0,
             `"${(row.aiReply || "").replace(/"/g, '""')}"`,
             row.isReplied ? "Replied" : "Not Replied",
             `"${(row.commentStatus || "").replace(/"/g, '""')}"`,
             row.orderId || "",
             row.redditCommentId || "",
             row.currentRank || "",
             row.currentScore || "",
             row.createdAt ? new Date(row.createdAt).toISOString() : "",
           ].join(",");
         }),
       ];

      const csvContent = csvRows.join("\n");

      // Create blob and download
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${project.name.replace(/[^a-z0-9]/gi, "_")}_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("CSV exported successfully!");
    } catch (err) {
      console.error("CSV export error:", err);
      toast.error("Failed to export CSV");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <div className="mb-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                {project.name}
              </h1>
              {project.testMode && (
                <span className="inline-flex items-center rounded-md bg-orange-50 dark:bg-orange-950/30 px-2 py-1 text-xs font-medium text-orange-700 dark:text-orange-400 ring-1 ring-inset ring-orange-700/10 dark:ring-orange-400/20">
                  Test Mode
                </span>
              )}
            </div>
            {project.description && (
              <p className="text-xs text-muted-foreground/80 mb-4 max-w-2xl truncate overflow-hidden">
                {project.description}
              </p>
            )}
            <div className="flex items-center gap-4">
              <p className="text-xs text-muted-foreground">
                Created {getRelativeTime(project.createdAt)}
              </p>
              {project.testMode && (
                <p className="text-xs text-orange-600 dark:text-orange-400 font-medium">
                  No credits charged • Sample data
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!canShare}
                        >
                          {copied ? (
                            <>
                              <Check className="h-4 w-4 mr-2" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Share2 className="h-4 w-4 mr-2" />
                              Share
                            </>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      {canShare && (
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuItem onClick={handleCopyShareLink} className="cursor-pointer">
                            <Link2 className="h-4 w-4 mr-2" />
                            Copy Share Link
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={handleExportCSV} disabled={isExporting} className="cursor-pointer">
                            {isExporting ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4 mr-2" />
                            )}
                            {isExporting ? "Exporting..." : "Export Data to CSV"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      )}
                    </DropdownMenu>
                  </div>
                </TooltipTrigger>
                {!canShare && (
                  <TooltipContent>
                    <p className="text-xs">
                      Upgrade to Scale or Enterprise to share reports and unlock CSV data export
                    </p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettingsModal(true)}
            >
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      <ProjectSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        onSave={handleSaveSettings}
        project={project}
      />
    </>
  );
}