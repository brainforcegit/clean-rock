"use client";

import { useState, useMemo, memo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
} from "lucide-react";
import { FaRedditAlien } from "react-icons/fa";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import Image from "next/image";
import { CreditCardComponent } from "./CreditCard";
import { UserDropdown } from "./UserDropdown";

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
    title: "AI Rank Tracker",
    href: "/dashboard/projects",
    icon: FolderOpen,
    children: [],
  },
];

interface SidebarItemComponentProps {
  item: SidebarItem;
  pathname: string;
  expandedItems: string[];
  toggleExpanded: (href: string) => void;
  searchQuery: string;
  handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  filteredProjects: any[];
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
    const hasChildren = item.children && item.children.length > 0;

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
            <span className="flex-1 truncate">{item.title}</span>
          </Link>
          {hasChildren && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleExpanded(item.href)}
              className="h-8 w-8 p-0"
            >
              {expandedItems.includes(item.href) ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </Button>
          )}
        </div>

        {hasChildren && expandedItems.includes(item.href) && (
          <div className="mt-1 space-y-1">
            {item.children?.map((child) => (
              <Link
                key={child.href}
                href={child.href}
                onClick={onLinkClick}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-xs transition-all duration-200 min-w-0",
                  pathname === child.href
                    ? "sidebar-item-selected"
                    : "text-foreground/60 hover:text-foreground sidebar-item-hover",
                )}
              >
                <child.icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{child.title}</span>
              </Link>
            ))}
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
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const { logout } = useAuth();
  const convexUser = useCurrentConvexUser(); // Real-time user data from Convex
  const ADMIN_EMAILS = [
    "hassanhamza930@gmail.com",
    "hello@indexsy.com",
    "alertspeteralerts@gmail.com",
    "admin@trackings.ai",
    "clients@indexsy.com",
  ];
  const normalizedEmail = (convexUser?.email || "").toLowerCase();
  const isAdmin = normalizedEmail
    ? ADMIN_EMAILS.includes(normalizedEmail)
    : false;
  const shouldHideSocialBoost =
    normalizedEmail.includes("reddit") || normalizedEmail.includes("stripe");

  const toggleExpanded = (href: string) => {
    setExpandedItems((prev) =>
      prev.includes(href)
        ? prev.filter((item) => item !== href)
        : [...prev, href],
    );
  };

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

    if (!shouldHideSocialBoost) {
      items.splice(isAdmin ? 4 : 3, 0, {
        title: "Social Boost",
        href: "/dashboard/reddit-automations",
        icon: FaRedditAlien as unknown as React.ComponentType<any>,
      });
    }

    return items;
  }, [isAdmin, shouldHideSocialBoost]);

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
              searchQuery=""
              handleSearchChange={() => {}}
              filteredProjects={[]}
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

          {/* User Dropdown */}
          <div className="mt-1">
            <UserDropdown onClose={handleLinkClick} />
          </div>
        </div>
      </div>
    </Card>
  );
}
