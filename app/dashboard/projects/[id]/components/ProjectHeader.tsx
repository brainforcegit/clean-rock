"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Globe, ExternalLink, Play, Settings, Loader2, Trash2, Zap, Share2 } from "lucide-react";
import CreateScanForm from "./CreateScanForm";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { api } from "../../../../../convex/_generated/api";
import { toast } from "sonner";
import { getAllCountries, getPopularCountries, getCountryDisplayName } from "../../../../lib/countries";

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
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Get country data
  const popularCountries = getPopularCountries();
  const allCountriesData = getAllCountries();
  
  // Remove popular countries from all countries list to avoid duplication
  const otherCountries = allCountriesData.filter(countryName => !popularCountries.includes(countryName));
  
  // Form state
  const [editForm, setEditForm] = useState({
    name: project.name || "",
    website: project.website || "",
    description: project.description || "",
    country: project.country || "United States",
    city: project.city || "New York",
  });

  const updateProject = useMutation(api.projects.updateProject);
  const deleteProject = useMutation(api.projects.deleteProject);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;

    setIsUpdating(true);
    try {
      await updateProject({
        projectId: project._id,
        userId: user._id,
        name: editForm.name.trim() || undefined,
        website: editForm.website.trim() || undefined,
        description: editForm.description.trim() || undefined,
        country: editForm.country,
        city: editForm.city.trim() || undefined,
      });
      
      toast.success("Project updated successfully!");
      setIsEditOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update project");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!user?._id) return;

    setIsDeleting(true);
    try {
      // Close all modals immediately
      setIsEditOpen(false);
      setShowDeleteConfirm(false);
      
      // Navigate away immediately to prevent query errors
      router.push("/dashboard/projects");
      
      // Then delete the project
      await deleteProject({
        projectId: project._id,
        userId: user._id,
      });
      
      toast.success("Project deleted successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete project");
      // If deletion fails, navigate back to the project
      router.push(`/dashboard/projects/${project._id}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleShareProject = () => {
    const shareUrl = `${window.location.origin}/share/${project._id}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Share link copied to clipboard!");
  };

  return (
    <div className="space-y-4">
      {/* Back Button - Above content */}
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => router.back()}
        className="h-8 w-8 p-0"
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>

      {/* Mobile Layout */}
      <div className="block sm:hidden space-y-4">
        <div className="flex items-center gap-3">
          {project.logo ? (
            <div className="h-10 shrink-0 flex items-center">
              <img 
                src={project.logo} 
                alt={project.name}
                className="h-10 max-w-[80px] object-contain rounded-lg"
              />
            </div>
          ) : (
            <Avatar className="h-10 w-10 shrink-0 rounded-lg">
              <AvatarFallback className="text-sm font-light bg-primary/10 text-primary rounded-lg">
                {project.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-light truncate">{project.name}</h1>
              {project.testMode && (
                <Badge 
                  variant="outline" 
                  className="text-xs font-light bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm shrink-0 flex items-center gap-1"
                >
                  <Zap className="h-3 w-3" />
                  Test
                </Badge>
              )}
            </div>
            {project.website && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground font-light">
                <Globe className="h-3 w-3 shrink-0" />
                <a 
                  href={project.website.startsWith('http') ? project.website : `https://${project.website}`} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="hover:text-foreground truncate"
                >
                  {project.website.replace(/^https?:\/\//, '')}
                </a>
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </div>
            )}
          </div>
        </div>
        
        {project.description && (
          <p className="text-sm text-muted-foreground font-light">
            {project.description}
          </p>
        )}
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="h-8 text-xs font-light"
            onClick={handleShareProject}
          >
            <Share2 className="h-3 w-3 mr-1" />
            Share
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-8 text-xs font-light flex-1"
            onClick={() => {
              setEditForm({
                name: project.name || "",
                website: project.website || "",
                description: project.description || "",
                country: project.country || "United States",
                city: project.city || "New York",
              });
              setIsEditOpen(true);
            }}
          >
            <Settings className="h-3 w-3 mr-1" />
            Settings
          </Button>
          {!project.testMode && (
            <Button 
              variant="accent" 
              size="sm"
              className="h-8 text-xs font-light flex-1"
              onClick={() => setIsCreateScanOpen(true)}
              disabled={!user?._id}
            >
              <Play className="h-3 w-3 mr-1" />
              Run Scan
            </Button>
          )}
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="hidden sm:flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          {project.logo ? (
            <div className="h-12 shrink-0 flex items-center">
              <img 
                src={project.logo} 
                alt={project.name}
                className="h-12 max-w-[100px] object-contain rounded-lg"
              />
            </div>
          ) : (
            <Avatar className="h-12 w-12 rounded-lg">
              <AvatarFallback className="text-sm font-light bg-primary/10 text-primary rounded-lg">
                {project.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-light">{project.name}</h1>
              {project.testMode && (
                <Badge 
                  variant="outline" 
                  className="text-sm font-light bg-amber-400/20 text-amber-100 border-amber-400/60 backdrop-blur-sm flex items-center gap-1"
                >
                  <Zap className="h-4 w-4" />
                  Test Mode
                </Badge>
              )}
            </div>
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
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="h-9 text-sm font-light"
            onClick={handleShareProject}
          >
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-9 text-sm font-light"
            onClick={() => {
              setEditForm({
                name: project.name || "",
                website: project.website || "",
                description: project.description || "",
                country: project.country || "United States",
                city: project.city || "New York",
              });
              setIsEditOpen(true);
            }}
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
          {!project.testMode && (
            <Button 
              variant="accent" 
              className="h-9 text-sm font-light"
              onClick={() => setIsCreateScanOpen(true)}
              disabled={!user?._id}
            >
              <Play className="h-4 w-4 mr-2" />
              Run Scan Now
            </Button>
          )}
        </div>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="countryCode" className="text-sm font-medium">
                  Country <span className="text-primary">*</span>
                </Label>
                <Select value={editForm.country} onValueChange={(value) => setEditForm(prev => ({ ...prev, country: value }))}>
                  <SelectTrigger className="h-9 text-sm font-light overflow-hidden">
                    <SelectValue placeholder="Select country" className="truncate w-full">
                      {editForm.country ? (
                        <span className="truncate block w-full" title={getCountryDisplayName(editForm.country)}>
                          {getCountryDisplayName(editForm.country)}
                        </span>
                      ) : (
                        "Select country"
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px] w-[var(--radix-select-trigger-width)] min-w-[200px] max-w-[400px]">
                    {/* Popular countries first */}
                    <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Popular</div>
                    {popularCountries.map((countryName: string) => (
                      <SelectItem 
                        key={countryName} 
                        value={countryName}
                        className="truncate"
                      >
                        <span className="truncate" title={countryName}>
                          {getCountryDisplayName(countryName)}
                        </span>
                      </SelectItem>
                    ))}
                    
                    {/* Separator */}
                    <div className="border-t my-1"></div>
                    <div className="px-2 py-1 text-xs font-medium text-muted-foreground">All Countries</div>
                    
                    {/* All countries */}
                    {otherCountries.map((countryName: string) => (
                      <SelectItem 
                        key={countryName} 
                        value={countryName}
                        className="truncate"
                      >
                        <span className="truncate" title={countryName}>
                          {getCountryDisplayName(countryName)}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Country for region-specific AI search results
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="city" className="text-sm font-medium">
                  City
                </Label>
                <Input
                  id="city"
                  placeholder="e.g., New York, London, Tokyo"
                  value={editForm.city}
                  onChange={(e) => setEditForm(prev => ({ ...prev, city: e.target.value }))}
                  className="h-9 text-sm font-light"
                />
                <p className="text-xs text-muted-foreground">
                  City for localized search results (optional)
                </p>
              </div>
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
          
          <Separator className="my-6" />
          
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-destructive">Danger Zone</h4>
              <p className="text-xs text-muted-foreground mt-1">
                Permanently delete this project and all associated scan data.
              </p>
            </div>
            
            <Button
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isDeleting || isUpdating}
              className="w-full"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Project
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete <strong>{project.name}</strong>? This action cannot be undone and will permanently delete:
            </p>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4">
              <li>• All project data</li>
              <li>• All scan configurations</li>
              <li>• All scan history and results</li>
              <li>• All keyword rankings data</li>
            </ul>
            
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteProject}
                disabled={isDeleting}
                className="flex-1"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Project
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}