"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Globe, 
  Hash, 
  ScanLine, 
  Plus,
  TrendingUp,
  TrendingDown,
  Building2,
  Sparkles
} from "lucide-react";
import Link from "next/link";

const dummyProjects = [
  {
    id: "1",
    name: "Nike Store",
    website: "nike.com",
    keywords: 12,
    description: "Athletic footwear and apparel tracking",
    createdAt: "2 days ago",
    status: "active",
    logo: "NK",
    rankings: {
      top3: 4,
      top10: 8,
      trending: "up"
    }
  },
  {
    id: "2", 
    name: "Local Coffee Shop",
    website: "brewmaster-coffee.com",
    keywords: 8,
    description: "Local SEO optimization for coffee business",
    createdAt: "5 days ago",
    status: "active",
    logo: "BC",
    rankings: {
      top3: 2,
      top10: 6,
      trending: "up"
    }
  },
  {
    id: "3",
    name: "Tech Startup",
    website: "innovate-tech.io",
    keywords: 15,
    description: "SaaS product keyword performance monitoring",
    createdAt: "1 week ago", 
    status: "active",
    logo: "IT",
    rankings: {
      top3: 1,
      top10: 4,
      trending: "down"
    }
  }
];

export default function ProjectsPreview() {
  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="text-center py-8">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 rounded-2xl blur-3xl" />
          <div className="relative bg-gradient-to-br from-background/90 to-muted/50 border rounded-2xl p-8">
            <Sparkles className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-normal mb-2">Start Tracking Your Rankings</h2>
            <p className="text-muted-foreground font-normal mb-6 max-w-md mx-auto">
              Create your first project and start monitoring keyword rankings to see results like these
            </p>
            <Button variant={"default"} asChild className="h-10 px-6 text-sm">
              <Link href="/dashboard/projects/new">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Project
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Preview Label */}
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Building2 className="h-4 w-4" />
        <span className="font-normal">Preview: Sample Projects</span>
      </div>

      {/* Preview Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 relative">
        {/* Gradient overlay to show it's preview */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent pointer-events-none z-10 rounded-lg" />
        
        {dummyProjects.map((project, index) => (
          <Card 
            key={project.id} 
            className={`transition-all h-full flex flex-col relative ${
              index === 0 ? 'border-primary/30 shadow-sm' : ''
            }`}
            style={{ opacity: 0.7 }}
          >
            <CardHeader className="pb-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                    <Avatar className="h-10 w-10 shrink-0 rounded-lg">
                      <AvatarFallback className="text-sm font-normal bg-primary/10 text-primary rounded-lg">
                        {project.logo}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-base font-normal line-clamp-1 pr-2">
                        {project.name}
                      </CardTitle>
                    </div>
                  </div>
                  <Badge 
                    variant="outline" 
                    className="text-xs font-normal status-completed shrink-0"
                  >
                    {project.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground font-normal">
                  <Globe className="h-3 w-3 shrink-0" />
                  <span className="truncate">{project.website}</span>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3 flex-1 flex flex-col">
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground font-normal whitespace-nowrap">Keywords:</span>
                  <span className="font-normal">{project.keywords}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ScanLine className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground font-normal whitespace-nowrap">Created:</span>
                  <span className="font-normal truncate">{project.createdAt}</span>
                </div>
                
                {/* Sample Rankings Data */}
                <div className="flex items-center gap-4 pt-2 border-t border-border/50">
                  <div className="flex items-center gap-1">
                    <TrendingUp className={`h-3 w-3 ${
                      project.rankings.trending === 'up' ? 'text-green-500' : 'text-red-500'
                    }`} />
                    <span className="text-xs text-muted-foreground font-normal">Top 3:</span>
                    <span className="text-xs font-normal">{project.rankings.top3}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground font-normal">Top 10:</span>
                    <span className="text-xs font-normal">{project.rankings.top10}</span>
                  </div>
                </div>
              </div>
              
              <div className="p-3 bg-muted/30 rounded-md mt-auto">
                <p className="text-xs text-muted-foreground font-normal line-clamp-2">
                  {project.description}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

    </div>
  );
}