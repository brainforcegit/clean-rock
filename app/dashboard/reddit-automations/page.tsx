"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import type { Id } from "../../../convex/_generated/dataModel";
import { useDeletePlaybook, useRedditPlaybooks, useRerunDiscovery } from "@/logic/useRedditAutomations";
import AutomationCard from "./components/AutomationCard";
import ScanConfigModal from "./components/ScanConfigModal";

export default function RedditAutomationsLander() {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbooks = useRedditPlaybooks(userId);
  const rerunDiscovery = useRerunDiscovery();
  const deletePlaybook = useDeletePlaybook();

  const [domains, setDomains] = useState("");
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const hasPlaybooks = useMemo(() => (playbooks?.length ?? 0) > 0, [playbooks]);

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
    // TODO: Integrate with actual scan logic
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

      {playbooks === undefined ? (
        <div className="flex gap-4 overflow-x-auto pb-2 mt-12">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-80 flex-shrink-0 rounded-lg" />
          ))}
        </div>
      ) : playbooks.length === 0 ? (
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
      ) : (
        <section className="mx-auto mt-12 w-full space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Active Automations</h2>
            <span className="text-sm text-muted-foreground">{playbooks.length} active</span>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {playbooks.map(({ playbook, stats }) => (
              <div key={playbook._id} className="w-80 flex-shrink-0">
                <AutomationCard
                  automation={playbook}
                  stats={stats}
                  onSelect={() => router.push(`/dashboard/reddit-automations/${playbook._id}`)}
                  onRerun={async () => {
                    try {
                      await rerunDiscovery({ playbookId: playbook._id, userId: playbook.userId });
                      toast.success("Discovery job triggered");
                    } catch (error) {
                      console.error(error);
                      toast.error(error instanceof Error ? error.message : "Failed to rerun discovery");
                    }
                  }}
                  onDelete={async () => {
                    try {
                      await deletePlaybook({ playbookId: playbook._id, userId: playbook.userId });
                      toast.success("Automation deleted");
                    } catch (error) {
                      console.error(error);
                      toast.error(error instanceof Error ? error.message : "Failed to delete automation");
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </section>
      )}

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
