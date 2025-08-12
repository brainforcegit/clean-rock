"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, FolderOpen, Trash2, Edit2, Check, X } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/components/hooks/use-toast";
import Link from "next/link";
import { Doc } from "@/convex/_generated/dataModel";
import { BrandVoiceFileUpload } from "./components/BrandVoiceFileUpload";
import { ProjectTemplateSettings } from "./components/ProjectTemplateSettings";

export default function ProjectsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [brandTone, setBrandTone] = useState("");
  const [brandExamples, setBrandExamples] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingBrandTone, setEditingBrandTone] = useState("");
  const [editingExamples, setEditingExamples] = useState("");

  const projects = useQuery(
    api.projects.getUserProjects,
    user?.email ? { ownerEmail: user.email } : "skip"
  );
  
  const brandTones = useQuery(
    api.brandTone.getUserBrandTones,
    user?.email ? { ownerEmail: user.email } : "skip"
  );
  
  const createProject = useMutation(api.projects.createProject);
  const deleteProject = useMutation(api.projects.deleteProject);
  const saveBrandTone = useMutation(api.brandTone.saveBrandTone);

  if (!user) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-muted-foreground">Please log in to manage projects</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleCreateProject = async () => {
    if (!newProjectName.trim() || !user?.email) return;
    
    try {
      const projectId = await createProject({
        ownerEmail: user.email,
        name: newProjectName,
        description: "",
      });
      
      if (brandTone.trim()) {
        await saveBrandTone({
          ownerEmail: user.email,
          projectId,
          tone: brandTone,
          examples: brandExamples.split("\n").filter(e => e.trim()),
        });
      }
      
      toast({
        title: "Project created",
        description: "Your project and brand voice have been saved",
      });
      
      setNewProjectName("");
      setBrandTone("");
      setBrandExamples("");
      setIsCreating(false);
    } catch (error) {
      toast({
        title: "Failed to create project",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleSaveBrandTone = async (projectId: string) => {
    if (!user?.email) return;
    
    try {
      await saveBrandTone({
        ownerEmail: user.email,
        projectId: projectId as any,
        tone: editingBrandTone,
        examples: editingExamples.split("\n").filter(e => e.trim()),
      });
      
      toast({
        title: "Brand voice updated",
        description: "Your changes have been saved",
      });
      
      setEditingProjectId(null);
    } catch (error) {
      toast({
        title: "Failed to update brand voice",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!user?.email) return;
    
    try {
      await deleteProject({
        projectId: projectId as any,
        ownerEmail: user.email,
      });
      
      toast({
        title: "Project deleted",
        description: "The project has been removed",
      });
    } catch (error) {
      toast({
        title: "Failed to delete project",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Brand Voice</h1>
        <p className="text-muted-foreground">
          Set up your brand voice for consistent content generation
        </p>
      </div>

      {/* Create New Project */}
      {isCreating ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create New Project</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="project-name">Project Name</Label>
              <Input
                id="project-name"
                placeholder="e.g., Main Website, Email Campaign"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <Label htmlFor="brand-tone">Brand Voice Description</Label>
              <Textarea
                id="brand-tone"
                placeholder="Describe your brand's tone and style..."
                value={brandTone}
                onChange={(e) => setBrandTone(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground mt-1">
                e.g., "Professional but friendly, educational, uses simple language"
              </p>
            </div>
            <div>
              <Label htmlFor="examples">Example Phrases (one per line)</Label>
              <Textarea
                id="examples"
                placeholder="Enter example phrases that represent your brand..."
                value={brandExamples}
                onChange={(e) => setBrandExamples(e.target.value)}
                rows={4}
              />
            </div>
            <div>
              <Label>Or Upload Brand Voice File</Label>
              <BrandVoiceFileUpload
                onFileContent={({ tone, examples }) => {
                  setBrandTone(tone);
                  setBrandExamples(examples.join("\n"));
                  toast({
                    title: "File uploaded",
                    description: "Brand voice loaded successfully",
                  });
                }}
                className="mt-2"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreateProject} disabled={!newProjectName.trim()}>
                <Check className="mr-2 h-4 w-4" />
                Create Project
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreating(false);
                  setNewProjectName("");
                  setBrandTone("");
                  setBrandExamples("");
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button onClick={() => setIsCreating(true)} className="mb-6">
          <Plus className="mr-2 h-4 w-4" />
          New Project
        </Button>
      )}

      {/* Projects List */}
      <div className="space-y-4">
        {projects?.map((project: Doc<"projects">) => {
          const projectBrandTone = brandTones?.find((bt: Doc<"brandTones">) => bt.projectId === project._id);
          const isEditing = editingProjectId === project._id;
          
          return (
            <Card key={project._id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-lg">{project.name}</CardTitle>
                  </div>
                  <div className="flex gap-2">
                    {!isEditing && (
                      <>
                        <ProjectTemplateSettings project={project} />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingProjectId(project._id);
                            setEditingBrandTone(projectBrandTone?.tone || "");
                            setEditingExamples(projectBrandTone?.examples?.join("\n") || "");
                          }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteProject(project._id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isEditing ? (
                  <div className="space-y-4">
                    <div>
                      <Label>Brand Voice</Label>
                      <Textarea
                        placeholder="Describe your brand's tone and style..."
                        value={editingBrandTone}
                        onChange={(e) => setEditingBrandTone(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label>Example Phrases</Label>
                      <Textarea
                        placeholder="Enter example phrases (one per line)..."
                        value={editingExamples}
                        onChange={(e) => setEditingExamples(e.target.value)}
                        rows={4}
                      />
                    </div>
                    <div>
                      <Label>Or Upload Brand Voice File</Label>
                      <BrandVoiceFileUpload
                        onFileContent={({ tone, examples }) => {
                          setEditingBrandTone(tone);
                          setEditingExamples(examples.join("\n"));
                          toast({
                            title: "File uploaded",
                            description: "Brand voice content has been loaded from the file",
                          });
                        }}
                        className="mt-2"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleSaveBrandTone(project._id)}
                      >
                        <Check className="mr-2 h-4 w-4" />
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingProjectId(null)}
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {projectBrandTone ? (
                      <>
                        <div>
                          <p className="text-sm font-medium mb-1">Brand Voice:</p>
                          <p className="text-sm text-muted-foreground">
                            {projectBrandTone.tone || "No brand voice set"}
                          </p>
                        </div>
                        {projectBrandTone.examples && projectBrandTone.examples.length > 0 && (
                          <div>
                            <p className="text-sm font-medium mb-1">Example Phrases:</p>
                            <ul className="text-sm text-muted-foreground space-y-1">
                              {projectBrandTone.examples.map((example: string, i: number) => (
                                <li key={i}>• {example}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">
                        No brand voice configured. Click edit to add one.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {projects?.length === 0 && !isCreating && (
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-muted-foreground mb-4">
              No projects yet. Create your first project to get started.
            </p>
            <Button onClick={() => setIsCreating(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create First Project
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}