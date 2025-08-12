"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Globe, 
  FileText, 
  Youtube, 
  Twitter, 
  ArrowRight,
  Upload,
  Link2,
  Type,
  Loader2
} from "lucide-react";
import { useToast } from "@/components/hooks/use-toast";
import { useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/contexts/auth-context";

export default function ImportSourcePage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [textContent, setTextContent] = useState("");
  const [activeTab, setActiveTab] = useState("url");

  const createSource = useMutation(api.sources.ingestSource);
  const createYouTubeSource = useAction(api.youtubeSource.ingestYouTubeSource);
  const createTwitterSource = useAction(api.twitterSource.ingestTwitterSource);

  const detectSourceType = (url: string) => {
    if (url.includes("youtube.com") || url.includes("youtu.be")) {
      return "youtube";
    } else if (url.includes("twitter.com") || url.includes("x.com")) {
      return "twitter";
    }
    return "url";
  };

  const handleImport = async () => {
    if (!user?.email) {
      toast({
        title: "Error",
        description: "Please sign in to import sources",
        variant: "destructive",
      });
      return;
    }

    if (activeTab === "url" && !inputValue.trim()) {
      toast({
        title: "Error",
        description: "Please enter a URL",
        variant: "destructive",
      });
      return;
    }

    if (activeTab === "text" && !textContent.trim()) {
      toast({
        title: "Error",
        description: "Please enter some text content",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      let sourceId: Id<"sources"> | undefined;

      if (activeTab === "url") {
        const sourceType = detectSourceType(inputValue);
        
        if (sourceType === "youtube") {
          const result = await createYouTubeSource({ 
            url: inputValue,
            ownerEmail: user.email
          });
          sourceId = result.sourceId;
        } else if (sourceType === "twitter") {
          const result = await createTwitterSource({ 
            url: inputValue,
            ownerEmail: user.email
          });
          sourceId = result.sourceId;
        } else {
          sourceId = await createSource({
            type: "url",
            url: inputValue,
            content: "",
            ownerEmail: user.email
          });
        }
      } else if (activeTab === "text") {
        sourceId = await createSource({
          type: "text",
          content: textContent,
          ownerEmail: user.email
        });
      }

      toast({
        title: "Success",
        description: "Source imported successfully",
      });

      // Navigate to ideation page with the new source
      if (sourceId) {
        router.push(`/marketing-assets/ideation?sourceId=${sourceId}`);
      } else {
        router.push("/marketing-assets/ideation");
      }
    } catch (error) {
      console.error("Import error:", error);
      toast({
        title: "Error",
        description: "Failed to import source. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoToLibrary = () => {
    router.push("/marketing-assets/sources");
  };

  const handleGoToIdeation = () => {
    router.push("/marketing-assets/ideation");
  };

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Import Source</h1>
        <p className="text-muted-foreground">
          Import content from various sources to use in your marketing materials
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Choose Import Method</CardTitle>
          <CardDescription>
            Select how you want to import your content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url">
                <Link2 className="mr-2 h-4 w-4" />
                URL
              </TabsTrigger>
              <TabsTrigger value="text">
                <Type className="mr-2 h-4 w-4" />
                Text
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="url" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="url-input">Enter URL</Label>
                <Input
                  id="url-input"
                  placeholder="https://example.com/article or YouTube/Twitter URL"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={loading}
                />
                <p className="text-sm text-muted-foreground">
                  Supported: YouTube videos, Twitter/X posts, and web articles
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4">
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center p-6">
                    <Youtube className="h-8 w-8 mb-2 text-red-600" />
                    <p className="text-sm font-medium">YouTube</p>
                  </CardContent>
                </Card>
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center p-6">
                    <Twitter className="h-8 w-8 mb-2 text-blue-400" />
                    <p className="text-sm font-medium">Twitter/X</p>
                  </CardContent>
                </Card>
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center p-6">
                    <Globe className="h-8 w-8 mb-2 text-green-600" />
                    <p className="text-sm font-medium">Web Articles</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="text" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="text-input">Enter Text Content</Label>
                <Textarea
                  id="text-input"
                  placeholder="Paste or type your content here..."
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  disabled={loading}
                  rows={8}
                />
                <p className="text-sm text-muted-foreground">
                  Import any text content to use as a source for generation
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button
          onClick={handleImport}
          disabled={loading}
          size="lg"
          className="flex-1"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Importing...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Import & Go to Ideation
            </>
          )}
        </Button>
        
        <Button
          variant="outline"
          onClick={handleGoToLibrary}
          size="lg"
        >
          <FileText className="mr-2 h-4 w-4" />
          View Library
        </Button>
        
        <Button
          variant="outline"
          onClick={handleGoToIdeation}
          size="lg"
        >
          <ArrowRight className="mr-2 h-4 w-4" />
          Go to Ideation
        </Button>
      </div>
    </div>
  );
}