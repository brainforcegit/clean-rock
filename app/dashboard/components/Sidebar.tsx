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
  Search, 
  Settings,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Plus,
  User,
  CreditCard,
  LogOut
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Image from "next/image";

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
    title: "Projects",
    href: "/dashboard/projects",
    icon: FolderOpen,
    badge: "", // Will be set dynamically
    children: []
  },
];

const bottomItems: SidebarItem[] = [
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
  { title: "Help", href: "/dashboard/help", icon: HelpCircle },
];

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
  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
  const isExpanded = expandedItems.includes(item.href);
  const hasChildren = (item.children && item.children.length > 0) || item.title === "Projects";

  return (
    <div key={item.href}>
      <div className="flex items-center gap-1">
        <Link 
          href={item.href}
          onClick={onLinkClick}
          className={cn(
            "flex-1 flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-colors",
            isActive 
              ? "bg-accent/50 text-foreground" 
              : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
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
                      "flex items-center gap-2 px-3 py-2 text-xs font-light rounded-md transition-colors",
                      pathname === project.href
                        ? "bg-accent/30 text-foreground"
                        : "text-foreground/80 hover:text-foreground hover:bg-accent/20"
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
            <Image src="/icon.svg" alt="airank.so" width={32} height={32} className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-lg font-light">airank.so</h1>
            <p className="text-xs text-muted-foreground font-light">AI Search Ranking</p>
          </div>
        </div>
      </div>
      
      {/* Mobile header */}
      <div className="lg:hidden p-4 border-b">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <Image src="/icon.svg" alt="airank.so" width={24} height={24} className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-light">airank.so</h1>
            <p className="text-xs text-muted-foreground font-light">AI Search Ranking</p>
          </div>
        </div>
      </div>
      
      <div className="flex-1 p-3 space-y-1">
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

      {/* Bottom Section: Settings, Help, and User Profile */}
      <div className="px-3 py-2 border-t space-y-1">
        {/* Settings and Help items */}
        {bottomItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={handleLinkClick}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-colors",
              pathname === item.href
                ? "bg-accent/50 text-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.title}
          </Link>
        ))}
        
        {/* User Profile */}
        <div className="space-y-1">
          <Link
            href="/dashboard/profile"
            onClick={handleLinkClick}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-colors mt-2",
              pathname === "/dashboard/profile"
                ? "bg-accent/50 text-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
            )}
          >
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center shrink-0">
              <span className="text-xs font-light">
                {convexUser?.email ? convexUser.email.substring(0, 2).toUpperCase() : 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-light truncate">{convexUser?.email || 'User'}</p>
              <p className="text-xs text-muted-foreground font-light capitalize">
                {convexUser?.subscriptionTier || 'Free'} Plan
              </p>
            </div>
          </Link>
          
          <button
            onClick={() => {
              logout();
              handleLinkClick();
            }}
            className="flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-colors w-full text-left text-muted-foreground hover:text-foreground hover:bg-accent/30"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </Card>
  );
}