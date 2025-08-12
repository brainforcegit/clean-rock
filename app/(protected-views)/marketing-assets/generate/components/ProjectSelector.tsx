"use client";

import { Doc } from "@/convex/_generated/dataModel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FolderOpen } from "lucide-react";

interface ProjectSelectorProps {
  projects: Doc<"projects">[];
  selectedProjectId: string | null;
  onProjectSelect: (projectId: string | null) => void;
}

export function ProjectSelector({ projects, selectedProjectId, onProjectSelect }: ProjectSelectorProps) {
  return (
    <Select value={selectedProjectId || "none"} onValueChange={(value) => onProjectSelect(value === "none" ? null : value)}>
      <SelectTrigger>
        <SelectValue placeholder="Select a project" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">
          <span className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            No project
          </span>
        </SelectItem>
        {projects.map((project) => (
          <SelectItem key={project._id} value={project._id}>
            <span className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              {project.name}
              {project.templateSettings && Object.keys(project.templateSettings).length > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  {Object.keys(project.templateSettings).length} templates
                </Badge>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}