"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crown } from "lucide-react";

interface ThreadUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ThreadUpgradeModal({
  isOpen,
  onClose,
}: ThreadUpgradeModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-500" />
            Unlock Premium Analytics
          </DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-3 pt-4">
              <p>
                Upgrade to <strong>Scale</strong> or <strong>Enterprise</strong> to unlock advanced features:
              </p>
              <ul className="list-disc list-inside space-y-2 text-sm">
                <li><strong>View All Comments</strong> - See complete comment threads with full context</li>
                <li><strong>Comment Rank Tracking</strong> - See where your comment ranks in the thread</li>
                <li><strong>Boost Upvotes</strong> - Add upvotes to your comment and push it to the top</li>
                <li><strong>Reply to Comments</strong> - Shape the conversation and engage with other users</li>
              </ul>
              <p className="text-sm text-muted-foreground pt-2">
                Get detailed insights to optimize your Reddit engagement strategy.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 pt-4">
          <Button
            onClick={() => {
              window.location.href = "/dashboard/billing";
              onClose();
            }}
            className="w-full"
          >
            <Crown className="h-4 w-4 mr-2" />
            View Pricing Plans
          </Button>
          <Button
            onClick={onClose}
            variant="outline"
            className="w-full"
          >
            Maybe Later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
