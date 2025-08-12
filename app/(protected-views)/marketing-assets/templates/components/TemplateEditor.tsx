"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/hooks/use-toast";
import { X, Plus, Save, Loader2 } from "lucide-react";
import { Doc } from "@/convex/_generated/dataModel";

interface TemplateEditorProps {
  isOpen: boolean;
  onClose: () => void;
  template?: Doc<"templates">;
  userEmail: string;
}

const formats = [
  { id: "facebook_ad", label: "Facebook Ad" },
  { id: "linkedin_post", label: "LinkedIn Post" },
  { id: "tweet_thread", label: "Twitter Thread" },
  { id: "instagram_caption", label: "Instagram Caption" },
  { id: "cold_email", label: "Cold Email" },
  { id: "newsletter", label: "Newsletter" },
  { id: "youtube_script", label: "YouTube Script" },
  { id: "blog_post", label: "Blog Post" },
  { id: "swipe_file", label: "Swipe File" },
  { id: "value_prop", label: "Value Proposition" },
];

export function TemplateEditor({ isOpen, onClose, template, userEmail }: TemplateEditorProps) {
  const { toast } = useToast();
  const createTemplate = useMutation(api.templates.createTemplate);
  const updateTemplate = useMutation(api.templates.updateTemplate);
  const projects = useQuery(api.projects.getUserProjects, 
    userEmail ? { ownerEmail: userEmail } : "skip"
  );

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [format, setFormat] = useState<string>("facebook_ad");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (template) {
      setName(template.name);
      setDescription(template.description || "");
      setFormat(template.format);
      setContent(template.content);
      setTags(template.tags || []);
      setIsPublic(template.isPublic || false);
      setProjectId(template.projectId || null);
    } else {
      // Reset form for new template
      setName("");
      setDescription("");
      setFormat("facebook_ad");
      setContent("");
      setTags([]);
      setIsPublic(false);
      setProjectId(null);
    }
  }, [template]);

  const handleSave = async () => {
    if (!name.trim() || !content.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide a name and content for the template",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      if (template) {
        // Update existing template
        await updateTemplate({
          templateId: template._id,
          name,
          description: description || undefined,
          content,
          tags: tags.length > 0 ? tags : undefined,
          isPublic,
        });
        toast({
          title: "Template updated",
          description: "Your template has been updated successfully",
        });
      } else {
        // Create new template
        await createTemplate({
          ownerEmail: userEmail,
          projectId: projectId as any,
          name,
          description: description || undefined,
          format: format as any,
          content,
          tags: tags.length > 0 ? tags : undefined,
          isPublic,
        });
        toast({
          title: "Template created",
          description: "Your template has been saved successfully",
        });
      }
      onClose();
    } catch (error) {
      toast({
        title: "Save failed",
        description: "Failed to save template",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{template ? "Edit Template" : "Create New Template"}</DialogTitle>
          <DialogDescription>
            Save content examples to reuse in future generations
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Template Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Product Launch Facebook Ad"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this template"
            />
          </div>

          {/* Format */}
          <div className="space-y-2">
            <Label htmlFor="format">Content Format</Label>
            <Select value={format} onValueChange={setFormat} disabled={!!template}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {formats.map((fmt) => (
                  <SelectItem key={fmt.id} value={fmt.id}>
                    {fmt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {template && (
              <p className="text-xs text-muted-foreground">
                Format cannot be changed for existing templates
              </p>
            )}
          </div>

          {/* Project */}
          {projects && projects.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="project">Project (Optional)</Label>
              <Select value={projectId || "none"} onValueChange={(v) => setProjectId(v === "none" ? null : v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Project</SelectItem>
                  {projects.filter((p: Doc<"projects">) => p.isActive).map((project: Doc<"projects">) => (
                    <SelectItem key={project._id} value={project._id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Template Content</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your content example here..."
              rows={8}
              className="font-mono text-sm"
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add tags..."
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
              />
              <Button type="button" onClick={handleAddTag} size="sm">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="pl-2 pr-1">
                    {tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Public Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="public">Make Public</Label>
              <p className="text-xs text-muted-foreground">
                Allow other users to see and use this template
              </p>
            </div>
            <Switch
              id="public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {template ? "Update" : "Create"} Template
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}