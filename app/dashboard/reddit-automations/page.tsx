"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import ScanConfigModal from "./components/ScanConfigModal";

export default function RedditAutomationsLander() {
  const [domains, setDomains] = useState("");
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Parse domains from textarea
  const domainsList = useMemo(() => {
    return domains
      .split('\n')
      .map(d => d.trim())
      .filter(d => d.length > 0);
  }, [domains]);

  const handleStartScan = () => {
    if (domainsList.length === 0) {
      toast.error("Please enter at least one domain to scan");
      return;
    }
    setIsConfigModalOpen(true);
  };

  const handleConfirmScan = async (config: { domains: string[]; testMode: boolean; additionalNotes?: string }) => {
    console.log("Starting scan with config:", config);
    toast.success(`Started ${config.testMode ? 'test' : 'production'} scan for ${config.domains.length} domain(s)`);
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
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Domains to track</label>
            <Textarea
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              placeholder={`localrank.so
shopify.com
stripe.com`}
              className="min-h-[100px] resize-none text-sm placeholder:opacity-40"
            />
            <p className="text-xs text-muted-foreground">One domain per line. We'll handle normalization automatically.</p>
          </div>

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
        domains={domainsList}
        onStartScan={handleConfirmScan}
      />
    </div>
  );
}
