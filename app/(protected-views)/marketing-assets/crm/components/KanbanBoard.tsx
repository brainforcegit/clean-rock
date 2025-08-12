"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Archive, MoreVertical, ExternalLink, Copy } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Doc } from "@/convex/_generated/dataModel";
import { formatDistanceToNow } from "date-fns";

interface Column {
  id: string;
  title: string;
  items: Doc<"assets">[];
}

interface KanbanBoardProps {
  assets: Doc<"assets">[];
  onMarkAsPosted: (assetIds: string[]) => void;
  onArchive: (assetIds: string[]) => void;
  onUnarchive: (assetIds: string[]) => void;
}

export function KanbanBoard({ assets, onMarkAsPosted, onArchive, onUnarchive }: KanbanBoardProps) {
  const [columns, setColumns] = useState<Column[]>([]);

  // Update columns when assets prop changes
  useEffect(() => {
    const generated = assets.filter(a => !a.metadata?.posted && !a.metadata?.archived);
    const posted = assets.filter(a => a.metadata?.posted && !a.metadata?.archived);
    const archived = assets.filter(a => a.metadata?.archived);

    setColumns([
      { id: "generated", title: "Generated", items: generated },
      { id: "posted", title: "Posted", items: posted },
      { id: "archived", title: "Archived", items: archived },
    ]);
  }, [assets]);

  const handleDragStart = (e: React.DragEvent, assetId: string, columnId: string) => {
    e.dataTransfer.setData("assetId", assetId);
    e.dataTransfer.setData("sourceColumn", columnId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    const assetId = e.dataTransfer.getData("assetId");
    const sourceColumnId = e.dataTransfer.getData("sourceColumn");

    if (sourceColumnId === targetColumnId) return;

    // Handle the state change based on target column
    if (targetColumnId === "posted" && sourceColumnId === "generated") {
      await onMarkAsPosted([assetId]);
    } else if (targetColumnId === "archived") {
      await onArchive([assetId]);
    } else if (sourceColumnId === "archived" && targetColumnId !== "archived") {
      await onUnarchive([assetId]);
    }

    // Real-time updates will be handled by Convex through useEffect
  };

  const renderAssetCard = (asset: Doc<"assets">, columnId: string) => (
    <Card
      key={asset._id}
      draggable
      onDragStart={(e) => handleDragStart(e, asset._id, columnId)}
      className="mb-3 cursor-move hover:shadow-md transition-shadow"
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h4 className="font-medium text-sm">{asset.format.replace(/_/g, " ")}</h4>
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(asset.createdAt)} ago
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <ExternalLink className="h-4 w-4 mr-2" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Copy className="h-4 w-4 mr-2" />
                Copy Content
              </DropdownMenuItem>
              {columnId !== "archived" && (
                <DropdownMenuItem onClick={() => onArchive([asset._id])}>
                  <Archive className="h-4 w-4 mr-2" />
                  Archive
                </DropdownMenuItem>
              )}
              {columnId === "archived" && (
                <DropdownMenuItem onClick={() => onUnarchive([asset._id])}>
                  <Archive className="h-4 w-4 mr-2" />
                  Unarchive
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-muted-foreground line-clamp-3">
          {asset.content}
        </p>
      </CardContent>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {columns.map((column) => (
        <div
          key={column.id}
          className="bg-muted/30 rounded-lg p-4"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, column.id)}
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">{column.title}</h3>
            <span className="text-sm text-muted-foreground">{column.items.length}</span>
          </div>
          <ScrollArea className="h-[calc(100vh-300px)]">
            <div className="pr-4">
              {column.items.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No items</p>
                  <p className="text-xs mt-1">Drag items here</p>
                </div>
              ) : (
                column.items.map((asset) => renderAssetCard(asset, column.id))
              )}
            </div>
          </ScrollArea>
        </div>
      ))}
    </div>
  );
}