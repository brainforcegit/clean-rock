"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Globe, ExternalLink, Play, Settings, Loader2 } from "lucide-react";
import CreateScanForm from "./CreateScanForm";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { api } from "../../../../../convex/_generated/api";
import { toast } from "sonner";

import { Doc, Id } from "../../../../../convex/_generated/dataModel";

interface ProjectHeaderProps {
  project: Doc<"projects">;
}

export default function ProjectHeader({ project }: ProjectHeaderProps) {
  const router = useRouter();
  const user = useCurrentConvexUser();
  const [isCreateScanOpen, setIsCreateScanOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Form state
  const [editForm, setEditForm] = useState({
    name: project.name || "",
    website: project.website || "",
    description: project.description || "",
  });

  const updateProject = useMutation(api.projects.updateProject);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;

    setIsUpdating(true);
    try {
      await updateProject({
        projectId: project._id,
        name: editForm.name.trim() || undefined,
        website: editForm.website.trim() || undefined,
        description: editForm.description.trim() || undefined,
      });
      
      toast.success("Project updated successfully!");
      setIsEditOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update project");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => router.back()}
        className="h-8 w-8 p-0"
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>
      <div className="flex-1">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={project.logo} alt={project.name} />
            <AvatarFallback className="text-sm font-light bg-primary/10 text-primary">
              {project.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-light">{project.name}</h1>
            {project.website && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground font-light">
                <Globe className="h-4 w-4" />
                <a 
                  href={project.website.startsWith('http') ? project.website : `https://${project.website}`} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="hover:text-foreground"
                >
                  {project.website.replace(/^https?:\/\//, '')}
                </a>
                <ExternalLink className="h-3 w-3" />
              </div>
            )}
            {project.description && (
              <p className="text-sm text-muted-foreground font-light mt-1 max-w-md">
                {project.description}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          size="sm"
          className="h-9 text-sm font-light"
          onClick={() => {
            setEditForm({
              name: project.name || "",
              website: project.website || "",
              description: project.description || "",
            });
            setIsEditOpen(true);
          }}
        >
          <Settings className="h-4 w-4 mr-2" />
          Settings
        </Button>
        <Button 
          variant="accent" 
          className="h-9 text-sm font-light"
          onClick={() => setIsCreateScanOpen(true)}
          disabled={!user?._id}
        >
          <Play className="h-4 w-4 mr-2" />
          Run Scan Now
        </Button>
      </div>

      {/* Create Scan Dialog */}
      <Dialog open={isCreateScanOpen} onOpenChange={setIsCreateScanOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Scan</DialogTitle>
          </DialogHeader>
          <CreateScanForm 
            projectId={project._id as Id<"projects">}
            userId={user?._id as Id<"users">}
            onClose={() => setIsCreateScanOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Project Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Project Details</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Project Name</Label>
              <Input
                id="name"
                value={editForm.name}
                onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter project name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={editForm.website}
                onChange={(e) => setEditForm(prev => ({ ...prev, website: e.target.value }))}
                placeholder="https://example.com"
                type="url"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of your project"
                rows={3}
              />
            </div>
            
            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                className="flex-1"
                disabled={isUpdating || !editForm.name.trim()}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setIsEditOpen(false)}
                disabled={isUpdating}
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}