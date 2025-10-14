"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Building2 } from "lucide-react";
import { toast } from "sonner";

interface ProjectSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; description: string }) => Promise<void>;
  project: {
    name: string;
    description?: string;
    testMode?: boolean;
  };
}

export default function ProjectSettingsModal({
  isOpen,
  onClose,
  onSave,
  project,
}: ProjectSettingsModalProps) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Project name is required");
      return;
    }

    setIsLoading(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim()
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
    onClose();
  };

  const hasChanges = name.trim() !== project.name || description.trim() !== (project.description || "");

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Project Settings
          </DialogTitle>
          <DialogDescription>
            Configure project name and business description
            {project.testMode && <span className="text-orange-600"> (Test Mode)</span>}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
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
            <div>
              <Label htmlFor="description" className="text-sm font-medium">
                Business Description
              </Label>
            </div>
            <textarea
              id="description"
              placeholder="e.g., We provide AI-powered SEO tracking and rank monitoring tools for agencies and businesses..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full h-[200px] max-h-[200px] min-h-[200px] resize-none overflow-y-auto border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
              {hasChanges && (
                <span className="text-xs text-blue-600 font-medium">
                  Unsaved changes
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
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