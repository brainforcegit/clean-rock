"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Search, 
  Plus, 
  Building2, 
  Globe, 
  TrendingUp, 
  TrendingDown,
  ScanLine,
  Hash,
  Loader2
} from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { formatDistanceToNow } from "date-fns";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import ProjectsPreview from "./components/ProjectsPreview";
import { DiscountBanner } from "../../components/DiscountBanner";

export default function ProjectsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const user = useCurrentConvexUser();
  const projects = useQuery(
    api.projects.getUserProjects,
    user?._id ? { userId: user._id } : "skip"
  );

  const filteredProjects = projects?.filter(project =>
    project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (project.website && project.website.toLowerCase().includes(searchQuery.toLowerCase()))
  ) || [];

  if (!projects) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Discount Banner - always show for now */}
      <DiscountBanner />
      
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl ">Projects</h1>
          <p className="text-sm text-muted-foreground ">
            Manage and track your client projects
          </p>
        </div>
        <Button variant={"default"} asChild className="h-9 text-sm ">
          <Link href="/dashboard/projects/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Project
          </Link>
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search projects..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 h-9 text-sm "
        />
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProjects.map((project) => (
          <Link key={project._id} href={`/dashboard/projects/${project._id}`}>
            <Card className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 h-full flex flex-col">
              <CardHeader className="pb-3">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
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
                          <AvatarFallback className="text-sm  bg-primary/10 text-primary rounded-lg">
                            {project.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className="min-w-0 flex-1">
                        <CardTitle className="text-base  line-clamp-1 pr-2">{project.name}</CardTitle>
                      </div>
                    </div>
                    {project.testMode ? (
                      <Badge 
                        variant="outline" 
                        className="test-mode text-xs shrink-0 flex items-center gap-1"
                      >
                        <Zap className="h-3 w-3" />
                        Test Mode
                      </Badge>
                    ) : (
                      <Badge 
                        variant="outline" 
                        className="text-xs  status-completed shrink-0"
                      >
                        active
                      </Badge>
                    )}
                  </div>
                  {project.website && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground ">
                      <Globe className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {(() => {
                          const cleanUrl = project.website.replace(/^https?:\/\//, '').replace(/\/$/, '');
                          return cleanUrl.length > 30 ? `${cleanUrl.substring(0, 30)}...` : cleanUrl;
                        })()}
                      </span>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 flex-1 flex flex-col">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground  whitespace-nowrap">Keywords:</span>
                    <span className="">{project.keywords.length}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ScanLine className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground  whitespace-nowrap">Created:</span>
                    <span className=" truncate">
                      {formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
                
                {project.description && (
                  <div className="p-3 bg-muted/30 rounded-md mt-auto">
                    <p className="text-xs text-muted-foreground  line-clamp-2">
                      {project.description}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filteredProjects.length === 0 && (
        <>
          {searchQuery ? (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg  text-muted-foreground">No projects found</h3>
              <p className="text-sm text-muted-foreground  mb-4">
                Try adjusting your search terms
              </p>
              <Button variant={"default"} asChild className="h-9 text-sm ">
                <Link href="/dashboard/projects/new">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Project
                </Link>
              </Button>
            </div>
          ) : (
            <ProjectsPreview />
          )}
        </>
      )}
      </div>
    </div>
  );
}
