"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Copy, Check } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/hooks/use-toast";
import { Doc } from "@/convex/_generated/dataModel";

interface PromptPreviewProps {
  formats: string[];
  selectedProject?: Doc<"projects"> & { templateDetails?: Record<string, any> };
  customPrompt?: string;
  sourceContent?: string;
  attachedTemplates?: any[];
}

const FORMAT_LABELS: Record<string, string> = {
  facebook_ad: "Facebook Ad",
  linkedin_post: "LinkedIn Post", 
  tweet_thread: "Tweet Thread",
  instagram_caption: "Instagram Caption",
  cold_email: "Cold Email",
  newsletter: "Newsletter",
  youtube_script: "YouTube Script",
  blog_post: "Blog Post",
  swipe_file: "Swipe File",
  value_prop: "Value Prop",
};

export function PromptPreview({ formats, selectedProject, customPrompt, sourceContent, attachedTemplates }: PromptPreviewProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const generatePromptForFormat = (format: string) => {
    const formatLabel = FORMAT_LABELS[format] || format;
    let prompt = `Create a ${formatLabel.toLowerCase()} based on the following source content:\n\n`;
    
    if (sourceContent) {
      prompt += `${sourceContent}\n\n`;
    } else {
      prompt += `[Source content will be inserted here]\n\n`;
    }

    // Add project template if available
    const projectTemplate = selectedProject?.templateDetails?.[format];
    if (projectTemplate) {
      prompt += `Use this template as a style guide:\n${projectTemplate.content}\n\n`;
    }

    // Add attached templates
    if (attachedTemplates && attachedTemplates.length > 0) {
      const formatTemplates = attachedTemplates.filter(t => t.format === format);
      if (formatTemplates.length > 0) {
        prompt += `Additional template references:\n`;
        formatTemplates.forEach((template, index) => {
          prompt += `${index + 1}. ${template.name}:\n${template.content}\n\n`;
        });
      }
    }

    // Add project default prompt
    const projectDefaultPrompt = selectedProject?.defaultPrompts?.[format as keyof typeof selectedProject.defaultPrompts];
    if (projectDefaultPrompt) {
      prompt += `Project guidelines: ${projectDefaultPrompt}\n\n`;
    }

    // Add custom prompt
    if (customPrompt) {
      prompt += `Additional instructions: ${customPrompt}\n\n`;
    }

    prompt += `Requirements:\n`;
    prompt += `- Match the ${formatLabel.toLowerCase()} format and style\n`;
    prompt += `- Maintain consistent tone and voice\n`;
    prompt += `- Include relevant calls to action\n`;
    prompt += `- Optimize for the target platform\n`;

    return prompt;
  };

  const copyToClipboard = async (prompt: string, index: number) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
      toast({
        title: "Copied!",
        description: "Prompt copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Failed to copy prompt to clipboard",
        variant: "destructive",
      });
    }
  };

  if (formats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Prompt Preview
          </CardTitle>
          <CardDescription>
            Select formats to preview the generated prompts
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Prompt Preview
            </CardTitle>
            <CardDescription>
              Preview the AI prompts that will be generated for each format
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <>
                <EyeOff className="h-4 w-4 mr-2" />
                Collapse
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 mr-2" />
                Expand All
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {formats.map((format, index) => {
          const prompt = generatePromptForFormat(format);
          const formatLabel = FORMAT_LABELS[format] || format;
          const projectTemplate = selectedProject?.templateDetails?.[format];
          const projectPrompt = selectedProject?.defaultPrompts?.[format as keyof typeof selectedProject.defaultPrompts];
          
          return (
            <Card key={format} className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg">{formatLabel}</CardTitle>
                    {projectTemplate && (
                      <Badge variant="secondary" className="text-xs">
                        Project Template
                      </Badge>
                    )}
                    {projectPrompt && (
                      <Badge variant="outline" className="text-xs">
                        Custom Prompt
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(prompt, index)}
                    className="shrink-0"
                  >
                    {copiedIndex === index ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardHeader>
              {(isExpanded || formats.length === 1) && (
                <CardContent className="pt-0">
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <pre className="whitespace-pre-wrap text-sm font-mono max-h-64 overflow-y-auto">
                      {prompt}
                    </pre>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {projectTemplate && (
                      <Badge variant="secondary" className="text-xs">
                        Using: {projectTemplate.name}
                      </Badge>
                    )}
                    {attachedTemplates?.filter(t => t.format === format).map((template) => (
                      <Badge key={template._id} variant="outline" className="text-xs">
                        + {template.name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
        
        {!isExpanded && formats.length > 1 && (
          <div className="text-center pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(true)}
              className="text-muted-foreground"
            >
              Show {formats.length - 1} more prompt{formats.length > 2 ? 's' : ''}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}