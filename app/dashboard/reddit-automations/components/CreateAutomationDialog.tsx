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
import { Badge } from "@/components/ui/badge";
import { Plus, X } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  userId?: Id<"users">;
}

export default function CreateAutomationDialog({ open, onOpenChange, userId }: Props) {
  const { createPlaybook } = useRedditPlaybookMutations();
  const [name, setName] = React.useState("");
  const [subreddits, setSubreddits] = React.useState<string[]>([""]);
  const [keywords, setKeywords] = React.useState<string[]>([""]);
  const [allowNsfw, setAllowNsfw] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const reset = () => {
    setName("");
    setSubreddits([""]);
    setKeywords([""]);
    setAllowNsfw(false);
  };

  const addSubreddit = () => {
    setSubreddits([...subreddits, ""]);
  };

  const removeSubreddit = (index: number) => {
    if (subreddits.length > 1) {
      setSubreddits(subreddits.filter((_, i) => i !== index));
    }
  };

  const updateSubreddit = (index: number, value: string) => {
    const newSubreddits = [...subreddits];
    newSubreddits[index] = value;
    setSubreddits(newSubreddits);
  };

  const addKeyword = () => {
    setKeywords([...keywords, ""]);
  };

  const removeKeyword = (index: number) => {
    if (keywords.length > 1) {
      setKeywords(keywords.filter((_, i) => i !== index));
    }
  };

  const updateKeyword = (index: number, value: string) => {
    const newKeywords = [...keywords];
    newKeywords[index] = value;
    setKeywords(newKeywords);
  };

  const onSubmit = async () => {
    if (!userId) return;

    const cleanSubreddits = subreddits.map(s => s.trim()).filter(Boolean);
    const cleanKeywords = keywords.map(k => k.trim()).filter(Boolean);

    if (!name.trim() || cleanSubreddits.length === 0 || cleanKeywords.length === 0) {
      return;
    }

    setSubmitting(true);
    try {
      await createPlaybook({
        userId,
        name: name.trim(),
        description: `Monitoring ${cleanSubreddits.join(", ")} for ${cleanKeywords.join(", ")}`,
        includeSubreddits: cleanSubreddits,
        excludeSubreddits: [],
        keywords: cleanKeywords,
        allowNsfw,
        status: "active",
        completionTrigger: "DONE",
      });
      reset();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  const isValid = name.trim() &&
    subreddits.some(s => s.trim()) &&
    keywords.some(k => k.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Reddit Automation</DialogTitle>
          <DialogDescription>
            Set up monitoring for specific subreddits and keywords to find relevant conversations.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Name */}
          <div className="grid gap-2">
            <Label htmlFor="name">Automation Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., AI Product Outreach"
              className="border-dashed border-primary focus:border-solid"
            />
          </div>

          {/* Subreddits */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Subreddits to Monitor</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSubreddit}
                className="h-6 px-2 text-xs"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {subreddits.map((subreddit, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={subreddit}
                    onChange={(e) => updateSubreddit(index, e.target.value)}
                    placeholder="e.g., ChatGPT"
                    className="flex-1"
                  />
                  {subreddits.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSubreddit(index)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Enter subreddit names without r/ prefix. We'll monitor posts and comments in these communities.
              </p>
            </div>
          </div>

          {/* Keywords */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Keywords to Track</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addKeyword}
                className="h-6 px-2 text-xs"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {keywords.map((keyword, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={keyword}
                    onChange={(e) => updateKeyword(index, e.target.value)}
                    placeholder="e.g., ChatGPT, RAG, MLOps"
                    className="flex-1"
                  />
                  {keywords.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeKeyword(index)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Enter keywords or phrases. Single words match whole words; phrases match as substrings.
              </p>
            </div>
          </div>

          {/* Preview */}
          {(name || subreddits.some(s => s.trim()) || keywords.some(k => k.trim())) && (
            <div className="grid gap-2">
              <Label>Preview</Label>
              <div className="p-3 bg-muted rounded-lg space-y-2">
                {name && (
                  <div>
                    <span className="text-xs text-muted-foreground">Name:</span>
                    <Badge variant="secondary" className="ml-2">{name}</Badge>
                  </div>
                )}
                {subreddits.some(s => s.trim()) && (
                  <div>
                    <span className="text-xs text-muted-foreground">Subreddits:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {subreddits.filter(s => s.trim()).map((sub, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          r/{sub}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {keywords.some(k => k.trim()) && (
                  <div>
                    <span className="text-xs text-muted-foreground">Keywords:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {keywords.filter(k => k.trim()).map((kw, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {kw}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* NSFW Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="nsfw">Include NSFW Content</Label>
              <p className="text-xs text-muted-foreground">
                When disabled, NSFW subreddits and content will be skipped
              </p>
            </div>
            <Switch
              id="nsfw"
              checked={allowNsfw}
              onCheckedChange={setAllowNsfw}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={!isValid || submitting || !userId}>
            {submitting ? "Creating..." : "Create Automation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}