"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface BusinessDescriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (description: string) => Promise<void>;
  projectName: string;
}

export default function BusinessDescriptionModal({
  isOpen,
  onClose,
  onSave,
  projectName,
}: BusinessDescriptionModalProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!description.trim()) {
      toast.error("Please enter a business description");
      return;
    }

    setIsLoading(true);
    try {
      await onSave(description.trim());
      setDescription("");
      onClose();
      toast.success("Business description saved successfully!");
    } catch (error) {
      console.error("Failed to save business description:", error);
      toast.error("Failed to save business description. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setDescription("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>One Time Business Description Required</DialogTitle>
          <DialogDescription>
            To generate relevant AI replies, please provide a brief description
            of your business for "{projectName}".
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="description">Business Description</Label>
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
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isLoading || !description.trim()}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save & Continue"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
