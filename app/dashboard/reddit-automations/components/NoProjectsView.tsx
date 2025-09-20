"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import MultiStepScanModal from "./MultiStepScanModal";

interface NoProjectsViewProps {
  onProjectCreated?: () => void;
  hasExistingProjects?: boolean;
  onBackToProjects?: () => void;
}

export default function NoProjectsView({
  onProjectCreated,
  hasExistingProjects = false,
  onBackToProjects
}: NoProjectsViewProps) {
  const [activeTab, setActiveTab] = useState("domains");
  const [domains, setDomains] = useState("");
  const [keywords, setKeywords] = useState("");
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Parse input based on active tab
  const inputList = useMemo(() => {
    const input = activeTab === "domains" ? domains : keywords;
    return input
      .split('\n')
      .map(item => item.trim())
      .filter(item => item.length > 0);
  }, [activeTab, domains, keywords]);

  const handleStartScan = () => {
    if (inputList.length === 0) {
      const inputType = activeTab === "domains" ? "domain" : "keyword";
      toast.error(`Please enter at least one ${inputType} to scan`);
      return;
    }
    setIsConfigModalOpen(true);
  };

  const handleProjectCreated = () => {
    // Reset form
    setDomains("");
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
            Track Reddit threads that rank<br />for your domains
          </h1>
          <p className="mx-auto max-w-xl text-balance text-xs leading-relaxed text-muted-foreground md:text-sm">
            Monitor domains automatically. We'll find high-intent keywords, locate ranking Reddit conversations, and prepare AI-ready replies.
          </p>
        </div>

        {/* Input Form */}
        <div className="w-full max-w-xl space-y-4 text-left">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4 w-fit rounded-none bg-transparent border-b border-border p-0 h-auto mx-auto">
              <TabsTrigger
                value="domains"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground data-[state=active]:text-primary"
              >
                Domains
              </TabsTrigger>
              <TabsTrigger
                value="keywords"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground data-[state=active]:text-primary"
              >
                Keywords
              </TabsTrigger>
            </TabsList>

            <TabsContent value="domains" className="space-y-2">
              <Label className="text-sm font-semibold text-foreground">Domains to track</Label>
              <Textarea
                value={domains}
                onChange={(e) => setDomains(e.target.value)}
                placeholder={`localrank.so
shopify.com
stripe.com`}
                className="min-h-[100px] resize-none text-sm placeholder:opacity-40"
              />
              <p className="text-xs text-muted-foreground">
                One domain per line. We'll discover keywords automatically from each domain.
              </p>
            </TabsContent>

            <TabsContent value="keywords" className="space-y-2">
              <Label className="text-sm font-semibold text-foreground">Keywords to track</Label>
              <Textarea
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder={`best local seo tool
rank tracker for agencies
ai search optimization`}
                className="min-h-[100px] resize-none text-sm placeholder:opacity-40"
              />
              <p className="text-xs text-muted-foreground">
                One keyword per line. We'll find Reddit threads where these keywords rank.
              </p>
            </TabsContent>
          </Tabs>

          <Button type="button" size="lg" className="w-full" onClick={handleStartScan}>
            Start Scan
          </Button>
        </div>
      </div>

      {/* Demo Video Section */}
      <div className="mt-12 p-8">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Watch how we automatically track Reddit conversations for your domains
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
            Enter domains above to start your first automation
          </p>
        </div>
      </div>

      {/* Multi-Step Scan Modal */}
      <MultiStepScanModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        initialDomains={activeTab === "domains" ? inputList : []}
        initialKeywords={activeTab === "keywords" ? inputList : []}
        inputType={activeTab === "domains" ? "domains" : "keywords"}
        onProjectCreated={handleProjectCreated}
      />
    </div>
  );
}