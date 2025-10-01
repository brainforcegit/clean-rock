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
  LayoutDashboard,
  Search,
  MessageSquare,
  Sparkles,
  Receipt,
  Settings,
  FileText,
} from "lucide-react";
import { FaRedditAlien } from "react-icons/fa";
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
    icon: LayoutDashboard,
  },
  {
    title: "Keyword Research",
    href: "/dashboard/keyword-research",
    icon: Search,
  },
  {
    title: "Sentiment Analysis",
    href: "/dashboard/sentiment",
    icon: MessageSquare,
  },
  // Reddit Automations item is inserted conditionally below based on admin email
  {
    title: "Projects",
    href: "/dashboard/projects",
    icon: FolderOpen,
    children: [],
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
  projectCount?: number;
  onLinkClick?: () => void;
}

const SidebarItemComponent = memo(
  ({
    item,
    pathname,
    expandedItems,
    toggleExpanded,
    searchQuery,
    handleSearchChange,
    filteredProjects,
    projectCount,
    onLinkClick,
  }: SidebarItemComponentProps) => {
    const isActive =
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
    const isExpanded = expandedItems.includes(item.href);
    const hasChildren =
      (item.children && item.children.length > 0) || item.title === "Projects";

    return (
      <div key={item.href}>
        <div className="flex items-center gap-1">
          <Link
            href={item.href}
            onClick={onLinkClick}
            className={cn(
              "flex-1 flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200",
              isActive
                ? "sidebar-item-selected"
                : "text-sidebar-foreground hover:text-foreground sidebar-item-hover",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">
              {item.title === "Projects" ? (
                <>
                  Projects{" "}
                  <span className="text-xs">({projectCount || 0})</span>
                </>
              ) : (
                item.title
              )}
            </span>
          </Link>
          {hasChildren && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleExpanded(item.href)}
              className="h-8 w-8 p-0"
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
                <div className="overflow-y-auto space-y-1 custom-scrollbar">
                  {filteredProjects.map((project) => (
                    <Link
                      key={project._id}
                      href={project.href}
                      onClick={onLinkClick}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 text-xs transition-all duration-200 min-w-0",
                        pathname === project.href
                          ? "sidebar-item-selected"
                          : "text-foreground/60 hover:text-foreground sidebar-item-hover",
                      )}
                    >
                      <FolderOpen className="h-3 w-3 shrink-0" />
                      <span className="truncate">{project.name}</span>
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
  },
);

SidebarItemComponent.displayName = "SidebarItemComponent";

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps = {}) {
  const pathname = usePathname();
  const [expandedItems, setExpandedItems] = useState<string[]>([
    "/dashboard/projects",
  ]); // Auto-expand Projects section
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const { logout } = useAuth();
  const convexUser = useCurrentConvexUser(); // Real-time user data from Convex
  const ADMIN_EMAILS = [
    "hassanhamza930@gmail.com",
    "hello@indexsy.com",
    "alertspeteralerts@gmail.com",
    "admin@trackings.ai",
  ];
  const isAdmin =
    (convexUser?.email || "").toLowerCase() &&
    ADMIN_EMAILS.includes((convexUser?.email || "").toLowerCase());

  // Get real projects data from Convex
  const projects = useQuery(
    api.projects.getUserProjects,
    convexUser?._id ? { userId: convexUser._id } : "skip",
  );

  const toggleExpanded = (href: string) => {
    setExpandedItems((prev) =>
      prev.includes(href)
        ? prev.filter((item) => item !== href)
        : [...prev, href],
    );
  };

  // Convert Convex projects to sidebar format and filter
  const filteredProjects = useMemo(() => {
    if (!projects) return [];

    const convertedProjects = projects.map((project) => ({
      _id: project._id,
      name: project.name,
      href: `/dashboard/projects/${project._id}`,
    }));

    return convertedProjects.filter((project) =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [projects, searchQuery]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchQuery(e.target.value);
    },
    [],
  );

  // Compose items
  const sidebarItemsFinal = useMemo(() => {
    const items: SidebarItem[] = [...sidebarItems];

    // Add Analytics above Projects (for admin users only)
    if (isAdmin) {
      items.splice(3, 0, {
        title: "Analytics",
        href: "/dashboard/analytics",
        icon: Sparkles,
      });
    }

    // Add Reddit Boost
    items.splice(isAdmin ? 4 : 3, 0, {
      title: "Reddit Boost",
      href: "/dashboard/reddit-automations",
      icon: FaRedditAlien as unknown as React.ComponentType<any>,
    });

    return items;
  }, [isAdmin]);

  const handleLinkClick = () => {
    onClose?.();
  };

  return (
    <Card className="w-64 h-full rounded-none border-r border-l-0 border-t-0 border-b-0 flex flex-col">
      {/* Desktop header */}
      <div className="hidden lg:block p-4 py-2 border-b">
        <Link
          href="/dashboard"
          onClick={handleLinkClick}
          className="flex items-center gap-3 mb-2 hover:opacity-80 transition-opacity cursor-pointer"
        >
          <div className="w-8 h-8 flex items-center justify-center">
            <Image
              src="/favicon.ico"
              alt="trackings.ai"
              width={32}
              height={32}
              className="w-8 h-8"
            />
          </div>
          <div>
            <h1 className="text-lg font-medium">trackings.ai</h1>
          </div>
        </Link>
      </div>

      {/* Mobile header */}
      <div className="lg:hidden p-4 border-b">
        <Link
          href="/dashboard"
          onClick={handleLinkClick}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
        >
          <div className="w-8 h-8 flex items-center justify-center">
            <Image
              src="/favicon.ico"
              alt="trackings.ai"
              width={32}
              height={32}
              className="w-8 h-8"
            />
          </div>
          <div>
            <h1 className="text-lg font-medium">trackings.ai</h1>
          </div>
        </Link>
      </div>

      {/* CTA Button */}
      <div className="p-3 pb-0">
        <Link href="/dashboard/projects/new" onClick={handleLinkClick}>
          <Button variant="default" className="w-full" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Create New Scan
          </Button>
        </Link>
      </div>

      {/* Scrollable navigation area */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-3 pt-0 space-y-1 flex-1 overflow-y-auto custom-scrollbar">
          {sidebarItemsFinal.map((item) => (
            <SidebarItemComponent
              key={item.href}
              item={item}
              pathname={pathname}
              expandedItems={expandedItems}
              toggleExpanded={toggleExpanded}
              searchQuery={searchQuery}
              handleSearchChange={handleSearchChange}
              filteredProjects={filteredProjects}
              projectCount={projects?.length || 0}
              onLinkClick={handleLinkClick}
            />
          ))}
        </div>
      </div>

      {/* Fixed bottom section - always visible */}
      <div className="flex-shrink-0">
        {/* Credits Card */}
        <div className="p-3 pt-1 pb-3">
          <CreditCardComponent />
        </div>

        {/* Bottom Section: Settings and User Profile */}
        <div className="px-3 py-1 border-t space-y-1">
          {/* Settings with dropdown */}
          <div>
            <div className="flex items-center gap-1">
              <Link
                href="/dashboard/settings"
                onClick={handleLinkClick}
                className={cn(
                  "flex-1 flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200",
                  pathname === "/dashboard/settings" || pathname.startsWith("/dashboard/settings/") || pathname.startsWith("/dashboard/billing")
                    ? "sidebar-item-selected"
                    : "text-muted-foreground sidebar-item-hover"
                )}
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSettingsExpanded(!settingsExpanded)}
                className="h-8 w-8 p-0"
              >
                {settingsExpanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
              </Button>
            </div>

            {/* Settings submenu */}
            {settingsExpanded && (
              <div className="mt-1 ml-4 space-y-1">
                <Link
                  href="/dashboard/billing/invoices"
                  onClick={handleLinkClick}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 text-xs transition-all duration-200",
                    pathname === "/dashboard/billing/invoices"
                      ? "sidebar-item-selected"
                      : "text-foreground/60 hover:text-foreground sidebar-item-hover"
                  )}
                >
                  <FileText className="h-3 w-3" />
                  Invoices
                </Link>
              </div>
            )}
          </div>

          {/* User Dropdown */}
          <div className="mt-1">
            <UserDropdown onClose={handleLinkClick} />
          </div>
        </div>
      </div>
    </Card>
  );
}
