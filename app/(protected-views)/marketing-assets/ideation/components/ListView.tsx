import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  MoreHorizontal,
  Download,
  Tag,
  CheckCircle2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IdeationNodeData } from "../store/ideationStore";
import { cn } from "@/lib/utils";

interface ListViewProps {
  items: IdeationNodeData[];
  selectedItems: Set<string>;
  onItemSelect: (itemId: string) => void;
  onItemPreview: (item: IdeationNodeData) => void;
  onItemFavorite: (itemId: string, isFavorite: boolean) => void;
  onBulkCopy: () => void;
  onSelectAll: () => void;
}

export function ListView({
  items,
  selectedItems,
  onItemSelect,
  onItemPreview,
  onItemFavorite,
  onBulkCopy,
  onSelectAll,
}: ListViewProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (item: IdeationNodeData) => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopiedId(item.id);
      toast({
        title: "Copied to clipboard",
        description: "Content has been copied successfully",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy content to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleDownload = (item: IdeationNodeData) => {
    const blob = new Blob([item.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${item.title || "content"}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Downloaded",
      description: "Content has been downloaded successfully",
    });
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
    if (!timestamp) return "-";
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const allSelected = items.length > 0 && selectedItems.size === items.length;
  const someSelected = selectedItems.size > 0 && selectedItems.size < items.length;

  return (
    <div className="h-full flex flex-col">
      {/* Action Bar */}
      {selectedItems.size > 0 && (
        <div className="bg-muted/50 border-b p-4 flex items-center justify-between">
          <span className="text-sm font-medium">
            {selectedItems.size} item{selectedItems.size > 1 ? "s" : ""} selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={onBulkCopy}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Selected
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <ScrollArea className="flex-1">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={onSelectAll}
                />
              </TableHead>
              <TableHead className="w-[40px]"></TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="w-[100px]">Type</TableHead>
              <TableHead className="max-w-[400px]">Preview</TableHead>
              <TableHead className="w-[100px]">Words</TableHead>
              <TableHead className="w-[120px]">Created</TableHead>
              <TableHead className="w-[200px]">Tags</TableHead>
              <TableHead className="w-[120px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const isSelected = selectedItems.has(item.id);
              const wordCount = item.content.split(/\s+/).filter(Boolean).length;

              return (
                <TableRow
                  key={item.id}
                  className={cn(
                    "group",
                    isSelected && "bg-muted/50"
                  )}
                >
                  <TableCell>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onItemSelect(item.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => onItemFavorite(item.id, !item.isFavorite)}
                    >
                      {item.isFavorite ? (
                        <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                      ) : (
                        <StarOff className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getItemIcon(item)}
                      <span className="font-medium truncate max-w-[200px]">
                        {item.title || "Untitled"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={item.type === "source" ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {item.type === "source" ? "Source" : "Variation"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-muted-foreground truncate max-w-[400px]">
                      {item.content}
                    </p>
                  </TableCell>
                  <TableCell>{wordCount}</TableCell>
                  <TableCell>{formatDate(item.metadata?.createdAt)}</TableCell>
                  <TableCell>
                    {item.tags && item.tags.length > 0 ? (
                      <div className="flex items-center gap-1">
                        <Tag className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {item.tags.length} tag{item.tags.length > 1 ? "s" : ""}
                        </span>
                      </div>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => handleCopy(item)}
                      >
                        {copiedId === item.id ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => onItemPreview(item)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleCopy(item)}>
                            <Copy className="h-4 w-4 mr-2" />
                            Copy Content
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onItemPreview(item)}>
                            <Eye className="h-4 w-4 mr-2" />
                            Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload(item)}>
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => onItemFavorite(item.id, !item.isFavorite)}>
                            {item.isFavorite ? (
                              <>
                                <StarOff className="h-4 w-4 mr-2" />
                                Remove from Favorites
                              </>
                            ) : (
                              <>
                                <Star className="h-4 w-4 mr-2" />
                                Add to Favorites
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {items.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No items to display</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}