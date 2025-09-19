"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";

import ScanConfigModal from "./components/ScanConfigModal";

export default function RedditAutomationsLander() {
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

  const handleConfirmScan = async (config: { projectName: string; domains: string[]; testMode: boolean; additionalNotes?: string }) => {
    console.log("Starting scan with config:", config);
    const inputType = activeTab === "domains" ? "domain" : "keyword";
    const count = activeTab === "domains" ? config.domains.length : inputList.length;
    toast.success(`Started ${config.testMode ? 'test' : 'production'} scan for project "${config.projectName}" with ${count} ${inputType}(s)`);
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 text-center">
        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary mt-8">
            Reddit Automations
          </span>
          <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl lg:text-4xl leading-tight">
            Track Reddit threads that rank<br />for your domains
          </h1>
          <p className="mx-auto max-w-xl text-balance text-xs leading-relaxed text-muted-foreground md:text-sm">
            Monitor domains automatically. We'll find high-intent keywords, locate ranking Reddit conversations, and prepare AI-ready replies.
          </p>
        </div>

        <div className="w-full max-w-xl space-y-4 text-left">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4 w-fit rounded-none bg-transparent border-b border-border p-0 h-auto mx-auto">
              <TabsTrigger value="domains" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground data-[state=active]:text-primary">Domains</TabsTrigger>
              <TabsTrigger value="keywords" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground data-[state=active]:text-primary">Keywords</TabsTrigger>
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
              <p className="text-xs text-muted-foreground">One domain per line. We'll discover keywords automatically from each domain.</p>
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
              <p className="text-xs text-muted-foreground">One keyword per line. We'll find Reddit threads where these keywords rank.</p>
            </TabsContent>
          </Tabs>

          <Button type="button" size="lg" className="w-full" onClick={handleStartScan}>
            Start Scan
          </Button>
        </div>
      </div>

      <div className="mt-12 p-8">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-foreground leading-tight">See Reddit Automations in Action</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Watch how we automatically track Reddit conversations for your domains
            </p>
          </div>

          <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
            <iframe
              src="https://www.youtube.com/embed/Yv4_SC8h7MI?autoplay=1&mute=1&start=3&controls=1&modestbranding=1&rel=0"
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

      {/* Scan Configuration Modal */}
      <ScanConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        domains={inputList}
        inputType={activeTab === "domains" ? "domains" : "keywords"}
        onStartScan={handleConfirmScan}
      />
    </div>
  );
}
