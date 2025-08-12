"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Settings, Eye, Save, RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/components/hooks/use-toast";
import { Doc, Id } from "@/convex/_generated/dataModel";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface ProjectTemplateSettingsProps {
  project: Doc<"projects">;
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

const MEDIA_FORMATS: { value: MediaFormat; label: string; description: string }[] = [
  { value: "facebook_ad", label: "Facebook Ad", description: "Compelling social media advertisements" },
  { value: "linkedin_post", label: "LinkedIn Post", description: "Professional networking content" },
  { value: "tweet_thread", label: "Tweet Thread", description: "Multi-part Twitter content" },
  { value: "instagram_caption", label: "Instagram Caption", description: "Visual social media captions" },
  { value: "cold_email", label: "Cold Email", description: "Outreach email sequences" },
  { value: "newsletter", label: "Newsletter", description: "Email newsletter content" },
  { value: "youtube_script", label: "YouTube Script", description: "Video content scripts" },
  { value: "blog_post", label: "Blog Post", description: "Long-form written content" },
  { value: "swipe_file", label: "Swipe File", description: "Marketing copy examples" },
  { value: "value_prop", label: "Value Prop", description: "Value proposition statements" },
];

export function ProjectTemplateSettings({ project }: ProjectTemplateSettingsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [templateSettings, setTemplateSettings] = useState(project.templateSettings || {});
  const [defaultPrompts, setDefaultPrompts] = useState(project.defaultPrompts || {});
  const [previewFormat, setPreviewFormat] = useState<MediaFormat>("facebook_ad");
  const [isSaving, setIsSaving] = useState(false);

  const templates = useQuery(
    api.templates.getTemplatesByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const updateTemplateSettings = useMutation(api.projects.updateProjectTemplateSettings);
  const updateDefaultPrompts = useMutation(api.projects.updateProjectDefaultPrompts);

  const handleTemplateChange = (format: MediaFormat, templateId: string | null) => {
    setTemplateSettings(prev => ({
      ...prev,
      [format]: templateId || undefined
    }));
  };

  const handlePromptChange = (format: MediaFormat, prompt: string) => {
    setDefaultPrompts(prev => ({
      ...prev,
      [format]: prompt || undefined
    }));
  };

  const handleSave = async () => {
    if (!user?.email) return;
    setIsSaving(true);

    try {
      // Update template settings
      await updateTemplateSettings({
        projectId: project._id,
        ownerEmail: user.email,
        templateSettings: templateSettings
      });

      // Update default prompts
      await updateDefaultPrompts({
        projectId: project._id,
        ownerEmail: user.email,
        defaultPrompts: defaultPrompts
      });

      toast({
        title: "Settings saved",
        description: "Project template settings updated successfully"
      });
      setIsOpen(false);
    } catch (error) {
      toast({
        title: "Error saving settings",
        description: "Failed to update project settings",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getTemplateForFormat = (format: MediaFormat) => {
    const templateId = templateSettings[format];
    return templates?.find((t: any) => t._id === templateId);
  };

  const generatePreviewPrompt = (format: MediaFormat, sourceContent: string = "Sample source content...") => {
    const template = getTemplateForFormat(format);
    const customPrompt = defaultPrompts[format];
    const formatConfig = MEDIA_FORMATS.find(f => f.value === format);

    let prompt = `Create a ${formatConfig?.label.toLowerCase()} based on the following source content:\n\n${sourceContent}\n\n`;

    if (template) {
      prompt += `Use this template as a style guide:\n${template.content}\n\n`;
    }

    if (customPrompt) {
      prompt += `Additional instructions: ${customPrompt}\n\n`;
    }

    prompt += `Requirements:\n- Match the ${formatConfig?.description.toLowerCase()}\n- Maintain professional tone\n- Include relevant calls to action`;

    return prompt;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings className="h-4 w-4 mr-2" />
          Template Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Project Template Settings</DialogTitle>
          <DialogDescription>
            Configure default templates and prompts for each media type in "{project.name}"
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Template Assignments */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Template Assignments</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MEDIA_FORMATS.map((format) => (
                <Card key={format.value} className="p-4">
                  <div className="space-y-3">
                    <div>
                      <Label className="font-medium">{format.label}</Label>
                      <p className="text-sm text-muted-foreground">{format.description}</p>
                    </div>
                    
                    <Select
                      value={templateSettings[format.value] || "none"}
                      onValueChange={(value) => 
                        handleTemplateChange(format.value, value === "none" ? null : value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No template</SelectItem>
                        {templates?.filter((t: any) => t.format === format.value).map((template: any) => (
                          <SelectItem key={template._id} value={template._id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div>
                      <Label className="text-sm">Custom Prompt</Label>
                      <Textarea
                        placeholder={`Additional instructions for ${format.label.toLowerCase()}...`}
                        value={defaultPrompts[format.value] || ""}
                        onChange={(e) => handlePromptChange(format.value, e.target.value)}
                        className="mt-1"
                        rows={2}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Prompt Preview */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Prompt Preview</h3>
            <div className="space-y-4">
              <div>
                <Label>Preview format</Label>
                <Select value={previewFormat} onValueChange={(value) => setPreviewFormat(value as MediaFormat)}>
                  <SelectTrigger className="w-full md:w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEDIA_FORMATS.map((format) => (
                      <SelectItem key={format.value} value={format.value}>
                        {format.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Card className="p-4 bg-gray-50">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Generated Prompt</Label>
                    <Badge variant="outline" className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      Preview
                    </Badge>
                  </div>
                  <pre className="whitespace-pre-wrap text-sm font-mono bg-white p-3 rounded border max-h-64 overflow-y-auto">
                    {generatePreviewPrompt(previewFormat)}
                  </pre>
                  {getTemplateForFormat(previewFormat) && (
                    <div className="text-sm text-blue-600">
                      Using template: {getTemplateForFormat(previewFormat)?.name}
                    </div>
                  )}
                  {defaultPrompts[previewFormat] && (
                    <div className="text-sm text-green-600">
                      Custom prompt included
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Settings
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}