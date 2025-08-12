"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/hooks/use-toast";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { 
  Copy, 
  Download, 
  Facebook, 
  Mail, 
  Twitter, 
  Youtube, 
  FileText,
  CheckCircle,
  Loader2,
  MessageSquare,
  RefreshCw,
  Save,
  AlertCircle
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { useChatStore } from "../store/chatStore";

interface Asset {
  _id: string;
  format: string;
  content: string;
  size: number;
}

interface AssetPreviewProps {
  jobId: string;
  job?: any; // Optional job data passed from parent
}

export function AssetPreview({ jobId, job: parentJob }: AssetPreviewProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isGeneratingVariations, setIsGeneratingVariations] = useState(false);
  const createJob = useMutation(api.jobs.createJob);
  const { openChat } = useChatStore();

  // Use real Convex queries
  const job = parentJob || useQuery(api.jobs.getJob, jobId ? { jobId: jobId as any } : "skip");
  const assets = useQuery(api.assets.getAssetsByJob, jobId ? { jobId: jobId as any } : "skip") || [];
  // TODO: Update to use project-based brand tone
  // const brandTone = useQuery(api.brandTone.getBrandTone, user?.email ? { ownerEmail: user.email, projectId: selectedProjectId } : "skip");
  const brandTone = null; // Temporarily disabled until project context is available
  const isLoading = job?.status === "processing" || job?.status === "queued";
  const hasError = job?.status === "failed";

  const getFormatIcon = (format: string) => {
    switch (format) {
      case "facebook_ad":
        return <Facebook className="h-4 w-4" />;
      case "cold_email":
        return <Mail className="h-4 w-4" />;
      case "tweet_thread":
        return <Twitter className="h-4 w-4" />;
      case "youtube_script":
        return <Youtube className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const formatLabel = (format: string) => {
    return format
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const copyToClipboard = async (content: string, assetId: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(assetId);
      toast({
        title: "Copied to clipboard",
        description: "The content has been copied to your clipboard",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "There was an error copying the content",
        variant: "destructive",
      });
    }
  };

  const downloadAsset = (asset: Asset) => {
    const blob = new Blob([asset.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${asset.format}_${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    try {
      const zip = new JSZip();
      
      // Add each asset to the ZIP
      assets.forEach((asset: Doc<"assets">) => {
        const filename = `${asset.format}_${new Date().getTime()}.txt`;
        zip.file(filename, asset.content);
      });
      
      // Generate and download the ZIP
      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, `marketing_assets_${new Date().getTime()}.zip`);
      
      toast({
        title: "Download complete",
        description: "All assets have been downloaded",
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: "There was an error downloading your assets",
        variant: "destructive",
      });
    }
  };

  const generateMoreVariations = async () => {
    if (!job || !user?.email) return;
    
    setIsGeneratingVariations(true);
    try {
      // Create a new job with the same settings but generate more variations
      const newJobId = await createJob({
        sourceId: job.sourceId,
        ownerEmail: user.email,
        formats: job.formats,
        model: job.model || "gpt-4",
        variationCount: 3, // Generate 3 more variations
      });
      
      toast({
        title: "Generating more variations...",
        description: "Creating 3 additional variations for each format",
      });
      
      // Navigate to the new job edit page
      router.push(`/marketing-assets/edit/${newJobId}`);
    } catch (error) {
      toast({
        title: "Failed to generate variations",
        description: "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingVariations(false);
    }
  };

  const saveAsTemplate = (asset: Doc<"assets">) => {
    // Navigate to templates page with pre-filled content
    const params = new URLSearchParams({
      format: asset.format,
      content: asset.content,
      action: "create"
    });
    router.push(`/marketing-assets/templates?${params.toString()}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-center py-12">
          <div className="text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Generating your content...</p>
              <p className="text-xs text-muted-foreground">This usually takes 30-60 seconds</p>
            </div>
          </div>
        </div>
        {job?.log && job.log.length > 0 && (
          <div className="bg-muted/50 rounded-lg p-3 max-h-32 overflow-y-auto">
            <p className="text-xs font-medium mb-1">Progress:</p>
            <p className="text-xs text-muted-foreground">
              {job.log[job.log.length - 1].message}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-6 w-6 text-destructive" />
        </div>
        <div className="space-y-2">
          <p className="font-medium">Generation failed</p>
          <p className="text-sm text-muted-foreground">
            {job?.error || "An error occurred while generating your content"}
          </p>
        </div>
        <Button
          onClick={() => router.push("/marketing-assets/generate")}
          variant="outline"
          size="sm"
        >
          Try Again
        </Button>
      </div>
    );
  }

  if (!assets || assets.length === 0) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-muted-foreground">No assets generated yet</p>
        {job?.status === "queued" && (
          <p className="text-sm text-muted-foreground">Your content is queued for generation</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Generated Assets</h3>
        <div className="flex gap-2">
          <Button 
            onClick={generateMoreVariations} 
            size="sm" 
            variant="outline"
            disabled={isGeneratingVariations}
          >
            {isGeneratingVariations ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                More Variations
              </>
            )}
          </Button>
          <Button onClick={downloadAll} size="sm">
            <Download className="mr-2 h-4 w-4" />
            Download All
          </Button>
        </div>
      </div>

      <Tabs defaultValue={assets[0]._id} className="w-full">
        <TabsList className="w-full flex-wrap h-auto p-1">
          {assets.map((asset: Doc<"assets">) => (
            <TabsTrigger
              key={asset._id}
              value={asset._id}
              className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-background"
            >
              {getFormatIcon(asset.format)}
              <span className="hidden sm:inline">
                {formatLabel(asset.format)}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>

        {assets.map((asset: Doc<"assets">) => (
          <TabsContent key={asset._id} value={asset._id}>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    {getFormatIcon(asset.format)}
                    {formatLabel(asset.format)}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => saveAsTemplate(asset)}
                      title="Save as template for future use"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save as Template
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openChat(asset, undefined)}
                    >
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Chat
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(asset.content, asset._id)}
                    >
                      {copiedId === asset._id ? (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="mr-2 h-4 w-4" />
                          Copy
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadAsset(asset)}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[400px] p-6">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                    {asset.content}
                  </pre>
                </ScrollArea>
                <div className="px-6 py-3 border-t bg-muted/30">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs">
                      {asset.size} bytes
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {Math.ceil(asset.content.split(' ').length / 200)} min read
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

    </div>
  );
}