"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Doc } from "@/convex/_generated/dataModel";
import { 
  FolderPlus, 
  Settings, 
  Trash2, 
  Edit,
  FileText,
  Upload
} from "lucide-react";

interface ProjectManagerProps {
  userEmail: string;
  onProjectSelect?: (projectId: string | null) => void;
}

export function ProjectManager({ userEmail, onProjectSelect }: ProjectManagerProps) {
  const { toast } = useToast();
  const projects = useQuery(api.projects.getUserProjects, { ownerEmail: userEmail });
  const brandTones = useQuery(api.brandTone.getUserBrandTones, { ownerEmail: userEmail });
  const createProject = useMutation(api.projects.createProject);
  const updateProject = useMutation(api.projects.updateProject);
  const deleteProject = useMutation(api.projects.deleteProject);
  
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newProject, setNewProject] = useState({ name: "", description: "" });

  const handleCreateProject = async () => {
    try {
      await createProject({
        name: newProject.name,
        description: newProject.description,
        ownerEmail: userEmail,
      });
      toast({
        title: "Project created",
        description: "Your new project has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      setNewProject({ name: "", description: "" });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create project.",
        variant: "destructive",
      });
    }
  };

  const activeProjects = projects?.filter((p: Doc<"projects">) => p.isActive) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Brand Tone Projects</h2>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <FolderPlus className="mr-2 h-4 w-4" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Project Name</label>
                <Input
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  placeholder="Enter project name"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description (Optional)</label>
                <Textarea
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  placeholder="Enter project description"
                  rows={3}
                />
              </div>
              <Button 
                onClick={handleCreateProject}
                disabled={!newProject.name.trim()}
                className="w-full"
              >
                Create Project
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="projects" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="brand-tones">Brand Tones</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="space-y-4">
          {activeProjects.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <FolderPlus className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-500">Create your first project.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activeProjects.map((project: Doc<"projects">) => (
                <Card key={project._id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {project.name}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedProjectId(project._id)}
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                    </CardTitle>
                    <CardDescription>{project.description || "No description"}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-gray-500">
                      Created: {new Date(project.createdAt).toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="brand-tones" className="space-y-4">
          {brandTones?.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-500">Create a project first.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {brandTones?.map((tone: any) => (
                <Card key={tone._id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {tone.project?.name || "Unknown Project"}
                      <div className="text-sm text-gray-500">
                        {tone.files?.length || 0} files attached
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm">{tone.tone}</p>
                      {tone.examples && tone.examples.length > 0 && (
                        <div className="border-t pt-2">
                          <p className="text-xs font-medium text-gray-500 mb-1">Examples:</p>
                          <ul className="list-disc list-inside text-xs text-gray-600">
                            {tone.examples.slice(0, 3).map((example: string, i: number) => (
                              <li key={i}>{example}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}