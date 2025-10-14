"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Building2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

interface ProjectSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; description: string; customWritingInstructions: string | undefined }) => Promise<void>;
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
    testMode?: boolean;
  };
}

export default function ProjectSettingsModal({ isOpen, onClose, onSave, project }: ProjectSettingsModalProps) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const [customWritingInstructions, setCustomWritingInstructions] = useState(project.customWritingInstructions || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  
  const convexUser = useCurrentConvexUser();
  const generateBusinessDescription = useAction(api.redditAutomations.generateBusinessDescription);

  useEffect(() => {
    if (isOpen) {
      setName(project.name);
      setDescription(project.description || "");
      setCustomWritingInstructions(project.customWritingInstructions || "");
    }
  }, [isOpen, project]);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Project name is required");
      return;
    }

    setIsLoading(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        customWritingInstructions: customWritingInstructions.trim() || undefined,
      });
      onClose();
      toast.success("Project settings updated successfully!");
    } catch (error) {
      console.error("Failed to update project settings:", error);
      toast.error("Failed to update project settings. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setName(project.name);
    setDescription(project.description || "");
    setCustomWritingInstructions(project.customWritingInstructions || "");
    onClose();
  };

  const hasChanges = name.trim() !== project.name || 
    description.trim() !== (project.description || "") || 
    customWritingInstructions.trim() !== (project.customWritingInstructions || "");

  const handleAutofillDescription = async () => {
    if (!convexUser) {
      toast.error("Please ensure you are logged in");
      return;
    }

    if (!name.trim()) {
      toast.error("Project name is required for autofill");
      return;
    }

    setIsGeneratingDescription(true);
    try {
      const result = await generateBusinessDescription({
        projectName: name.trim(),
        userId: convexUser._id,
      });

      if (result.success) {
        setDescription(result.description);
        toast.success("Business description generated successfully!");
      } else {
        toast.error("Failed to generate business description");
      }
    } catch (error) {
      console.error("Failed to generate business description:", error);
      toast.error("Failed to generate business description. Please try again.");
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Project Settings
            </span>
            {hasChanges && (
              <span className="text-xs text-blue-600 font-medium">
                Unsaved changes
              </span>
            )}
          </DialogTitle>
          <DialogDescription>
            Configure project name and business description
            {project.testMode && <span className="text-orange-600"> (Test Mode)</span>}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Project Name Section */}
          <div className="space-y-3">
            <div>
              <Label htmlFor="name" className="text-sm font-medium">
                Project Name *
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Give your project a descriptive name.
              </p>
            </div>
            <Input
              id="name"
              placeholder="e.g., Local SEO Service Reddit Outreach"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Business Description Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="description" className="text-sm font-medium">
                Business Description
              </Label>
              <button
                type="button"
                onClick={handleAutofillDescription}
                disabled={isLoading || isGeneratingDescription || !name.trim()}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="h-3 w-3" />
                {isGeneratingDescription ? "Generating..." : "Autofill"}
              </button>
            </div>
            <textarea
              id="description"
              placeholder="e.g., We provide AI-powered SEO tracking and rank monitoring tools for agencies and businesses..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full h-[120px] max-h-[120px] min-h-[120px] resize-none overflow-y-auto border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading}
            />
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="text-sm text-blue-900 space-y-1.5">
                <p className="font-medium">💡 Why is this needed?</p>
                <p className="text-xs text-blue-700">This description helps our AI understand your business context to generate relevant, personalized Reddit replies that naturally promote your product or service.</p>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">
                {description.length} characters
              </span>
            </div>
          </div>

          {/* Custom Writing Instructions Section */}
          <div className="space-y-3">
            <div>
              <Label htmlFor="customWritingInstructions" className="text-sm font-medium">
                Custom Writing Instructions
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Specify how you want AI replies to sound - tone, style, focus areas, or any specific instructions for your brand voice.
              </p>
            </div>
            <textarea
              id="customWritingInstructions"
              placeholder="e.g., Write in a professional tone, avoid slang, focus on technical benefits, mention specific features..."
              value={customWritingInstructions}
              onChange={(e) => setCustomWritingInstructions(e.target.value)}
              className="w-full h-[100px] max-h-[100px] min-h-[100px] resize-none overflow-y-auto border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading}
            />
            
            {/* Quick Add Presets */}
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Quick add presets:</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCustomWritingInstructions("Sound like a helpful Reddit user who's been using this for months. Mention specific features that saved you time, use casual language like 'honestly' and 'tbh', include minor imperfections like lowercase 'i' and missing punctuation")}
                  className="px-3 py-1 text-xs bg-muted hover:bg-muted/80 rounded-full border transition-colors"
                  disabled={isLoading}
                >
                  Authentic User
                </button>
                <button
                  type="button"
                  onClick={() => setCustomWritingInstructions("Write like a tech-savvy early adopter. Mention specific integrations, compare to competitors briefly, use technical terms naturally, sound knowledgeable but not salesy")}
                  className="px-3 py-1 text-xs bg-muted hover:bg-muted/80 rounded-full border transition-colors"
                  disabled={isLoading}
                >
                  Tech Early Adopter
                </button>
                <button
                  type="button"
                  onClick={() => setCustomWritingInstructions("Sound like someone who tried everything else first. Mention frustrations with other tools, specific pain points this solved, use phrases like 'finally found something that works' and 'wish I knew about this sooner'")}
                  className="px-3 py-1 text-xs bg-muted hover:bg-muted/80 rounded-full border transition-colors"
                  disabled={isLoading}
                >
                  Frustrated → Relieved
                </button>
                <button
                  type="button"
                  onClick={() => setCustomWritingInstructions("Write like a busy professional who values efficiency. Mention time saved, ROI, specific metrics if relevant, use business language but keep it conversational, avoid jargon")}
                  className="px-3 py-1 text-xs bg-muted hover:bg-muted/80 rounded-full border transition-colors"
                  disabled={isLoading}
                >
                  Busy Professional
                </button>
                <button
                  type="button"
                  onClick={() => setCustomWritingInstructions("Sound like a skeptical user who was pleasantly surprised. Mention initial doubts, what changed your mind, specific results, use phrases like 'wasn't expecting much but...' and 'actually works really well'")}
                  className="px-3 py-1 text-xs bg-muted hover:bg-muted/80 rounded-full border transition-colors"
                  disabled={isLoading}
                >
                  Skeptical → Convinced
                </button>
                <button
                  type="button"
                  onClick={() => setCustomWritingInstructions("Write like a community member sharing a hidden gem. Use phrases like 'not many people know about this' and 'underrated tool', mention specific use cases, sound like you're helping fellow Redditors")}
                  className="px-3 py-1 text-xs bg-muted hover:bg-muted/80 rounded-full border transition-colors"
                  disabled={isLoading}
                >
                  Hidden Gem
                </button>
              </div>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="text-sm text-green-900 space-y-1.5">
                <p className="font-medium">✍️ Writing Style Guide</p>
                <p className="text-xs text-green-700">These instructions will be included in the AI context prompt to customize how replies are generated for your brand.</p>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">
                {customWritingInstructions.length} characters
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isLoading || !hasChanges}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}