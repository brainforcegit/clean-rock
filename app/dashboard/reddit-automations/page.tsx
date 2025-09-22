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
      <div className="container mx-auto max-w-6xl pl-12 pr-4 py-6">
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
    <div className="container mx-auto max-w-6xl pl-12 pr-4 py-6">
      <div className="flex max-w-3xl flex-col items-start gap-8 text-left">
        {/* Hero Section */}
        <div className="space-y-2">
          <h1 className="text-balance text-xl font-bold tracking-tighter text-foreground md:text-3xl lg:text-4xl leading-tight mt-8">
            Find Reddit threads that rank
            <br />
            for your keywords
          </h1>
          <p className="mx-auto max-w-xl text-balance text-sm text-muted-foreground">
            Enter your keywords and we'll find ranking Reddit conversations
            where you can engage with AI-ready replies.
          </p>
        </div>

        {/* Input Form */}
        <div className="flex flex-row justify-start items-end gap-x-3 text-left">
          <div className="">
            <Label className="text-sm font-medium opacity-70 mb-1 text-foreground">
              Keywords to track
            </Label>
            <Input
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="rank tracking software, seo tool, keyword tracker"
              className="text-sm h-10 placeholder:opacity-40 w-[450px]"
            />
            {/*<p className="text-xs text-muted-foreground">
              Separate keywords with commas. We'll find Reddit threads where
              these keywords rank.
            </p>*/}
          </div>

          <div className="">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={handleStartScan}
            >
              Start Scan
            </Button>
          </div>
        </div>
      </div>

      <Separator className="mt-10 bg-foreground/30" />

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
