"use client";

import { useState } from "react";
import { useAction, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ArrowRight, 
  Sparkles, 
  FileText, 
  Loader2, 
  Save,
  Copy,
  CheckCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceToTemplateConverterProps {
  source: Doc<"sources">;
  isOpen: boolean;
  onClose: () => void;
  ownerEmail: string;
}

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

const MEDIA_FORMATS: { value: MediaFormat; label: string; icon: string }[] = [
  { value: "facebook_ad", label: "Facebook Ad", icon: "📱" },
  { value: "linkedin_post", label: "LinkedIn Post", icon: "💼" },
  { value: "tweet_thread", label: "Tweet Thread", icon: "🐦" },
  { value: "instagram_caption", label: "Instagram Caption", icon: "📸" },
  { value: "cold_email", label: "Cold Email", icon: "📧" },
  { value: "newsletter", label: "Newsletter", icon: "📰" },
  { value: "youtube_script", label: "YouTube Script", icon: "🎥" },
  { value: "blog_post", label: "Blog Post", icon: "📝" },
  { value: "swipe_file", label: "Swipe File", icon: "📋" },
  { value: "value_prop", label: "Value Prop", icon: "💡" },
];

export function SourceToTemplateConverter({ source, isOpen, onClose, ownerEmail }: SourceToTemplateConverterProps) {
  const { toast } = useToast();
  const convertSource = useAction(api.sourceConversion.convertSourceToTemplate);
  const batchConvert = useAction(api.sourceConversion.batchConvertSource);
  
  const [selectedFormat, setSelectedFormat] = useState<MediaFormat>("facebook_ad");
  const [customPrompt, setCustomPrompt] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [convertedContent, setConvertedContent] = useState<string | null>(null);
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedFormats, setSelectedFormats] = useState<MediaFormat[]>([]);
  const [batchResults, setBatchResults] = useState<any[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleConvert = async () => {
    if (isBatchMode && selectedFormats.length === 0) {
      toast({
        title: "Select formats",
        description: "Please select at least one format for batch conversion",
        variant: "destructive",
      });
      return;
    }

    setIsConverting(true);
    setConvertedContent(null);
    setBatchResults([]);

    try {
      if (isBatchMode) {
        const results = await batchConvert({
          sourceId: source._id,
          targetFormats: selectedFormats,
          customPrompt: customPrompt || undefined,
          model: "gpt-4o",
          ownerEmail,
        });
        setBatchResults(results);
        toast({
          title: "Batch conversion complete",
          description: `Successfully converted to ${results.filter((r: any) => !r.error).length} formats`,
        });
      } else {
        const result = await convertSource({
          sourceId: source._id,
          targetFormat: selectedFormat,
          customPrompt: customPrompt || undefined,
          model: "gpt-4o",
          saveAsTemplate: saveAsTemplate && !!templateName,
          templateName: templateName || undefined,
          ownerEmail,
        });
        setConvertedContent(result.content);
        
        if (saveAsTemplate && templateName) {
          toast({
            title: "Template saved",
            description: "Your converted content has been saved as a template",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Conversion failed",
        description: "Failed to convert the source. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsConverting(false);
    }
  };

  const copyToClipboard = async (content: string, id: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast({
      title: "Copied to clipboard",
      description: "The content has been copied",
    });
  };

  const toggleFormatSelection = (format: MediaFormat) => {
    setSelectedFormats(prev => 
      prev.includes(format) 
        ? prev.filter(f => f !== format)
        : [...prev, format]
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Convert Source to Template
          </DialogTitle>
          <DialogDescription>
            Transform your source content into different marketing formats with AI
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="space-y-6 p-1">
            {/* Source Preview */}
            <Card className="bg-muted/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Source Content</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {source.metadata?.title || source.content?.slice(0, 150) || "No content"}...
                </p>
              </CardContent>
            </Card>

            {/* Conversion Mode Toggle */}
            <div className="flex items-center gap-4">
              <Button
                variant={!isBatchMode ? "default" : "outline"}
                size="sm"
                onClick={() => setIsBatchMode(false)}
              >
                Single Format
              </Button>
              <Button
                variant={isBatchMode ? "default" : "outline"}
                size="sm"
                onClick={() => setIsBatchMode(true)}
              >
                Batch Convert
              </Button>
            </div>

            {/* Format Selection */}
            {!isBatchMode ? (
              <div className="space-y-2">
                <Label>Target Format</Label>
                <Select value={selectedFormat} onValueChange={(v) => setSelectedFormat(v as MediaFormat)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEDIA_FORMATS.map((format) => (
                      <SelectItem key={format.value} value={format.value}>
                        <span className="flex items-center gap-2">
                          <span>{format.icon}</span>
                          {format.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Select Formats (Choose multiple)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {MEDIA_FORMATS.map((format) => (
                    <Button
                      key={format.value}
                      variant={selectedFormats.includes(format.value) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleFormatSelection(format.value)}
                      className="justify-start"
                    >
                      <span className="mr-2">{format.icon}</span>
                      {format.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Prompt */}
            <div className="space-y-2">
              <Label htmlFor="prompt">Custom Instructions (Optional)</Label>
              <Textarea
                id="prompt"
                placeholder="Add any specific instructions for the conversion..."
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="min-h-[80px]"
              />
            </div>

            {/* Save as Template Option (Single mode only) */}
            {!isBatchMode && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="save-template"
                    checked={saveAsTemplate}
                    onChange={(e) => setSaveAsTemplate(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="save-template" className="cursor-pointer">
                    Save as template after conversion
                  </Label>
                </div>
                {saveAsTemplate && (
                  <Input
                    placeholder="Template name..."
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                  />
                )}
              </div>
            )}

            {/* Results */}
            {convertedContent && !isBatchMode && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">Converted Content</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(convertedContent, "single")}
                    >
                      {copiedId === "single" ? (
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
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[200px]">
                    <pre className="whitespace-pre-wrap text-sm">{convertedContent}</pre>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}

            {/* Batch Results */}
            {batchResults.length > 0 && isBatchMode && (
              <div className="space-y-3">
                <h3 className="font-semibold">Conversion Results</h3>
                {batchResults.map((result, index) => (
                  <Card key={index} className={result.error ? "border-destructive" : ""}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-2">
                          {MEDIA_FORMATS.find(f => f.value === result.format)?.icon}
                          {MEDIA_FORMATS.find(f => f.value === result.format)?.label}
                        </CardTitle>
                        {!result.error && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(result.content, result.format)}
                          >
                            {copiedId === result.format ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      {result.error ? (
                        <p className="text-sm text-destructive">Error: {result.error}</p>
                      ) : (
                        <ScrollArea className="h-[150px]">
                          <pre className="whitespace-pre-wrap text-sm">{result.content}</pre>
                        </ScrollArea>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleConvert} 
            disabled={isConverting || (isBatchMode && selectedFormats.length === 0)}
          >
            {isConverting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Converting...
              </>
            ) : (
              <>
                <ArrowRight className="mr-2 h-4 w-4" />
                Convert
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}