"use client";

import { useState, useCallback, useMemo, memo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  FolderOpen, 
  ChevronDown,
  ChevronRight,
  Plus,
  LayoutDashboard
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Image from "next/image";
import { CreditCardComponent } from "./CreditCard";
import { UserDropdown } from "./UserDropdown";

interface Project {
  _id: string;
  name: string;
  href: string;
}

interface SidebarItem {
  title: string;
  href: string;
  icon: React.ComponentType<any>;
  badge?: string;
  children?: SidebarItem[];
}

const sidebarItems: SidebarItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard
  },
  {
    title: "Projects",
    href: "/dashboard/projects",
    icon: FolderOpen,
    badge: "", // Will be set dynamically
    children: []
  },
];

const bottomItems: SidebarItem[] = [];

interface SidebarItemComponentProps {
  item: SidebarItem;
  pathname: string;
  expandedItems: string[];
  toggleExpanded: (href: string) => void;
  searchQuery: string;
  handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  filteredProjects: Project[];
  onLinkClick?: () => void;
}

const SidebarItemComponent = memo(({ 
  item, 
  pathname, 
  expandedItems, 
  toggleExpanded, 
  searchQuery, 
  handleSearchChange, 
  filteredProjects,
  onLinkClick 
}: SidebarItemComponentProps) => {
  const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
  const isExpanded = expandedItems.includes(item.href);
  const hasChildren = (item.children && item.children.length > 0) || item.title === "Projects";

  return (
    <div key={item.href}>
      <div className="flex items-center gap-1">
        <Link 
          href={item.href}
          onClick={onLinkClick}
          className={cn(
            "flex-1 flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-all duration-200",
            isActive 
              ? "bg-gradient-to-r from-primary/40 via-primary/30 to-primary/40 border border-primary/50 shadow-lg text-white" 
              : "text-white/90 hover:text-white hover:bg-white/10 hover:shadow-md"
          )}
        >
          <item.icon className="h-4 w-4" />
          <span className="flex-1">{item.title}</span>
          {item.badge && (
            <Badge 
              variant="secondary" 
              className="h-5 text-[10px] font-light bg-muted/50 text-muted-foreground"
            >
              {item.badge}
            </Badge>
          )}
        </Link>
        {hasChildren && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleExpanded(item.href)}
            className="h-8 w-8 p-0 hover:bg-accent/30"
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </Button>
        )}
      </div>
      
      {hasChildren && isExpanded && (
        <div className="mt-1 space-y-1">
          {/* Show projects list when Projects section is expanded */}
          {item.title === "Projects" && (
            <div className="space-y-1">
              <div className="py-1">
                <Input
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="h-7 text-xs"
                  autoComplete="off"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {filteredProjects.map((project) => (
                  <Link
                    key={project._id}
                    href={project.href}
                    onClick={onLinkClick}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 text-xs font-light rounded-md transition-all duration-200",
                      pathname === project.href
                        ? "bg-gradient-to-r from-primary/40 via-primary/30 to-primary/40 border border-primary/50 shadow-md text-white"
                        : "text-white/90 hover:text-white hover:bg-white/10 hover:shadow-sm"
                    )}
                  >
                    <FolderOpen className="h-3 w-3" />
                    {project.name}
                  </Link>
                ))}
                {filteredProjects.length === 0 && searchQuery && (
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    No projects found
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

SidebarItemComponent.displayName = "SidebarItemComponent";

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps = {}) {
  const pathname = usePathname();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const { logout } = useAuth();
  const convexUser = useCurrentConvexUser(); // Real-time user data from Convex
  
  // Get real projects data from Convex
  const projects = useQuery(
    api.projects.getUserProjects,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  const toggleExpanded = (href: string) => {
    setExpandedItems(prev => 
      prev.includes(href) 
        ? prev.filter(item => item !== href)
        : [...prev, href]
    );
  };

  // Convert Convex projects to sidebar format and filter
  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    
    const convertedProjects = projects.map(project => ({
      _id: project._id,
      name: project.name,
      href: `/dashboard/projects/${project._id}`
    }));
    
    return convertedProjects.filter(project => 
      project.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  // Update sidebar items with real project count
  const sidebarItemsWithBadge = useMemo(() => 
    sidebarItems.map(item => 
      item.title === "Projects" 
        ? { ...item, badge: projects?.length?.toString() || "0" }
        : item
    ), [projects]
  );

  const handleLinkClick = () => {
    onClose?.();
  };

  return (
    <Card className="w-64 h-full rounded-none border-r border-l-0 border-t-0 border-b-0 flex flex-col">
      {/* Desktop header */}
      <div className="hidden lg:block p-4 border-b">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 flex items-center justify-center">
            <Image src="/icon.svg" alt="trackings.ai" width={32} height={32} className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-lg font-light">trackings.ai</h1>
            <p className="text-xs text-muted-foreground font-light">AI Search Ranking</p>
          </div>
        </div>
      </div>
      
      {/* Mobile header */}
      <div className="lg:hidden p-4 border-b">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <Image src="/icon.svg" alt="trackings.ai" width={24} height={24} className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-light">trackings.ai</h1>
            <p className="text-xs text-muted-foreground font-light">AI Search Ranking</p>
          </div>
        </div>
      </div>
      
      {/* CTA Button */}
      <div className="p-3 pb-2">
        <Link href="/dashboard/projects/new" onClick={handleLinkClick}>
          <Button className="w-full" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Create New Project
          </Button>
        </Link>
      </div>
      
      <div className="flex-1 p-3 pt-1 space-y-1">
        {sidebarItemsWithBadge.map((item) => (
          <SidebarItemComponent 
            key={item.href} 
            item={item}
            pathname={pathname}
            expandedItems={expandedItems}
            toggleExpanded={toggleExpanded}
            searchQuery={searchQuery}
            handleSearchChange={handleSearchChange}
            filteredProjects={filteredProjects}
            onLinkClick={handleLinkClick}
          />
        ))}
      </div>

      {/* Credits Card */}
      <div className="p-3 pt-1 pb-1">
        <CreditCardComponent />
      </div>

      {/* Bottom Section: Settings, Help, and User Profile */}
      <div className="px-3 py-1 border-t space-y-1">
        {/* Settings and Help items */}
        {bottomItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={handleLinkClick}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-all duration-200",
              pathname === item.href
                ? "bg-gradient-to-r from-primary/40 via-primary/30 to-primary/40 border border-primary/50 shadow-lg text-white"
                : "text-white/90 hover:text-white hover:bg-white/10 hover:shadow-md"
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.title}
          </Link>
        ))}
        
        {/* User Dropdown */}
        <div className="mt-1">
          <UserDropdown onClose={handleLinkClick} />
        </div>
      </div>
    </Card>
  );
}