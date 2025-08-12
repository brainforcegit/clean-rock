import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/hooks/use-toast";
import {
  Copy,
  Download,
  Printer,
  Check,
  FileText,
  Eye,
  Code,
} from "lucide-react";
import { IdeationNodeData } from "../store/ideationStore";
import { cn } from "@/lib/utils";

interface ContentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodeData: IdeationNodeData | null;
}

export function ContentPreviewModal({
  isOpen,
  onClose,
  nodeData,
}: ContentPreviewModalProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"formatted" | "raw">("formatted");

  if (!nodeData) return null;

  const wordCount = nodeData.content.split(/\s+/).filter(Boolean).length;
  const charCount = nodeData.content.length;
  const readingTime = Math.ceil(wordCount / 200);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(nodeData.content);
      setCopied(true);
      toast({
        title: "Copied to clipboard",
        description: "Content has been copied successfully",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy content to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([nodeData.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nodeData.title || "content"}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Downloaded",
      description: "Content has been downloaded successfully",
    });
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${nodeData.title || "Content"}</title>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                line-height: 1.6;
                max-width: 800px;
                margin: 0 auto;
                padding: 40px 20px;
                color: #333;
              }
              h1 {
                font-size: 24px;
                margin-bottom: 20px;
                color: #111;
              }
              .meta {
                font-size: 14px;
                color: #666;
                margin-bottom: 30px;
                padding-bottom: 20px;
                border-bottom: 1px solid #eee;
              }
              .content {
                white-space: pre-wrap;
                font-size: 16px;
              }
              @media print {
                body { padding: 20px; }
              }
            </style>
          </head>
          <body>
            <h1>${nodeData.title || "Untitled Content"}</h1>
            <div class="meta">
              Type: ${nodeData.type === "source" ? "Source" : "Variation"} | 
              Words: ${wordCount} | 
              Reading time: ${readingTime} min
            </div>
            <div class="content">${nodeData.content}</div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  };

  const formatContent = (content: string) => {
    // Basic formatting for better readability
    return content
      .split("\n\n")
      .map((paragraph, index) => (
        <p key={index} className="mb-4 last:mb-0">
          {paragraph}
        </p>
      ));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-8">
            <span>{nodeData.title || "Content Preview"}</span>
            <Badge variant={nodeData.type === "source" ? "default" : "secondary"}>
              {nodeData.type === "source" ? "Source" : "Variation"}
            </Badge>
          </DialogTitle>
          <DialogDescription className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" />
              {wordCount} words
            </span>
            <span>{charCount} characters</span>
            <span>{readingTime} min read</span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2 pb-4 border-b">
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as any)}>
            <TabsList>
              <TabsTrigger value="formatted" className="text-xs">
                <Eye className="h-3 w-3 mr-1" />
                Formatted
              </TabsTrigger>
              <TabsTrigger value="raw" className="text-xs">
                <Code className="h-3 w-3 mr-1" />
                Raw
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="text-xs"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="text-xs"
            >
              <Download className="h-3 w-3 mr-1" />
              Download
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="text-xs"
            >
              <Printer className="h-3 w-3 mr-1" />
              Print
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 mt-4">
          <div className={cn(
            "pr-4",
            viewMode === "raw" && "font-mono text-sm bg-muted/30 p-4 rounded-lg"
          )}>
            {viewMode === "formatted" ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                {formatContent(nodeData.content)}
              </div>
            ) : (
              <pre className="whitespace-pre-wrap">{nodeData.content}</pre>
            )}
          </div>
        </ScrollArea>

        {(nodeData.templateUsed || nodeData.promptUsed) && (
          <div className="pt-4 border-t mt-4">
            <div className="flex flex-wrap gap-2">
              {nodeData.templateUsed && (
                <Badge variant="outline" className="text-xs">
                  Template used
                </Badge>
              )}
              {nodeData.promptUsed && (
                <Badge variant="outline" className="text-xs">
                  Custom prompt: {nodeData.promptUsed.slice(0, 50)}...
                </Badge>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}