"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Filter, 
  Library, 
  Youtube, 
  Twitter, 
  Link2, 
  FileText, 
  Calendar,
  MoreVertical,
  Trash2,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  Eye,
  ArrowRight,
  Lightbulb
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SourcePreview } from "../components/SourcePreview";
import { SourceToTemplateConverter } from "../components/SourceToTemplateConverter";
import { Doc } from "@/convex/_generated/dataModel";

type Source = Doc<"sources">;

export default function SourcesLibraryPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const sources = useQuery(api.sources.getSourcesByOwner, 
    user?.email ? { ownerEmail: user.email } : "skip"
  );
  const deleteSource = useMutation(api.sources.deleteSource);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceTypeFilter, setSourceTypeFilter] = useState<"all" | "youtube" | "twitter" | "url" | "text">("all");
  const [deleteSourceId, setDeleteSourceId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewSource, setPreviewSource] = useState<Source | null>(null);
  const [convertSource, setConvertSource] = useState<Source | null>(null);

  // Filter sources based on search and type
  const filteredSources = useMemo(() => {
    if (!sources) return [];
    
    return sources.filter((source: Source) => {
      // Type filter
      if (sourceTypeFilter !== "all") {
        if (sourceTypeFilter === "youtube" && !source.metadata?.youtubeVideoId) return false;
        if (sourceTypeFilter === "twitter" && !source.metadata?.twitterType) return false;
        if (sourceTypeFilter === "url" && (source.metadata?.youtubeVideoId || source.metadata?.twitterType)) return false;
        if (sourceTypeFilter === "text" && source.type !== "text") return false;
      }
      
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const searchableText = [
          source.metadata?.title || "",
          source.metadata?.description || "",
          source.url || "",
          source.content || "",
          source.metadata?.twitterHandle || "",
        ].join(" ").toLowerCase();
        
        return searchableText.includes(query);
      }
      
      return true;
    });
  }, [sources, sourceTypeFilter, searchQuery]);

  const handleDelete = async () => {
    if (!deleteSourceId || !user?.email) return;
    
    setIsDeleting(true);
    try {
      await deleteSource({
        sourceId: deleteSourceId as any,
        ownerEmail: user.email,
      });
      
      toast({
        title: "Source deleted",
        description: "The source has been removed from your library",
      });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: "Could not delete the source. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteSourceId(null);
    }
  };

  const handleReuse = (sourceId: string) => {
    // Navigate to generate page with source pre-selected
    router.push(`/marketing-assets/generate?sourceId=${sourceId}`);
  };

  const handleToIdeation = (sourceId: string) => {
    // Navigate to ideation page with source pre-selected
    router.push(`/marketing-assets/ideation?sourceId=${sourceId}`);
  };

  const getSourceIcon = (source: Source) => {
    if (source.metadata?.youtubeVideoId) return <Youtube className="h-4 w-4" />;
    if (source.metadata?.twitterType) return <Twitter className="h-4 w-4" />;
    if (source.type === "text") return <FileText className="h-4 w-4" />;
    return <Link2 className="h-4 w-4" />;
  };

  const getSourceBadge = (source: Source) => {
    if (source.metadata?.youtubeVideoId) {
      return <Badge variant="secondary">YouTube</Badge>;
    }
    if (source.metadata?.twitterType === "profile") {
      return <Badge variant="secondary">Twitter Profile</Badge>;
    }
    if (source.metadata?.twitterType === "tweet") {
      return <Badge variant="secondary">Tweet</Badge>;
    }
    if (source.type === "text") {
      return <Badge variant="secondary">Text</Badge>;
    }
    return <Badge variant="secondary">URL</Badge>;
  };

  const getSourceDescription = (source: Source) => {
    if (source.metadata?.youtubeVideoId) {
      const transcript = source.metadata?.transcriptText;
      return transcript ? transcript.slice(0, 150) + (transcript.length > 150 ? "..." : "") : `Video ID: ${source.metadata.youtubeVideoId}`;
    }
    if (source.metadata?.twitterType === "profile") {
      const tweetCount = source.metadata.twitterTweets?.length || 0;
      const topTweet = source.metadata.twitterTweets?.[0];
      if (topTweet) {
        return `@${source.metadata.twitterHandle} • ${tweetCount} tweets\n"${topTweet.text.slice(0, 100)}..."`;
      }
      return `@${source.metadata.twitterHandle} • ${tweetCount} tweets`;
    }
    if (source.metadata?.twitterType === "tweet") {
      const tweet = source.metadata.twitterTweetData;
      if (tweet?.text) {
        return tweet.text.slice(0, 150) + (tweet.text.length > 150 ? "..." : "");
      }
      const stats = source.metadata.twitterTweetData?.stats;
      if (stats) {
        return `${stats.likes} likes • ${stats.retweets} retweets`;
      }
    }
    if (source.content) {
      return source.content.slice(0, 150) + (source.content.length > 150 ? "..." : "");
    }
    return source.metadata?.description || "No description";
  };

  if (!user) {
    return (
      <div className="container mx-auto py-8 px-4">
        <p>Please sign in to view your sources.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Library className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Source Library</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push("/marketing-assets/ideation")}>
              <Lightbulb className="mr-2 h-4 w-4" />
              Go to Ideation
            </Button>
            <Button onClick={() => router.push("/marketing-assets/import")}>
              <Plus className="mr-2 h-4 w-4" />
              Import Source
            </Button>
          </div>
        </div>
        <p className="text-muted-foreground">
          All your scraped content in one place. Reuse any source to generate new marketing materials.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-4">
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search sources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Tabs value={sourceTypeFilter} onValueChange={(v) => setSourceTypeFilter(v as any)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="youtube">
                <Youtube className="mr-2 h-4 w-4" />
                YouTube
              </TabsTrigger>
              <TabsTrigger value="twitter">
                <Twitter className="mr-2 h-4 w-4" />
                Twitter
              </TabsTrigger>
              <TabsTrigger value="url">
                <Link2 className="mr-2 h-4 w-4" />
                URLs
              </TabsTrigger>
              <TabsTrigger value="text">
                <FileText className="mr-2 h-4 w-4" />
                Text
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        <div className="text-sm text-muted-foreground">
          {filteredSources.length} {filteredSources.length === 1 ? "source" : "sources"} found
        </div>
      </div>

      {/* Sources Grid */}
      {sources === undefined ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredSources.length === 0 ? (
        <Card className="p-12 text-center">
          <Library className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No sources found</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery || sourceTypeFilter !== "all" 
              ? "Try adjusting your filters"
              : "Start by adding your first source"}
          </p>
          {!searchQuery && sourceTypeFilter === "all" && (
            <Button onClick={() => router.push("/marketing-assets/generate")}>
              Add Your First Source
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSources.map((source: Source) => (
            <Card key={source._id} className="group hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {getSourceIcon(source)}
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base line-clamp-1">
                        {source.metadata?.title || "Untitled Source"}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        {getSourceBadge(source)}
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(source.createdAt, { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setPreviewSource(source)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Content
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleReuse(source._id)}>
                        <Copy className="mr-2 h-4 w-4" />
                        Reuse Source
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToIdeation(source._id)}>
                        <Lightbulb className="mr-2 h-4 w-4" />
                        Use in Ideation
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConvertSource(source)}>
                        <ArrowRight className="mr-2 h-4 w-4" />
                        Convert to Template
                      </DropdownMenuItem>
                      {source.url && (
                        <DropdownMenuItem asChild>
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View Original
                          </a>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem 
                        onClick={() => setDeleteSourceId(source._id)}
                        className="text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <CardDescription className="text-sm whitespace-pre-line line-clamp-3">
                  {getSourceDescription(source)}
                </CardDescription>
                
                {/* Show engagement stats for Twitter */}
                {source.metadata?.twitterType === "tweet" && source.metadata?.twitterTweetData?.stats && (
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>❤️ {source.metadata.twitterTweetData.stats.likes?.toLocaleString()}</span>
                    <span>🔁 {source.metadata.twitterTweetData.stats.retweets?.toLocaleString()}</span>
                    <span>💬 {source.metadata.twitterTweetData.stats.replies?.toLocaleString()}</span>
                  </div>
                )}
                
                {/* Show tweet count for Twitter profiles */}
                {source.metadata?.twitterType === "profile" && source.metadata?.twitterUserData && (
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>👥 {source.metadata.twitterUserData.followers?.toLocaleString()} followers</span>
                  </div>
                )}
                
                {/* Show duration for YouTube */}
                {source.metadata?.youtubeVideoId && source.metadata?.transcriptText && (
                  <div className="text-xs text-muted-foreground">
                    📝 {source.metadata.transcriptText.split(' ').length} words
                  </div>
                )}
                
                <div className="flex gap-2 pt-2">
                  <Button 
                    className="flex-1"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleReuse(source._id)}
                  >
                    Generate Content
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    onClick={() => handleToIdeation(source._id)}
                    title="Use in Ideation"
                  >
                    <Lightbulb className="h-3 w-3" />
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewSource(source)}
                    title="Preview"
                  >
                    <Eye className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteSourceId} onOpenChange={() => setDeleteSourceId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Source?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this source from your library. 
              Any content generated from this source will remain unchanged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Source Preview Dialog */}
      <SourcePreview
        source={previewSource}
        open={!!previewSource}
        onOpenChange={(open) => !open && setPreviewSource(null)}
      />
      
      {/* Source to Template Converter */}
      {convertSource && user?.email && (
        <SourceToTemplateConverter
          source={convertSource}
          isOpen={!!convertSource}
          onClose={() => setConvertSource(null)}
          ownerEmail={user.email}
        />
      )}
    </div>
  );
}