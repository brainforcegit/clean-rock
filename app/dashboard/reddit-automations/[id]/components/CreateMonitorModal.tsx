"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { X, Plus } from "lucide-react";

interface CreateMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description?: string;
    keywords: string[];
    subreddits: string[];
    excludeSubreddits?: string[];
    allowNsfw?: boolean;
  }) => void;
  isCreating: boolean;
  projectKeywords: string[];
  editingMonitor?: any;
  isEditing?: boolean;
}

export default function CreateMonitorModal({
  isOpen,
  onClose,
  onSubmit,
  isCreating,
  projectKeywords,
  editingMonitor,
  isEditing = false,
}: CreateMonitorModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [subreddits, setSubreddits] = useState<string[]>([]);
  const [subredditInput, setSubredditInput] = useState("");
  const [excludeSubreddits, setExcludeSubreddits] = useState<string[]>([]);
  const [excludeInput, setExcludeInput] = useState("");
  const [allowNsfw, setAllowNsfw] = useState(false);

  // Initialize form with editing data or reset for new monitor
  React.useEffect(() => {
    if (isOpen) {
      if (isEditing && editingMonitor) {
        // Debug logging to see what data we're getting
        console.log("Editing monitor data:", editingMonitor);
        console.log("Subreddits from monitor:", editingMonitor.subreddits);
        console.log("ExcludeSubreddits from monitor:", editingMonitor.excludeSubreddits);

        // Pre-fill form with editing data
        setName(editingMonitor.name || "");
        setDescription(editingMonitor.description || "");
        setKeywords(editingMonitor.keywords || []);
        setSubreddits(editingMonitor.subreddits || []);
        setExcludeSubreddits(editingMonitor.excludeSubreddits || []);
        setAllowNsfw(editingMonitor.allowNsfw || false);

        // Debug logging to see what we're setting
        console.log("Setting subreddits to:", editingMonitor.subreddits || []);
        console.log("Setting excludeSubreddits to:", editingMonitor.excludeSubreddits || []);
      } else {
        // Reset form for new monitor
        resetForm();
      }
    }
  }, [isOpen, isEditing, editingMonitor]);

  const handleSubmit = () => {
    if (!name.trim() || keywords.length === 0) {
      return;
    }

    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      keywords,
      subreddits,
      excludeSubreddits: excludeSubreddits.length > 0 ? excludeSubreddits : undefined,
      allowNsfw,
    });
  };

  const resetForm = () => {
    setName("");
    setDescription("");
    setKeywords([]);
    setKeywordInput("");
    setSubreddits([]);
    setSubredditInput("");
    setExcludeSubreddits([]);
    setExcludeInput("");
    setAllowNsfw(false);
  };

  const handleClose = () => {
    if (!isCreating) {
      // Only reset form when not editing or when specifically closing
      if (!isEditing) {
        resetForm();
      }
      onClose();
    }
  };

  const addKeyword = (keyword: string) => {
    const trimmed = keyword.trim().toLowerCase();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
    }
  };

  const removeKeyword = (keyword: string) => {
    setKeywords(keywords.filter((k) => k !== keyword));
  };

  const addSubreddit = (subreddit: string) => {
    const trimmed = subreddit.trim().toLowerCase().replace(/^r\//, "");
    if (trimmed && !subreddits.includes(trimmed)) {
      setSubreddits([...subreddits, trimmed]);
    }
  };

  const removeSubreddit = (subreddit: string) => {
    setSubreddits(subreddits.filter((s) => s !== subreddit));
  };

  const addExcludeSubreddit = (subreddit: string) => {
    const trimmed = subreddit.trim().toLowerCase().replace(/^r\//, "");
    if (trimmed && !excludeSubreddits.includes(trimmed)) {
      setExcludeSubreddits([...excludeSubreddits, trimmed]);
    }
  };

  const removeExcludeSubreddit = (subreddit: string) => {
    setExcludeSubreddits(excludeSubreddits.filter((s) => s !== subreddit));
  };

  const handleKeywordKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && keywordInput.trim()) {
      e.preventDefault();
      addKeyword(keywordInput);
      setKeywordInput("");
    }
  };

  const handleSubredditKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && subredditInput.trim()) {
      e.preventDefault();
      addSubreddit(subredditInput);
      setSubredditInput("");
    }
  };

  const handleExcludeKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && excludeInput.trim()) {
      e.preventDefault();
      addExcludeSubreddit(excludeInput);
      setExcludeInput("");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Realtime Reddit Monitor" : "Create Realtime Reddit Monitor"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update your Reddit monitor configuration."
              : "Set up automatic monitoring of Reddit for specific keywords and subreddits. You'll be charged 10 credits per post found."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Monitor Name */}
          <div className="space-y-2">
            <Label htmlFor="monitor-name">Monitor Name *</Label>
            <Input
              id="monitor-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., SEO Discussion Monitor"
              disabled={isCreating}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="monitor-description">Description</Label>
            <Textarea
              id="monitor-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description for this monitor"
              disabled={isCreating}
              rows={2}
            />
          </div>

          {/* Keywords */}
          <div className="space-y-2">
            <Label>Keywords to Monitor *</Label>
            <div className="space-y-2">
              {/* Quick add from project keywords */}
              {projectKeywords.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Quick add from project keywords:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {projectKeywords
                      .filter((k) => !keywords.includes(k.toLowerCase()))
                      .map((keyword) => (
                        <Badge
                          key={keyword}
                          variant="outline"
                          className="cursor-pointer hover:bg-accent"
                          onClick={() => addKeyword(keyword)}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          {keyword}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}

              {/* Manual keyword input */}
              <div className="flex gap-2">
                <Input
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyPress={handleKeywordKeyPress}
                  placeholder="Enter a keyword and press Enter"
                  disabled={isCreating}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (keywordInput.trim()) {
                      addKeyword(keywordInput);
                      setKeywordInput("");
                    }
                  }}
                  disabled={isCreating || !keywordInput.trim()}
                >
                  Add
                </Button>
              </div>

              {/* Selected keywords */}
              {keywords.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {keywords.map((keyword) => (
                    <Badge key={keyword} variant="default">
                      {keyword}
                      <button
                        onClick={() => removeKeyword(keyword)}
                        className="ml-2 hover:text-destructive"
                        disabled={isCreating}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Target Subreddits */}
          <div className="space-y-2">
            <Label>Target Subreddits</Label>
            <p className="text-sm text-muted-foreground">
              Leave empty to monitor all subreddits, or specify subreddits to focus on
            </p>
            <div className="flex gap-2">
              <Input
                value={subredditInput}
                onChange={(e) => setSubredditInput(e.target.value)}
                onKeyPress={handleSubredditKeyPress}
                placeholder="e.g., seo, marketing, webdev (without r/)"
                disabled={isCreating}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (subredditInput.trim()) {
                    addSubreddit(subredditInput);
                    setSubredditInput("");
                  }
                }}
                disabled={isCreating || !subredditInput.trim()}
              >
                Add
              </Button>
            </div>

            {subreddits.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {subreddits.map((subreddit) => (
                  <Badge key={subreddit} variant="secondary">
                    r/{subreddit}
                    <button
                      onClick={() => removeSubreddit(subreddit)}
                      className="ml-2 hover:text-destructive"
                      disabled={isCreating}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            {/* Debug info */}
            {isEditing && (
              <div className="text-xs text-muted-foreground">
                Debug: Current subreddits state: {JSON.stringify(subreddits)}
              </div>
            )}
          </div>

          {/* Exclude Subreddits */}
          <div className="space-y-2">
            <Label>Exclude Subreddits</Label>
            <p className="text-sm text-muted-foreground">
              Subreddits to skip (e.g., off-topic or problematic communities)
            </p>
            <div className="flex gap-2">
              <Input
                value={excludeInput}
                onChange={(e) => setExcludeInput(e.target.value)}
                onKeyPress={handleExcludeKeyPress}
                placeholder="e.g., politics, memes (without r/)"
                disabled={isCreating}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (excludeInput.trim()) {
                    addExcludeSubreddit(excludeInput);
                    setExcludeInput("");
                  }
                }}
                disabled={isCreating || !excludeInput.trim()}
              >
                Add
              </Button>
            </div>

            {excludeSubreddits.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {excludeSubreddits.map((subreddit) => (
                  <Badge key={subreddit} variant="destructive">
                    r/{subreddit}
                    <button
                      onClick={() => removeExcludeSubreddit(subreddit)}
                      className="ml-2 hover:text-destructive-foreground"
                      disabled={isCreating}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* NSFW Content */}
          <div className="flex items-center space-x-2">
            <Switch
              id="allow-nsfw"
              checked={allowNsfw}
              onCheckedChange={setAllowNsfw}
              disabled={isCreating}
            />
            <Label htmlFor="allow-nsfw">Include NSFW content</Label>
          </div>

          {/* Cost Information - only show for new monitors */}
          {!isEditing && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Cost Information</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Monitors run automatically every 1 minute (testing mode)</li>
                <li>• You are charged 10 credits per Reddit post found</li>
                <li>• Monitoring stops if you run out of credits</li>
                <li>• You can pause/resume monitors at any time</li>
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isCreating}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isCreating || !name.trim() || keywords.length === 0}
          >
            {isCreating
              ? (isEditing ? "Updating..." : "Creating...")
              : (isEditing ? "Update Monitor" : "Create Monitor")
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}