import { memo, useState, useEffect } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Plus, 
  Wand2, 
  FileText, 
  Link2, 
  Twitter, 
  Youtube,
  ChevronDown,
  Loader2,
  Copy,
  Check,
  Eye,
  Hash,
  Facebook,
  Mail,
  Sparkles,
  Clock
} from "lucide-react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/contexts/auth-context";
import { useIdeationStore } from "../store/ideationStore";
import { IdeationNodeData } from "../store/ideationStore";
import { useToast } from "@/components/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Doc } from "@/convex/_generated/dataModel";

interface IdeationNodeProps extends NodeProps {
  data: IdeationNodeData;
}

export const IdeationNode = memo(({ data, selected }: IdeationNodeProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { addVariationNode, setPreviewNode, addPlaceholderNode, updatePlaceholderNode, removePlaceholderNode, updateNode } = useIdeationStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("Create engaging content that resonates with my target audience and drives action");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1);
  const [selectedFormat, setSelectedFormat] = useState<string>("facebook_ad");
  const [isEditingNote, setIsEditingNote] = useState(data.isEditing || false);
  const [noteContent, setNoteContent] = useState(data.content);

  // Fetch templates
  const templates = useQuery(
    api.templates.getTemplatesByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const publicTemplates = useQuery(
    api.templates.getPublicTemplates,
    { limit: 10 }
  );

  // Mutations
  const createSource = useMutation(api.sources.ingestSource);
  const createJob = useMutation(api.jobs.createJob);
  const createJobFromContent = useMutation(api.jobs.createJobFromContent);
  
  // Poll for job status - use data.jobId for placeholders to handle reloads
  const jobIdToMonitor = data.isPlaceholder && data.jobId ? data.jobId : currentJobId;
  const jobStatus = useQuery(
    api.jobs.getJob, 
    jobIdToMonitor ? { jobId: jobIdToMonitor as any } : "skip"
  );

  const allTemplates = [...(templates || []), ...(publicTemplates || [])];

  // Content format options
  const contentFormats = [
    {
      id: "facebook_ad",
      label: "Facebook Ad",
      description: "Ad copy for Facebook & Instagram",
      icon: <Facebook className="h-4 w-4" />,
      popular: true,
    },
    {
      id: "cold_email",
      label: "Cold Email",
      description: "Outreach emails that get responses",
      icon: <Mail className="h-4 w-4" />,
      popular: true,
    },
    {
      id: "tweet_thread",
      label: "Tweet Thread",
      description: "Twitter threads that drive engagement",
      icon: <Twitter className="h-4 w-4" />,
      popular: true,
    },
    {
      id: "blog_post",
      label: "Blog Post",
      description: "Long-form content for blogs",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      id: "youtube_script",
      label: "YouTube Script",
      description: "Scripts for engaging video content",
      icon: <Youtube className="h-4 w-4" />,
    },
    {
      id: "linkedin_post",
      label: "LinkedIn Post",
      description: "Professional content for LinkedIn",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      id: "newsletter",
      label: "Newsletter",
      description: "Email newsletter content",
      icon: <Mail className="h-4 w-4" />,
    },
    {
      id: "swipe_file",
      label: "Swipe File",
      description: "Copy bullets and hooks for campaigns",
      icon: <FileText className="h-4 w-4" />,
    },
  ];

  // Monitor job completion
  useEffect(() => {
    // Use the appropriate job ID (from data for placeholders, currentJobId for new jobs)
    const jobId = data.isPlaceholder && data.jobId ? data.jobId : currentJobId;
    
    if (jobStatus && jobId) {
      // Only update placeholder node status if it has changed
      if (data.isPlaceholder && data.generationStatus !== jobStatus.status) {
        updatePlaceholderNode(jobId, jobStatus.status);
      }
      
      if (jobStatus.status === "done" && jobStatus.assets?.length > 0) {
        // Add a small delay to ensure proper state updates
        setTimeout(() => {
          // If this is a placeholder node, update it to become the first variation
          if (data.isPlaceholder && jobStatus.assets.length > 0) {
            const firstAsset = jobStatus.assets[0];
            
            // Get the template and prompt from the job data if available
            const templateId = jobStatus.templateId || selectedTemplateId;
            const prompt = jobStatus.customPrompt || customPrompt;
            
            updateNode(data.id, {
              type: "variation",
              content: firstAsset.content,
              title: `${data.metadata?.format?.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") || "Variation"} 1`,
              assetId: firstAsset._id,
              isPlaceholder: false,
              jobId: undefined,
              expectedCount: undefined,
              generationStatus: undefined,
              templateUsed: templateId,
              promptUsed: prompt,
              metadata: { 
                ...data.metadata,
                format: data.metadata?.format || selectedFormat,
                isPlaceholder: undefined,
              }
            });
            
            // Add remaining variations as new nodes (if more than one)
            if (jobStatus.assets.length > 1) {
              jobStatus.assets.slice(1).forEach((asset: Doc<"assets">, index: number) => {
                addVariationNode(
                  data.parentNodeId || data.id,
                  asset.content,
                  asset._id,
                  templateId || undefined,
                  prompt || undefined,
                  data.metadata?.format || selectedFormat
                );
              });
            }
          } else {
            // Non-placeholder node - add all as new variations
            jobStatus.assets.forEach((asset: Doc<"assets">) => {
              addVariationNode(
                data.id,
                asset.content,
                asset._id,
                jobStatus.templateId || selectedTemplateId || undefined,
                jobStatus.customPrompt || customPrompt || undefined,
                data.metadata?.format || selectedFormat
              );
            });
          }
          
          // Reset state
          setIsGenerating(false);
          setShowTemplateMenu(false);
          setCustomPrompt("Create engaging content that resonates with my target audience and drives action");
          setSelectedTemplateId(null);
          setCurrentJobId(null);
          setSelectedQuantity(1);
          setSelectedFormat("facebook_ad");
          
          const count = jobStatus.assets.length;
          toast({
            title: count > 1 ? `${count} variations generated!` : "Variation generated!",
            description: count > 1 
              ? `Successfully created ${count} content variations.`
              : "Your content variation has been created.",
          });
        }, 100); // Small delay to ensure state updates propagate
      } else if (jobStatus.status === "failed") {
        // Remove placeholder node on failure
        const jobId = data.isPlaceholder && data.jobId ? data.jobId : currentJobId;
        if (jobId) {
          removePlaceholderNode(jobId);
        }
        
        setIsGenerating(false);
        setCurrentJobId(null);
        toast({
          title: "Generation failed",
          description: "Could not generate variation. Please try again.",
          variant: "destructive",
        });
      }
    }
  }, [jobStatus, currentJobId, data.id, data.jobId, data.isPlaceholder, data.parentNodeId, data.metadata, data.generationStatus, selectedTemplateId, customPrompt, selectedFormat, addVariationNode, updatePlaceholderNode, removePlaceholderNode, toast, updateNode]);

  const getNodeIcon = () => {
    if (data.type === "placeholder") {
      return data.generationStatus === "processing" 
        ? <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
        : <Sparkles className="h-4 w-4 text-blue-500" />;
    }
    if (data.type === "source") {
      if (data.metadata?.youtubeVideoId) return <Youtube className="h-4 w-4" />;
      if (data.metadata?.twitterType) return <Twitter className="h-4 w-4" />;
      if (data.metadata?.url) return <Link2 className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const getContentTypeLabel = () => {
    if (data.type === "note") {
      return "Note";
    }
    if (data.type === "placeholder") {
      // Get the format from the placeholder content or metadata
      const format = data.metadata?.format || selectedFormat;
      return format.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    }
    if (data.type === "source") {
      if (data.metadata?.youtubeVideoId) return "YouTube Video";
      if (data.metadata?.twitterType === "profile") return "Twitter Profile";
      if (data.metadata?.twitterType === "tweet") return "Tweet";
      if (data.metadata?.url) return "Web Content";
      if (data.sourceId) return "Text Content";
      return "Source";
    }
    if (data.type === "variation") {
      // Try to get format from metadata or template
      if (data.metadata?.format) {
        return data.metadata.format.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
      if (data.templateUsed) {
        return "Template Content";
      }
      return "Generated Content";
    }
    return "Content";
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(data.content);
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

  const handlePreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewNode(data);
  };

  const handleNoteEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data.type === "note") {
      setIsEditingNote(true);
    }
  };

  const handleNoteSave = () => {
    updateNode(data.id, { 
      content: noteContent,
      isEditing: false
    });
    setIsEditingNote(false);
  };

  const handleNoteCancel = () => {
    setNoteContent(data.content);
    setIsEditingNote(false);
    updateNode(data.id, { isEditing: false });
  };

  const handleGenerate = async () => {
    if (!user?.email || (!selectedTemplateId && !customPrompt.trim())) {
      toast({
        title: "Missing information",
        description: "Please select a template or enter a custom prompt",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    // Close modal immediately after starting generation
    setShowTemplateMenu(false);
    
    try {
      // Create a job directly from content (no source)
      const job = await createJobFromContent({
        content: data.content,
        ownerEmail: user.email,
        formats: [selectedFormat], // Use selected format
        templateId: selectedTemplateId || undefined,
        customPrompt: customPrompt || undefined,
        variationCount: selectedQuantity,
        metadata: {
          parentNodeId: data.id,
          fromIdeation: true,
        },
      });

      // Set the job ID to start polling
      setCurrentJobId(job);
      
      // Create placeholder node immediately
      addPlaceholderNode(data.id, job, selectedQuantity, selectedFormat);
      
      toast({
        title: "Generation started",
        description: `Creating ${selectedQuantity} ${selectedFormat.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")} variation${selectedQuantity > 1 ? 's' : ''}`,
      });

    } catch (error) {
      console.error("Generation error:", error);
      toast({
        title: "Generation failed",
        description: "Could not generate variation. Please try again.",
        variant: "destructive",
      });
      setIsGenerating(false);
    }
  };

  return (
    <>
      <Handle type="target" position={Position.Top} id="target" />
      <div className="relative">
        {/* Content Type Label - Top Left */}
        <div className="absolute -top-2 -left-2 z-10">
          <Badge 
            variant="secondary" 
            className={cn(
              "text-xs px-2 py-1 shadow-md",
              data.type === "source" && "bg-blue-100 text-blue-800 border-blue-200",
              data.type === "placeholder" && "bg-blue-100 text-blue-700 border-blue-200",
              data.type === "note" && "bg-amber-100 text-amber-800 border-amber-200",
              data.type === "variation" && "bg-green-100 text-green-800 border-green-200"
            )}
          >
            {getContentTypeLabel()}
          </Badge>
        </div>
        
        <Card className={cn(
          "w-80 shadow-lg transition-all",
          selected && "ring-2 ring-primary",
          data.type === "source" ? "border-blue-500" : 
          data.type === "placeholder" ? "border-blue-300 border-dashed bg-blue-50/50" : 
          data.type === "note" ? "border-amber-300 bg-amber-50/50" :
          "border-green-500"
        )}>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {getNodeIcon()}
              <Badge variant={
                data.type === "source" ? "default" : 
                data.type === "placeholder" ? "outline" : 
                "secondary"
              }>
                {data.type === "source" ? "Source" : 
                 data.type === "placeholder" ? "Generating" : 
                 "Variation"}
              </Badge>
            </div>
            <div className="flex items-center gap-1">
              {!data.isPlaceholder && (
                <>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={handleCopy}
                    title="Copy content"
                  >
                    {copied ? (
                      <Check className="h-3 w-3 text-green-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={handlePreview}
                    title="Preview content"
                  >
                    <Eye className="h-3 w-3" />
                  </Button>
                </>
              )}
              {!data.isPlaceholder && (
                <DropdownMenu open={showTemplateMenu} onOpenChange={setShowTemplateMenu}>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline" disabled={isGenerating}>
                    {isGenerating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-1" />
                        Generate
                      </>
                    )}
                  </Button>
                </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-96">
                <div className="p-2">
                  <Label className="text-xs font-semibold">Templates</Label>
                  <div className="mt-2 max-h-40 overflow-y-auto">
                    {allTemplates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No templates available</p>
                    ) : (
                      allTemplates.map((template) => (
                        <div
                          key={template._id}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedTemplateId(template._id);
                          }}
                          className={cn(
                            "flex cursor-pointer rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground",
                            selectedTemplateId === template._id && "bg-accent"
                          )}
                        >
                          <div className="flex-1">
                            <p className="text-sm font-medium">{template.name}</p>
                            <p className="text-xs text-muted-foreground">{template.format}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <div className="p-2">
                  <Label className="text-xs font-semibold">Custom Prompt</Label>
                  <Textarea
                    placeholder="Enter a custom prompt..."
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    className="mt-2 min-h-[80px]"
                  />
                </div>
                <DropdownMenuSeparator />
                <div className="p-2">
                  <Label className="text-xs font-semibold">Content Type</Label>
                  <div className="mt-2 space-y-0.5 max-h-64 overflow-y-auto">
                    {contentFormats.map((format) => (
                      <div
                        key={format.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedFormat(format.id);
                        }}
                        className={cn(
                          "flex items-center gap-2 p-1.5 rounded cursor-pointer transition-colors text-sm",
                          selectedFormat === format.id 
                            ? "bg-primary text-primary-foreground" 
                            : "hover:bg-accent"
                        )}
                      >
                        {format.icon}
                        <span className="flex-1">{format.label}</span>
                        {format.popular && (
                          <Badge 
                            variant="secondary" 
                            className={cn(
                              "text-xs px-1.5 py-0",
                              selectedFormat === format.id && "bg-primary-foreground/20"
                            )}
                          >
                            Popular
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <div className="p-2">
                  <Label className="text-xs font-semibold">Number of Variations</Label>
                  <div className="flex gap-2 mt-2">
                    {[1, 3, 5].map((quantity) => (
                      <Button
                        key={quantity}
                        variant={selectedQuantity === quantity ? "default" : "outline"}
                        size="sm"
                        className="flex-1"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedQuantity(quantity);
                        }}
                      >
                        {quantity}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="p-2">
                  <Button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleGenerate();
                    }} 
                    className="w-full"
                    disabled={!selectedTemplateId && !customPrompt.trim()}
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    Generate {selectedQuantity} {selectedQuantity > 1 ? 'Variations' : 'Variation'}
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <h4 className="text-sm font-semibold mb-2 line-clamp-1">
            {data.title || "Untitled"}
          </h4>
          
          {/* Note editing */}
          {data.type === "note" && isEditingNote ? (
            <div className="space-y-2">
              <Textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Add your note..."
                className="min-h-[80px] text-xs"
                autoFocus
              />
              <div className="flex gap-1">
                <Button size="sm" onClick={handleNoteSave} className="text-xs h-6 px-2">
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleNoteCancel} className="text-xs h-6 px-2">
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                "text-xs line-clamp-4",
                data.type === "note" ? "text-foreground cursor-pointer hover:bg-accent/50 rounded p-1" : "text-muted-foreground"
              )}
              onClick={data.type === "note" ? handleNoteEdit : undefined}
            >
              {data.content}
            </div>
          )}
          {!data.isPlaceholder && (
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Hash className="h-3 w-3" />
                {data.content.split(/\s+/).filter(Boolean).length} words
              </span>
              {data.templateUsed && (
                <Badge variant="outline" className="text-xs">
                  Template
                </Badge>
              )}
              {data.promptUsed && (
                <Badge variant="outline" className="text-xs">
                  Custom
                </Badge>
              )}
            </div>
          )}
          
          {data.isPlaceholder && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  {data.generationStatus === "processing" ? (
                    <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
                  ) : data.generationStatus === "queued" ? (
                    <Clock className="h-3 w-3 text-amber-500" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {data.generationStatus === "queued" && "Waiting to process..."}
                  {data.generationStatus === "processing" && "Generating content..."}
                  {data.generationStatus === "done" && "Generation complete!"}
                  {data.generationStatus === "failed" && "Generation failed"}
                </span>
                {data.expectedCount && data.expectedCount > 1 && (
                  <Badge variant="outline" className="text-xs">
                    {data.expectedCount} variations
                  </Badge>
                )}
              </div>
              
              {/* Progress bar for visual feedback */}
              {data.generationStatus === "processing" && (
                <div className="w-full bg-gray-200 rounded-full h-1">
                  <div className="bg-blue-500 h-1 rounded-full animate-pulse" style={{ width: "60%" }}></div>
                </div>
              )}
              
              {data.generationStatus === "queued" && (
                <div className="w-full bg-gray-200 rounded-full h-1">
                  <div className="bg-amber-500 h-1 rounded-full animate-pulse" style={{ width: "20%" }}></div>
                </div>
              )}
            </div>
          )}
        </CardContent>
        </Card>
        
        <Handle type="source" position={Position.Bottom} id="source" />
      </div>
    </>
  );
});

IdeationNode.displayName = "IdeationNode";