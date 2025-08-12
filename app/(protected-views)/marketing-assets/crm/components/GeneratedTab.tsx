import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/hooks/use-toast";
import {
  Copy,
  Eye,
  Send,
  Calendar,
  Hash,
  FileText,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Doc } from "@/convex/_generated/dataModel";
import { formatDistanceToNow } from "date-fns";

export function GeneratedTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch all assets (generated content)
  const assets = useQuery(
    api.assets.getAssetsByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const handleCopy = async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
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

  const handleSelectItem = (id: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedItems(newSelection);
  };

  const handleMarkAsPosted = async () => {
    // TODO: Implement marking as posted
    toast({
      title: "Marked as posted",
      description: `${selectedItems.size} items marked.`,
    });
    setSelectedItems(new Set());
  };

  const formatFormat = (format: string) => {
    return format.split("_").map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(" ");
  };

  if (!user) {
    return <p>Please sign in to view content.</p>;
  }

  return (
    <div className="space-y-4">
      {/* Action bar */}
      {selectedItems.size > 0 && (
        <div className="bg-muted/50 p-4 rounded-lg flex items-center justify-between">
          <span className="text-sm font-medium">
            {selectedItems.size} selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleMarkAsPosted}>
              <Send className="h-4 w-4 mr-2" />
              Mark as Posted
            </Button>
          </div>
        </div>
      )}

      {/* Content grid */}
      <ScrollArea className="h-[calc(100vh-300px)]">
        {assets === undefined ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : assets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No generated content yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((asset: Doc<"assets">) => {
              const isSelected = selectedItems.has(asset._id);
              const wordCount = asset.content.split(/\s+/).filter(Boolean).length;

              return (
                <Card
                  key={asset._id}
                  className={`relative transition-all ${
                    isSelected ? "ring-2 ring-primary" : ""
                  }`}
                >
                  <div className="absolute top-2 left-2 z-10">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleSelectItem(asset._id)}
                    />
                  </div>

                  <CardHeader className="pt-10 pb-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {formatFormat(asset.format)}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {formatDistanceToNow(asset.createdAt, { addSuffix: true })}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-4 mb-3">
                      {asset.content}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        {wordCount} words
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {Math.round(asset.size / 1024)}KB
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleCopy(asset.content, asset._id)}
                      >
                        {copiedId === asset._id ? (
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
                        onClick={() => {
                          // TODO: Implement preview
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}