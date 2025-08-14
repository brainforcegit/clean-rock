"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Globe, ExternalLink, ScanLine, Play } from "lucide-react";

import { Doc } from "../../../../../convex/_generated/dataModel";

interface ProjectHeaderProps {
  project: Doc<"projects">;
}

export default function ProjectHeader({ project }: ProjectHeaderProps) {
  const router = useRouter();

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
        <Button variant="outline" className="h-9 text-sm font-light">
          <ScanLine className="h-4 w-4 mr-2" />
          Schedule Scan
        </Button>
        <Button variant="accent" className="h-9 text-sm font-light">
          <Play className="h-4 w-4 mr-2" />
          Run Scan Now
        </Button>
      </div>
    </div>
  );
}