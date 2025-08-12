import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/hooks/use-toast";
import {
  Copy,
  Eye,
  Star,
  StarOff,
  FileText,
  Youtube,
  Twitter,
  Link2,
  Hash,
  Calendar,
  CheckCircle2,
} from "lucide-react";
import { IdeationNodeData } from "../store/ideationStore";
import { ContentPreviewModal } from "./ContentPreviewModal";
import { cn } from "@/lib/utils";

interface GridViewProps {
  items: IdeationNodeData[];
  selectedItems: Set<string>;
  onItemSelect: (itemId: string) => void;
  onItemPreview: (item: IdeationNodeData) => void;
  onItemFavorite: (itemId: string, isFavorite: boolean) => void;
  onBulkCopy: () => void;
}

export function GridView({
  items,
  selectedItems,
  onItemSelect,
  onItemPreview,
  onItemFavorite,
  onBulkCopy,
}: GridViewProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (item: IdeationNodeData) => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopiedId(item.id);
      toast({
        title: "Copied",
        description: "Content copied.",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Try again.",
        variant: "destructive",
      });
    }
  };

  const getItemIcon = (item: IdeationNodeData) => {
    if (item.type === "source" && item.metadata) {
      if (item.metadata.youtubeVideoId) return <Youtube className="h-4 w-4" />;
      if (item.metadata.twitterType) return <Twitter className="h-4 w-4" />;
      if (item.metadata.url) return <Link2 className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return null;
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Action Bar */}
      {selectedItems.size > 0 && (
        <div className="bg-muted/50 border-b p-4 flex items-center justify-between">
          <span className="text-sm font-medium">
            {selectedItems.size} item{selectedItems.size > 1 ? "s" : ""} selected
          </span>
          <Button size="sm" onClick={onBulkCopy}>
            <Copy className="h-4 w-4 mr-2" />
            Copy Selected
          </Button>
        </div>
      )}

      {/* Grid */}
      <ScrollArea className="flex-1 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((item) => {
            const isSelected = selectedItems.has(item.id);
            const wordCount = item.content.split(/\s+/).filter(Boolean).length;

            return (
              <Card
                key={item.id}
                className={cn(
                  "group relative overflow-hidden transition-all hover:shadow-lg",
                  isSelected && "ring-2 ring-primary",
                  item.type === "source" ? "border-blue-200" : "border-green-200"
                )}
              >
                {/* Selection Checkbox */}
                <div className="absolute top-2 left-2 z-10">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onItemSelect(item.id)}
                    className="bg-background"
                  />
                </div>

                {/* Favorite Button */}
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute top-2 right-2 z-10 h-8 w-8"
                  onClick={() => onItemFavorite(item.id, !item.isFavorite)}
                >
                  {item.isFavorite ? (
                    <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                  ) : (
                    <StarOff className="h-4 w-4" />
                  )}
                </Button>

                <CardHeader className="pb-3 pt-10">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getItemIcon(item)}
                      <Badge
                        variant={item.type === "source" ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {item.type === "source" ? "Source" : "Variation"}
                      </Badge>
                    </div>
                  </div>
                  <h3 className="font-semibold text-sm mt-2 line-clamp-1">
                    {item.title || "Untitled"}
                  </h3>
                </CardHeader>

                <CardContent className="pb-3">
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
                    {item.content}
                  </p>

                  {/* Metadata */}
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
                    <span className="flex items-center gap-1">
                      <Hash className="h-3 w-3" />
                      {wordCount} words
                    </span>
                    {item.metadata?.createdAt && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(item.metadata.createdAt)}
                      </span>
                    )}
                  </div>

                  {/* Tags */}
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {item.tags.slice(0, 3).map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {item.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{item.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Generation Info */}
                  <div className="flex flex-wrap gap-1">
                    {item.templateUsed && (
                      <Badge variant="outline" className="text-xs">
                        Template
                      </Badge>
                    )}
                    {item.promptUsed && (
                      <Badge variant="outline" className="text-xs">
                        Custom
                      </Badge>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 mt-4 pt-3 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleCopy(item)}
                    >
                      {copiedId === item.id ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-1 text-green-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => onItemPreview(item)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {items.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No items to display</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}