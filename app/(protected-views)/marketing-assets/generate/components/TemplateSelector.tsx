"use client";

import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, Plus, X, FileText, Globe, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TemplateSelectorProps {
  selectedTemplates: string[];
  onTemplatesChange: (templates: string[]) => void;
  userEmail: string;
  formats: string[];
}

export function TemplateSelector({
  selectedTemplates,
  onTemplatesChange,
  userEmail,
  formats,
}: TemplateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null);

  const myTemplates = useQuery(
    api.templates.getTemplatesByOwner,
    userEmail ? { ownerEmail: userEmail } : "skip"
  );

  const publicTemplates = useQuery(
    api.templates.getPublicTemplates,
    { limit: 50 }
  );

  const allTemplates = [...(myTemplates || []), ...(publicTemplates || [])];
  
  // Remove duplicates
  const uniqueTemplates = allTemplates.filter(
    (template, index, self) =>
      index === self.findIndex((t) => t._id === template._id)
  );

  // Filter templates
  const filteredTemplates = uniqueTemplates.filter((template) => {
    const matchesSearch =
      !searchTerm ||
      template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFormat = !selectedFormat || template.format === selectedFormat;
    
    const matchesSelectedFormats = formats.length === 0 || formats.includes(template.format);
    
    return matchesSearch && matchesFormat && matchesSelectedFormats;
  });

  const handleToggleTemplate = (templateId: string) => {
    if (selectedTemplates.includes(templateId)) {
      onTemplatesChange(selectedTemplates.filter((id) => id !== templateId));
    } else {
      onTemplatesChange([...selectedTemplates, templateId]);
    }
  };

  const selectedTemplateDetails = uniqueTemplates.filter((t) =>
    selectedTemplates.includes(t._id)
  );

  return (
    <>
      <div className="space-y-3">
        <Label>Attach Templates (Optional)</Label>
        <div className="space-y-2">
          {selectedTemplateDetails.length > 0 ? (
            <div className="space-y-2">
              {selectedTemplateDetails.map((template) => (
                <div
                  key={template._id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{template.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {template.format
                          .split("_")
                          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
                          .join(" ")}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleTemplate(template._id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No templates attached. Templates help AI match your style.
            </p>
          )}
          <Button
            variant="outline"
            onClick={() => setIsOpen(true)}
            className="w-full"
          >
            <Plus className="mr-2 h-4 w-4" />
            {selectedTemplates.length > 0 ? "Add More Templates" : "Browse Templates"}
          </Button>
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Select Templates</DialogTitle>
            <DialogDescription>
              Choose templates to use as reference for your content generation
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="space-y-3">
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
                    {format
                      .split("_")
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(" ")}
                  </Button>
                ))}
              </div>
            </div>

            {/* Templates List */}
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {filteredTemplates.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    No templates found matching your criteria
                  </p>
                ) : (
                  filteredTemplates.map((template) => (
                    <Card
                      key={template._id}
                      className={cn(
                        "p-4 cursor-pointer transition-all hover:shadow-md",
                        selectedTemplates.includes(template._id) &&
                          "ring-2 ring-primary"
                      )}
                      onClick={() => handleToggleTemplate(template._id)}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium">{template.name}</h4>
                            {template.description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {template.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Badge variant="secondary" className="text-xs">
                              {template.format
                                .split("_")
                                .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
                                .join(" ")}
                            </Badge>
                            {template.ownerEmail === userEmail ? (
                              <Lock className="h-3 w-3 text-muted-foreground" />
                            ) : (
                              <Globe className="h-3 w-3 text-muted-foreground" />
                            )}
                          </div>
                        </div>
                        {template.tags && template.tags.length > 0 && (
                          <div className="flex gap-1 flex-wrap">
                            {template.tags.map((tag: string) => (
                              <Badge
                                key={tag}
                                variant="outline"
                                className="text-xs"
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>

            {/* Footer */}
            <div className="flex justify-between items-center pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                {selectedTemplates.length} template{selectedTemplates.length !== 1 ? "s" : ""} selected
              </p>
              <Button onClick={() => setIsOpen(false)}>Done</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}