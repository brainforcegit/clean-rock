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
    keywords: string[];
    subreddits: string[];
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
  const [keywordInput, setKeywordInput] = useState("");
  const [subredditInput, setSubredditInput] = useState("");
  const [allowNsfw, setAllowNsfw] = useState(false);

  // Initialize form with editing data or reset for new monitor
  React.useEffect(() => {
    if (isOpen) {
      if (isEditing && editingMonitor) {
        // Pre-fill form with editing data
        setName(editingMonitor.name || "");
        setKeywordInput((editingMonitor.keywords || []).join(", "));
        setSubredditInput((editingMonitor.subreddits || []).join(", "));
        setAllowNsfw(editingMonitor.allowNsfw || false);
      } else {
        // Reset form for new monitor
        resetForm();
      }
    }
  }, [isOpen, isEditing, editingMonitor]);

  const handleSubmit = () => {
    const keywords = keywordInput
      .split(",")
      .map(k => k.trim().toLowerCase())
      .filter(k => k.length > 0);

    const subreddits = subredditInput
      .split(",")
      .map(s => s.trim().toLowerCase().replace(/^r\//, ""))
      .filter(s => s.length > 0);

    if (!name.trim() || keywords.length === 0 || subreddits.length === 0) {
      return;
    }

    onSubmit({
      name: name.trim(),
      keywords,
      subreddits,
      allowNsfw,
    });
  };

  const resetForm = () => {
    setName("");
    setKeywordInput("");
    setSubredditInput("");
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


          {/* Keywords */}
          <div className="space-y-2">
            <Label htmlFor="keywords">Keywords to Monitor *</Label>
            <p className="text-sm text-muted-foreground">
              Enter keywords separated by commas (e.g., rank tracking software, seo tools)
            </p>
            <Input
              id="keywords"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="e.g., rank tracking software, seo tools"
              disabled={isCreating}
            />
          </div>

          {/* Target Subreddits */}
          <div className="space-y-2">
            <Label htmlFor="subreddits">Target Subreddits *</Label>
            <p className="text-sm text-muted-foreground">
              Enter subreddits separated by commas. Use "seo, marketing, webdev" not "r/seo, r/marketing"
            </p>
            <Input
              id="subreddits"
              value={subredditInput}
              onChange={(e) => setSubredditInput(e.target.value)}
              placeholder="e.g., seo, marketing, webdev"
              disabled={isCreating}
            />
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
            disabled={isCreating || !name.trim() || !keywordInput.trim() || !subredditInput.trim()}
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