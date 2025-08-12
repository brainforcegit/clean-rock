"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/contexts/auth-context";
import { KanbanBoard } from "./KanbanBoard";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/hooks/use-toast";
import { Doc } from "@/convex/_generated/dataModel";

export function KanbanTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  // Get all assets
  const assets = useQuery(api.assets.getAssetsByOwner, 
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const updateAssetMetadata = useMutation(api.assets.updateAssetMetadata);

  const handleMarkAsPosted = async (assetIds: string[]) => {
    if (!user?.email) return;
    setIsUpdating(true);

    try {
      await Promise.all(
        assetIds.map(id => 
          updateAssetMetadata({
            assetId: id as any,
            metadata: { posted: true, archived: false }
          })
        )
      );

      toast({
        title: "Status updated",
        description: `${assetIds.length} item${assetIds.length > 1 ? 's' : ''} marked as posted.`,
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleArchive = async (assetIds: string[]) => {
    if (!user?.email) return;
    setIsUpdating(true);

    try {
      await Promise.all(
        assetIds.map(id => 
          updateAssetMetadata({
            assetId: id as any,
            metadata: { archived: true }
          })
        )
      );

      toast({
        title: "Items archived",
        description: `${assetIds.length} item${assetIds.length > 1 ? 's' : ''} moved to archive.`,
      });
    } catch (error) {
      toast({
        title: "Archive failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUnarchive = async (assetIds: string[]) => {
    if (!user?.email) return;
    setIsUpdating(true);

    try {
      await Promise.all(
        assetIds.map(id => 
          updateAssetMetadata({
            assetId: id as any,
            metadata: { archived: false }
          })
        )
      );

      toast({
        title: "Items restored",
        description: `${assetIds.length} item${assetIds.length > 1 ? 's' : ''} restored from archive.`,
      });
    } catch (error) {
      toast({
        title: "Restore failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (!assets) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isUpdating && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-background border rounded-md px-3 py-2 shadow-lg">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Updating...</span>
        </div>
      )}
      
      <KanbanBoard 
        assets={assets as Doc<"assets">[]}
        onMarkAsPosted={handleMarkAsPosted}
        onArchive={handleArchive}
        onUnarchive={handleUnarchive}
      />
    </div>
  );
}