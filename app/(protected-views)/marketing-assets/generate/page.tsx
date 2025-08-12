"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { 
  Link2, 
  Upload, 
  FileText, 
  Loader2, 
  Wand2, 
  ArrowRight,
  Sparkles,
  Youtube,
  Twitter,
  Globe,
  AlertCircle
} from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Doc } from "@/convex/_generated/dataModel";
import { FileUpload } from "../components/FileUpload";
import { FormatSelector } from "./components/FormatSelector";
import { TemplateSelector } from "./components/TemplateSelector";
import { ProjectSelector } from "./components/ProjectSelector";

type MediaFormat = 
  | "facebook_ad"
  | "linkedin_post" 
  | "tweet_thread"
  | "instagram_caption"
  | "cold_email"
  | "newsletter"
  | "youtube_script"
  | "blog_post"
  | "swipe_file"
  | "value_prop";

const QUICK_FORMATS: { value: MediaFormat; label: string; icon: string }[] = [
  { value: "facebook_ad", label: "Facebook Ad", icon: "📱" },
  { value: "linkedin_post", label: "LinkedIn Post", icon: "💼" },
  { value: "tweet_thread", label: "Tweet Thread", icon: "🐦" },
  { value: "cold_email", label: "Cold Email", icon: "📧" },
];

export default function GenerateContentPageSimplified() {
  const { user } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const createSource = useMutation(api.sources.ingestSource);
  const createYouTubeSource = useAction(api.youtubeSource.ingestYouTubeSource);
  const createTwitterSource = useAction(api.twitterSource.ingestTwitterSource);
  const createJob = useMutation(api.jobs.createJob);
  
  const [url, setUrl] = useState("");
  const [textContent, setTextContent] = useState("");
  const [selectedFormats, setSelectedFormats] = useState<MediaFormat[]>(["facebook_ad"]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [inputType, setInputType] = useState<"url" | "text" | "file">("url");
  const [uploadedFile, setUploadedFile] = useState<any>(null);
  
  // Fetch user projects
  const projects = useQuery(
    api.projects.getUserProjects,
    user?.email ? { ownerEmail: user.email } : "skip"
  );
  
  // Check for pre-selected source
  const sourceId = searchParams.get("sourceId");
  const existingSource = useQuery(
    api.sources.getSource,
    sourceId ? { sourceId: sourceId as any } : "skip"
  );

  useEffect(() => {
    if (existingSource) {
      if (existingSource.url) {
        setUrl(existingSource.url);
        setInputType("url");
      } else if (existingSource.content) {
        setTextContent(existingSource.content);
        setInputType("text");
      }
    }
  }, [existingSource]);

  // Detect content type from URL
  const getUrlType = (url: string) => {
    if (url.includes("youtube.com") || url.includes("youtu.be")) return "youtube";
    if (url.includes("twitter.com") || url.includes("x.com")) return "twitter";
    return "web";
  };

  const handleSubmit = async () => {
    if (!user?.email) {
      toast({
        title: "Authentication required",
        description: "Please sign in to generate content",
        variant: "destructive",
      });
      return;
    }

    if (!selectedFormats.length) {
      toast({
        title: "Select formats",
        description: "Please select at least one output format",
        variant: "destructive",
      });
      return;
    }

    if (inputType === "url" && !url.trim()) {
      toast({
        title: "URL required",
        description: "Please enter a URL to generate content from",
        variant: "destructive",
      });
      return;
    }

    if (inputType === "text" && !textContent.trim()) {
      toast({
        title: "Content required",
        description: "Please enter some text content",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);

    try {
      let sourceId = existingSource?._id;
      
      if (!sourceId) {
        // Create new source based on input type
        if (inputType === "url") {
          const urlType = getUrlType(url);
          
          if (urlType === "youtube") {
            sourceId = await createYouTubeSource({
              url,
              ownerEmail: user.email,
            });
          } else if (urlType === "twitter") {
            sourceId = await createTwitterSource({
              url,
              ownerEmail: user.email,
            });
          } else {
            sourceId = await createSource({
              type: "url",
              url,
              ownerEmail: user.email,
            });
          }
        } else if (inputType === "text") {
          sourceId = await createSource({
            type: "text",
            content: textContent,
            ownerEmail: user.email,
            metadata: {
              title: "Text Content",
              description: textContent.slice(0, 100) + "...",
            },
          });
        } else if (inputType === "file" && uploadedFile) {
          if (!uploadedFile.storageId) {
            throw new Error("File upload is not yet supported. Please use URL or text input instead.");
          }
          sourceId = await createSource({
            type: "file",
            fileStorageId: uploadedFile.storageId,
            ownerEmail: user.email,
            metadata: {
              title: uploadedFile.name,
              fileSize: uploadedFile.size,
              mimeType: uploadedFile.type,
            },
          });
        }
      }

      if (!sourceId) {
        throw new Error("Failed to create source");
      }

      // Create job with simplified settings
      const jobId = await createJob({
        sourceId: sourceId as any,
        ownerEmail: user.email,
        formats: selectedFormats,
        model: "gpt-4",
        variationCount: 1,
        projectId: selectedProjectId as any,
        customPrompt: customPrompt || undefined,
      });

      toast({
        title: "Content generation started",
        description: "Your content is being generated...",
      });

      router.push(`/marketing-assets/edit/${jobId}`);
    } catch (error) {
      console.error("Generation error:", error);
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Failed to generate content",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleFormat = (format: MediaFormat) => {
    setSelectedFormats(prev => 
      prev.includes(format) 
        ? prev.filter(f => f !== format)
        : [...prev, format]
    );
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Generate Marketing Content</h1>
        <p className="text-muted-foreground">
          Transform content into marketing materials
        </p>
      </div>

      <div className="space-y-6">
        {/* Input Section */}
        <Card>
          <CardHeader>
            <CardTitle>Content Source</CardTitle>
            <CardDescription>
              Add the content you want to transform
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Input Type Selector */}
            <div className="flex gap-2 mb-4">
              <Button
                variant={inputType === "url" ? "default" : "outline"}
                size="sm"
                onClick={() => setInputType("url")}
              >
                <Link2 className="mr-2 h-4 w-4" />
                URL
              </Button>
              <Button
                variant={inputType === "text" ? "default" : "outline"}
                size="sm"
                onClick={() => setInputType("text")}
              >
                <FileText className="mr-2 h-4 w-4" />
                Text
              </Button>
              <Button
                variant={inputType === "file" ? "default" : "outline"}
                size="sm"
                onClick={() => setInputType("file")}
              >
                <Upload className="mr-2 h-4 w-4" />
                File
              </Button>
            </div>

            {/* URL Input */}
            {inputType === "url" && (
              <div className="space-y-2">
                <div className="relative">
                  <Input
                    placeholder="Paste any URL (YouTube, Twitter, Blog, etc.)"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="pr-10"
                  />
                  {url && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {getUrlType(url) === "youtube" && <Youtube className="h-4 w-4 text-red-500" />}
                      {getUrlType(url) === "twitter" && <Twitter className="h-4 w-4 text-blue-400" />}
                      {getUrlType(url) === "web" && <Globe className="h-4 w-4 text-gray-500" />}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Supports YouTube videos, Twitter profiles/tweets, and any web page
                </p>
              </div>
            )}

            {/* Text Input */}
            {inputType === "text" && (
              <div className="space-y-2">
                <Textarea
                  placeholder="Paste or type your content here..."
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  className="min-h-[150px]"
                />
                <p className="text-xs text-muted-foreground">
                  Enter any text content you want to transform
                </p>
              </div>
            )}

            {/* File Upload */}
            {inputType === "file" && (
              <FileUpload
                onFileSelect={(file) => setUploadedFile(file)}
              />
            )}
          </CardContent>
        </Card>

        {/* Output Formats */}
        <Card>
          <CardHeader>
            <CardTitle>Output Formats</CardTitle>
            <CardDescription>
              Select the marketing formats you want to generate
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Quick Formats */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {QUICK_FORMATS.map((format) => (
                <Button
                  key={format.value}
                  variant={selectedFormats.includes(format.value) ? "default" : "outline"}
                  className="justify-start"
                  onClick={() => toggleFormat(format.value)}
                >
                  <span className="mr-2">{format.icon}</span>
                  {format.label}
                  {selectedFormats.includes(format.value) && (
                    <Badge variant="secondary" className="ml-auto">
                      <Sparkles className="h-3 w-3" />
                    </Badge>
                  )}
                </Button>
              ))}
            </div>
            
            {/* More Formats */}
            <FormatSelector
              selectedFormats={selectedFormats}
              onFormatsChange={(formats) => setSelectedFormats(formats as MediaFormat[])}
            />
          </CardContent>
        </Card>

        {/* Optional Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Advanced Options</CardTitle>
            <CardDescription>
              Optional settings to customize your output
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Project Selector */}
            <div className="space-y-2">
              <Label>Project (Optional)</Label>
              <ProjectSelector
                projects={projects || []}
                selectedProjectId={selectedProjectId}
                onProjectSelect={setSelectedProjectId}
              />
              <p className="text-xs text-muted-foreground">
                Apply project-specific templates and brand tone
              </p>
            </div>

            {/* Custom Instructions */}
            <div className="space-y-2">
              <Label>Custom Instructions (Optional)</Label>
              <Textarea
                placeholder="Add any specific instructions for the AI..."
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="min-h-[80px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* Generate Button */}
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => router.push("/marketing-assets/sources")}
          >
            View Sources
          </Button>
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={isGenerating || (!url && !textContent && !uploadedFile)}
            className="min-w-[180px]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Wand2 className="mr-2 h-4 w-4" />
                Generate Content
              </>
            )}
          </Button>
        </div>

        {/* Info Alert */}
        <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
          <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
              How it works
            </p>
            <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
              1. Add your source content (URL, text, or file)<br/>
              2. Select the marketing formats you need<br/>
              3. Optionally choose a project for brand consistency<br/>
              4. Click generate and let AI create your content
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}