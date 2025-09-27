"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRedditProjects } from "./logic/useRedditAutomations";
import SimpleScanModal from "./components/SimpleScanModal";
import ProjectsInlineList from "./components/ProjectsInlineList";
import { Separator } from "@/components/ui/separator";

export default function RedditAutomationsPage() {
  const [keywords, setKeywords] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const convexUser = useCurrentConvexUser();
  const projects = useRedditProjects(convexUser?._id);

  // Parse keywords from comma-separated input
  const keywordList = useMemo(() => {
    return keywords
      .split(",")
      .map((keyword) => keyword.trim())
      .filter((keyword) => keyword.length > 0);
  }, [keywords]);

  const handleStartScan = () => {
    if (keywordList.length === 0) {
      toast.error("Please enter at least one keyword to scan");
      return;
    }
    setIsModalOpen(true);
  };

  const handleProjectCreated = () => {
    // Reset form and close modal
    setKeywords("");
    setIsModalOpen(false);
  };

  // Show loading state while user or projects are loading
  if (!convexUser || projects === undefined) {
    return (
      <div className="container mx-auto max-w-6xl px-4 md:px-6 py-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-sm text-muted-foreground">Loading projects...</p>
          </div>
        </div>
      </div>
    );
  }

  const hasProjects = projects && projects.length > 0;

  return (
    <div className="container mx-auto max-w-6xl px-4 md:px-6 py-2">
      {/* Projects List - Always show to handle empty state */}
      <ProjectsInlineList />

      {/* Simple Scan Modal */}
      <SimpleScanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        keywords={keywordList}
        onProjectCreated={handleProjectCreated}
      />
    </div>
  );
}
