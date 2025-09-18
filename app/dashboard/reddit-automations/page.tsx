"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import type { Id } from "../../../convex/_generated/dataModel";
import { useRedditPlaybooks, useRedditPlaybookMutations } from "@/logic/useRedditAutomations";
import AutomationCard from "./components/AutomationCard";
import { Skeleton } from "@/components/ui/skeleton";

export default function RedditAutomationsLander() {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbooks = useRedditPlaybooks(userId);
  const { createPlaybook } = useRedditPlaybookMutations();

  const [seedKeywords, setSeedKeywords] = useState("");
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [about, setAbout] = useState("");
  const [subs, setSubs] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") setOpen(true);
  };

  const onCreate = async () => {
    if (!userId) return;
    setSubmitting(true);
    try {
      const keywords = seedKeywords.split(",").map(k => k.trim()).filter(Boolean);
      const includeSubreddits = subs.split(",").map(s => s.trim()).filter(Boolean);
      const desc = [company && `Company: ${company}`, website && `Website: ${website}`, about && `About: ${about}`].filter(Boolean).join("\n");
      const name = company ? `${company} — Reddit` : `Reddit Automation (${keywords.slice(0,3).join(", ")})`;
      const id = await createPlaybook({
        userId,
        name,
        description: desc || undefined,
        includeSubreddits,
        excludeSubreddits: [],
        keywords,
        allowNsfw: false,
        status: "active",
        completionTrigger: "DONE",
      } as any);
      setSeedKeywords("");
      setCompany("");
      setWebsite("");
      setAbout("");
      setSubs("");
      setOpen(false);
      router.push(`/dashboard/reddit-automations/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <Image src="/favicon.ico" alt="trackings.ai" width={40} height={40} className="rounded" />
          <h1 className="text-3xl font-semibold tracking-tight">Reddit Automations</h1>
        </div>
        <p className="max-w-2xl mx-auto text-sm sm:text-base text-muted-foreground">
          Discover conversations where your brand should engage. Tell us the keywords you care about and we’ll build a playbook that monitors the right subreddits and alerts your team.
        </p>
      </div>

      <div className="max-w-3xl mx-auto w-full">
        <div className="rounded-2xl border border-dashed border-primary/60 bg-primary/10 px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-3 shadow-sm">
          <Input
            value={seedKeywords}
            onChange={(e) => setSeedKeywords(e.target.value)}
            onKeyDown={onEnter}
            placeholder="Keywords, separated by commas"
            className="flex-1 h-11 text-base"
          />
          <Button size="lg" onClick={() => setOpen(true)} disabled={!seedKeywords.trim()} className="w-full sm:w-auto">
            Start automation
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground text-center sm:text-left">
          Example: <span className="font-medium text-foreground">"ChatGPT prompts, AI agents, RAG"</span>
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Active automations</h2>
          {playbooks && playbooks.length > 0 && (
            <span className="text-xs text-muted-foreground">{playbooks.length} total</span>
          )}
        </div>
        <div className="space-y-3">
          {playbooks === undefined ? (
            Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-16 rounded-xl" />))
          ) : playbooks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-muted-foreground/40 py-10 text-center text-sm text-muted-foreground">
              No automations yet. Add your first keywords above to get started.
            </div>
          ) : (
            playbooks.map(({ playbook, stats }) => (
              <AutomationCard
                key={playbook._id}
                automation={playbook}
                stats={stats}
                onSelect={() => router.push(`/dashboard/reddit-automations/${playbook._id}`)}
              />
            ))
          )}
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set up your Reddit automation</DialogTitle>
            <DialogDescription>Share a bit about your business and target subreddits. We’ll create the automation now.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>Company name</Label>
              <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme AI" />
            </div>
            <div className="grid gap-2">
              <Label>Website</Label>
              <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://example.com" />
            </div>
            <div className="grid gap-2">
              <Label>About your product/service</Label>
              <Textarea value={about} onChange={(e) => setAbout(e.target.value)} placeholder="What you do, ICP, value props..." />
            </div>
            <div className="grid gap-2">
              <Label>Target subreddits</Label>
              <Input value={subs} onChange={(e) => setSubs(e.target.value)} placeholder="ChatGPT, MachineLearning" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={onCreate} disabled={submitting || !seedKeywords.trim()}>Create automation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
