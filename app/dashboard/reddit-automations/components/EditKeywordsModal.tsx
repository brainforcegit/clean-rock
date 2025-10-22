"use client";

import React, { useState, useEffect } from "react";
import { X, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRescanProject, useUpdateProjectKeywords } from "../logic/useRedditAutomations";
import { Id } from "../../../../convex/_generated/dataModel";

interface KeywordData {
  keyword: string;
  searchVolume: number;
  source?: "original" | "openrouter";
}

interface EditKeywordsModalProps {
  isOpen: boolean;
  onClose: () => void;
  keywords: KeywordData[];
  projectId: Id<"redditAutomationProjects">;
  projectName: string;
  onKeywordsUpdated?: () => void;
}

export default function EditKeywordsModal({
  isOpen,
  onClose,
  keywords,
  projectId,
  projectName,
  onKeywordsUpdated,
}: EditKeywordsModalProps) {
  const convexUser = useCurrentConvexUser();
  const rescanProject = useRescanProject();
  const updateProjectKeywords = useUpdateProjectKeywords();
  const [keywordText, setKeywordText] = useState("");
  const [isRescanning, setIsRescanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && keywords) {
      // Initialize with existing keywords as comma-separated text
      setKeywordText(keywords.map(k => k.keyword).join(", "));
    }
  }, [isOpen, keywords]);

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleSave = async () => {
    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    // Parse keywords from text
    const keywordList = keywordText
      .split(",")
      .map(k => k.trim())
      .filter(k => k.length > 0);

    if (keywordList.length === 0) {
      toast.error("Please enter at least one keyword");
      return;
    }

    setIsSaving(true);
    try {
      await updateProjectKeywords({
        projectId,
        userId: convexUser._id,
        keywords: keywordList,
      });
      toast.success("Keywords updated successfully");
      onKeywordsUpdated?.();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update keywords");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRescan = async () => {
    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    setIsRescanning(true);
    try {
      await rescanProject({ projectId, userId: convexUser._id });
      toast.success("Rescan started successfully");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start rescan");
    } finally {
      setIsRescanning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-[600px] max-h-[80vh] bg-background border border-border rounded-lg shadow-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Edit Keywords</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {projectName}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6 space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Keywords (comma-separated)
            </label>
            <Textarea
              value={keywordText}
              onChange={(e) => setKeywordText(e.target.value)}
              placeholder="e.g., keyword1, keyword2, keyword3"
              className="min-h-[100px]"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Separate multiple keywords with commas
            </p>
          </div>

          {keywords.length > 0 && (
            <div>
              <label className="text-sm font-medium mb-2 block">
                Current Keywords ({keywords.length})
              </label>
              <div className="flex flex-wrap gap-2 p-3 bg-muted/30 rounded-md">
                {keywords.map((keyword, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="text-sm px-2 py-1 h-auto"
                  >
                    {keyword.keyword}
                    {keyword.searchVolume > 0 && (
                      <span className="ml-1 text-xs opacity-70">
                        ({formatNumber(keyword.searchVolume)}/mo)
                      </span>
                    )}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-muted/20">
          <div className="text-sm text-muted-foreground">
            Keywords: {keywordText.split(",").filter(k => k.trim().length > 0).length}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose} disabled={isSaving || isRescanning}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving || isRescanning}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
            <Button 
              onClick={async () => {
                await handleSave();
                await handleRescan();
              }}
              disabled={isSaving || isRescanning}
            >
              {isRescanning ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Save & Rescan
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

