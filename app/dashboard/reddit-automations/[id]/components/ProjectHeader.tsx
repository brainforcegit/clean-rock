"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Settings, Share2, Check } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useUpdateProjectSettings } from "../../logic/useRedditAutomations";
import { Id } from "../../../../../convex/_generated/dataModel";
import ProjectSettingsModal from "../../components/ProjectSettingsModal";
import { toast } from "sonner";

interface ProjectHeaderProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    createdAt: number;
    testMode?: boolean;
  };
}

export default function ProjectHeader({ project }: ProjectHeaderProps) {
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const convexUser = useCurrentConvexUser();
  const updateProjectSettings = useUpdateProjectSettings();

  const handleSaveSettings = async (data: { name: string; description: string }) => {
    if (!convexUser) {
      throw new Error("User not authenticated");
    }

    await updateProjectSettings({
      projectId: project._id as Id<"redditAutomationProjects">,
      userId: convexUser._id,
      name: data.name,
      description: data.description,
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

  const handleShare = async () => {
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
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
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