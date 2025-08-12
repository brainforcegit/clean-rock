"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { Search, Plus, Globe, Lock, Copy, Trash2, Edit, Star } from "lucide-react";
import { TemplateCard } from "./components/TemplateCard";
import { TemplateEditor } from "./components/TemplateEditor";

export default function TemplatesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);

  // Check if we're coming from AssetPreview with content to save
  useEffect(() => {
    const action = searchParams.get("action");
    const format = searchParams.get("format");
    const content = searchParams.get("content");
    
    if (action === "create" && format && content) {
      setEditingTemplate({
        format,
        content,
        name: "",
        description: "",
        tags: [],
        isPublic: false,
      });
      setIsEditorOpen(true);
      
      // Clear the URL params to avoid re-opening on refresh
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [searchParams]);

  const myTemplates = useQuery(
    api.templates.getTemplatesByOwner,
    user?.email ? { ownerEmail: user.email, format: selectedFormat || undefined } : "skip"
  );

  const publicTemplates = useQuery(
    api.templates.getPublicTemplates,
    { format: selectedFormat || undefined, limit: 20 }
  );

  const deleteTemplate = useMutation(api.templates.deleteTemplate);

  const handleDelete = async (templateId: string) => {
    try {
      await deleteTemplate({ templateId: templateId as any });
      toast({
        title: "Template deleted",
        description: "The template has been removed",
      });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: "Failed to delete template",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (template: any) => {
    setEditingTemplate(template);
    setIsEditorOpen(true);
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    setIsEditorOpen(true);
  };

  const filteredTemplates = (templates: any[] | undefined) => {
    if (!templates) return [];
    if (!searchTerm) return templates;
    
    return templates.filter(
      (template) =>
        template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        template.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        template.tags?.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  };

  const formats = [
    "facebook_ad",
    "linkedin_post",
    "tweet_thread",
    "instagram_caption",
    "cold_email",
    "newsletter",
    "youtube_script",
    "blog_post",
    "swipe_file",
    "value_prop",
  ];

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Content Templates</h1>
            <p className="text-muted-foreground">
              Save and reuse your best content examples
            </p>
          </div>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New Template
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="mb-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button
            variant={selectedFormat === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedFormat(null)}
          >
            All Formats
          </Button>
          {formats.map((format) => (
            <Button
              key={format}
              variant={selectedFormat === format ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedFormat(format)}
            >
              {format.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}
            </Button>
          ))}
        </div>
      </div>

      <Tabs defaultValue="my-templates" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="my-templates" className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            My Templates
          </TabsTrigger>
          <TabsTrigger value="public-templates" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Public Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="my-templates" className="mt-6">
          {filteredTemplates(myTemplates).length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {searchTerm || selectedFormat
                    ? "No templates found matching your criteria"
                    : "You haven't created any templates yet"}
                </p>
                <Button onClick={handleCreate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Template
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates(myTemplates).map((template) => (
                <TemplateCard
                  key={template._id}
                  template={template}
                  onEdit={() => handleEdit(template)}
                  onDelete={() => handleDelete(template._id)}
                  onUse={() => {
                    // Navigate to generate page with template content
                    const params = new URLSearchParams({
                      templateId: template._id,
                      format: template.format,
                    });
                    router.push(`/marketing-assets/generate?${params.toString()}`);
                  }}
                  isOwner={true}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="public-templates" className="mt-6">
          {filteredTemplates(publicTemplates).length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">
                  No public templates available for this format
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates(publicTemplates).map((template) => (
                <TemplateCard
                  key={template._id}
                  template={template}
                  onUse={() => {
                    // Navigate to generate page with template content
                    const params = new URLSearchParams({
                      templateId: template._id,
                      format: template.format,
                    });
                    router.push(`/marketing-assets/generate?${params.toString()}`);
                  }}
                  isOwner={template.ownerEmail === user?.email}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Template Editor Modal */}
      <TemplateEditor
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingTemplate(null);
        }}
        template={editingTemplate}
        userEmail={user?.email || ""}
      />
    </div>
  );
}