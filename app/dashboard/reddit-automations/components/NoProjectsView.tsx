"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import SimpleScanModal from "./SimpleScanModal";

interface NoProjectsViewProps {
  onProjectCreated?: () => void;
  hasExistingProjects?: boolean;
  onBackToProjects?: () => void;
}

export default function NoProjectsView({
  onProjectCreated,
  hasExistingProjects = false,
  onBackToProjects,
}: NoProjectsViewProps) {
  const [keywords, setKeywords] = useState("");
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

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
    setIsConfigModalOpen(true);
  };

  const handleProjectCreated = () => {
    // Reset form
    setKeywords("");
    setIsConfigModalOpen(false);

    // Notify parent that a project was created
    onProjectCreated?.();
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      {/* Back to Projects Button */}
      {hasExistingProjects && onBackToProjects && (
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={onBackToProjects}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Projects
          </Button>
        </div>
      )}

      <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 text-center">
        {/* Hero Section */}
        <div className="space-y-2">
          <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl lg:text-4xl leading-tight mt-8">
            Track Reddit threads that rank
            <br />
            for your keywords
          </h1>
          <p className="mx-auto max-w-xl text-balance text-xs leading-relaxed text-muted-foreground md:text-sm">
            Enter your keywords and we'll find ranking Reddit conversations
            where you can engage with AI-ready replies.
          </p>
        </div>

        {/* Input Form */}
        <div className="w-full max-w-xl space-y-4 text-left">
          <div className="space-y-2">
            <Label className="text-sm font-semibold text-foreground">
              Keywords to track
            </Label>
            <Input
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="rank tracking software, seo tool, keyword tracker"
              className="text-sm placeholder:opacity-40"
            />
            <p className="text-xs text-muted-foreground">
              Separate keywords with commas. We'll find Reddit threads where these keywords rank.
            </p>
          </div>

          <div className="space-y-4">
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

      {/* Demo Video Section */}
      <div className="mt-12 p-8">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Watch how we automatically track Reddit conversations for your
              domains
            </p>
          </div>

          <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
            <iframe
              src="https://www.youtube.com/embed/Yv4_SC8h7MI?autoplay=1&mute=1&start=3&controls=1&modestbranding=1&rel=0&loop=1&playlist=Yv4_SC8h7MI"
              title="Reddit Automations Demo"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Enter keywords above to start your first automation
          </p>
        </div>
      </div>

      {/* Simple Scan Modal */}
      <SimpleScanModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        keywords={keywordList}
        onProjectCreated={handleProjectCreated}
      />
    </div>
  );
}
