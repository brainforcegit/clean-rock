"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useRedditPlaybookMutations } from "@/logic/useRedditAutomations";
import type { Id } from "../../../../convex/_generated/dataModel";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  userId?: Id<"users">;
}

export default function CreatePlaybookDialog({ open, onOpenChange, userId }: Props) {
  const { createPlaybook } = useRedditPlaybookMutations();
  const [name, setName] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [subs, setSubs] = React.useState("");
  const [excludeSubs, setExcludeSubs] = React.useState("");
  const [keywords, setKeywords] = React.useState("");
  const [allowNsfw, setAllowNsfw] = React.useState(false);
  const [completionTrigger, setCompletionTrigger] = React.useState("DONE");
  const [submitting, setSubmitting] = React.useState(false);

  const reset = () => {
    setName("");
    setDesc("");
    setSubs("");
    setExcludeSubs("");
    setKeywords("");
    setAllowNsfw(false);
    setCompletionTrigger("DONE");
  };

  const onSubmit = async () => {
    if (!userId) return;
    setSubmitting(true);
    try {
      await createPlaybook({
        userId,
        name: name.trim() || "Untitled Playbook",
        description: desc.trim() || undefined,
        includeSubreddits: subs
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        excludeSubreddits: excludeSubs
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        keywords: keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        allowNsfw,
        status: "active",
        completionTrigger: completionTrigger.trim() || "DONE",
      });
      reset();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Reddit Playbook</DialogTitle>
          <DialogDescription>Choose subreddits, keywords, and Discord routing.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., AI Outreach" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Internal notes" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="subs">Include subreddits</Label>
            <Input id="subs" value={subs} onChange={(e) => setSubs(e.target.value)} placeholder="ChatGPT, MachineLearning" />
            <p className="text-xs text-muted-foreground">Comma-separated subreddit slugs without the r/ prefix. Example: ChatGPT, MachineLearning. Case-insensitive.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="exsubs">Exclude subreddits (optional)</Label>
            <Input id="exsubs" value={excludeSubs} onChange={(e) => setExcludeSubs(e.target.value)} placeholder="technology" />
            <p className="text-xs text-muted-foreground">Comma-separated. Useful for muting noisy communities.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="keywords">Keywords</Label>
            <Input id="keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="ChatGPT, RAG, MLOps" />
            <p className="text-xs text-muted-foreground">Comma-separated keywords. Single words match whole words; phrases match as substrings.</p>
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="nsfw">Allow NSFW</Label>
              <p className="text-xs text-muted-foreground">Skip NSFW subreddits when off.</p>
            </div>
            <Switch id="nsfw" checked={allowNsfw} onCheckedChange={setAllowNsfw} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="trigger">Completion trigger (exact match)</Label>
            <Input id="trigger" value={completionTrigger} onChange={(e) => setCompletionTrigger(e.target.value)} placeholder="DONE" />
            <p className="text-xs text-muted-foreground">When a Discord reply equals this word (e.g., DONE), the ticket is marked completed.</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={onSubmit} disabled={!userId || submitting}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
