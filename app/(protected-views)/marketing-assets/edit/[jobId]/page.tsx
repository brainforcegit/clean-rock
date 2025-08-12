"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { AssetPreview } from "../../components/AssetPreview";
import { SourcePreview } from "../../components/SourcePreview";
import { GenerateVariationsModal } from "../../components/GenerateVariationsModal";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Loader2, 
  RefreshCw,
  Brain,
  Sparkles,
  Eye 
} from "lucide-react";

interface EditPageProps {
  params: Promise<{
    jobId: string;
  }>;
}

export default async function EditJobPage({ params }: EditPageProps) {
  const resolvedParams = await params;
  
  return <EditJobPageContent jobId={resolvedParams.jobId} />;
}

function EditJobPageContent({ jobId }: { jobId: string }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [isGeneratingVariations, setIsGeneratingVariations] = useState(false);
  const [showSourcePreview, setShowSourcePreview] = useState(false);
  const [showVariationsModal, setShowVariationsModal] = useState(false);
  const createJob = useMutation(api.jobs.createJob);

  const job = useQuery(
    api.jobs.getJob,
    jobId ? { jobId: jobId as any } : "skip"
  );

  const handleGenerateVariations = async (settings: {
    variationCount: number;
    customPrompt?: string;
  }) => {
    if (!job || !user?.email) return;
    
    setIsGeneratingVariations(true);
    // Close modal immediately after starting generation
    setShowVariationsModal(false);
    
    try {
      const newJobId = await createJob({
        sourceId: job.sourceId,
        ownerEmail: user.email,
        formats: job.formats,
        model: job.model || "claude-4-sonnet",
        variationCount: settings.variationCount,
        customPrompt: settings.customPrompt,
        templateId: job.templateId,
        attachedTemplates: job.attachedTemplates,
      });
      
      toast({
        title: "Generating variations...",
        description: `Creating ${settings.variationCount} new variation${settings.variationCount > 1 ? 's' : ''} for each format`,
      });
      
      // Navigate to the new job
      router.push(`/marketing-assets/edit/${newJobId}`);
    } catch (error) {
      toast({
        title: "Failed to generate variations",
        description: "Please try again",
        variant: "destructive",
      });
      setIsGeneratingVariations(false);
    }
  };

  const getModelBadge = (model: string) => {
    return model === "claude-4-sonnet" ? (
      <Badge variant="secondary" className="text-xs">
        <Sparkles className="w-3 h-3 mr-1" />
        Claude 4
      </Badge>
    ) : (
      <Badge variant="secondary" className="text-xs">
        <Brain className="w-3 h-3 mr-1" />
        GPT-4
      </Badge>
    );
  };

  if (!user) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-muted-foreground">Please log in to view this content</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (job === undefined) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="text-center py-12">
          <CardContent>
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Loading content...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (job === null) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-muted-foreground">Content not found</p>
            <Link 
              href="/marketing-assets/history" 
              className="inline-flex items-center mt-4 text-sm text-primary hover:underline"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to History
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link 
            href="/marketing-assets/history" 
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to History
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {getModelBadge(job.model || "gpt-4")}
          {job.variationCount && job.variationCount > 1 && (
            <Badge variant="outline" className="text-xs">
              {job.variationCount} variations
            </Badge>
          )}
        </div>
      </div>

      {/* Source Content Card */}
      {job.source && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <span>Source Content</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSourcePreview(true)}
              >
                <Eye className="mr-2 h-4 w-4" />
                View Full Source
              </Button>
            </CardTitle>
            <CardDescription>
              {job.source?.metadata?.youtubeVideoId && "YouTube Video"}
              {job.source?.metadata?.twitterType === "profile" && `Twitter Profile: @${job.source.metadata.twitterHandle}`}
              {job.source?.metadata?.twitterType === "tweet" && "Twitter Tweet"}
              {!job.source?.metadata?.youtubeVideoId && !job.source?.metadata?.twitterType && job.source?.url && "Web URL"}
              {job.source?.type === "text" && "Text Content"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-muted/50 rounded-lg p-4 max-h-32 overflow-y-auto">
              <p className="text-sm text-muted-foreground line-clamp-4">
                {job.source?.content || job.source?.metadata?.transcriptText || job.source?.metadata?.description || "No preview available"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Assets</CardTitle>
          <CardDescription>
            {job.formats.length} format{job.formats.length > 1 ? 's' : ''} • 
            {job.variationCount || 1} variation{(job.variationCount || 1) > 1 ? 's' : ''} per format
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AssetPreview jobId={jobId} job={job} />
          
          {/* Actions */}
          <div className="mt-6 flex justify-between">
            <Link
              href="/marketing-assets/generate"
              className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Generate New Content
            </Link>
            
            <Button
              onClick={() => setShowVariationsModal(true)}
              disabled={job.status !== "done"}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Generate More Variations
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Source Preview Dialog */}
      <SourcePreview
        source={job.source || null}
        open={showSourcePreview}
        onOpenChange={setShowSourcePreview}
      />
      
      {/* Generate Variations Modal */}
      <GenerateVariationsModal
        isOpen={showVariationsModal}
        onClose={() => setShowVariationsModal(false)}
        onConfirm={handleGenerateVariations}
        isGenerating={isGeneratingVariations}
        job={job}
      />
    </div>
  );
}