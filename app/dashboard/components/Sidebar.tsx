"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Building2, 
  Search, 
  ScanLine, 
  Hash,
  Settings,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Plus,
  User,
  CreditCard
} from "lucide-react";
import Image from "next/image";

interface SidebarItem {
  title: string;
  href: string;
  icon: React.ComponentType<any>;
  badge?: string;
  children?: SidebarItem[];
}

const sidebarItems: SidebarItem[] = [
  {
    title: "Brands",
    href: "/dashboard/brands",
    icon: Building2,
    badge: "12",
    children: [
      { title: "All Brands", href: "/dashboard/brands", icon: Building2 },
      { title: "Add Brand", href: "/dashboard/brands/new", icon: Plus },
    ]
  },
  {
    title: "Keywords",
    href: "/dashboard/keywords",
    icon: Hash,
    badge: "347",
    children: [
      { title: "All Keywords", href: "/dashboard/keywords", icon: Hash },
      { title: "Upload CSV", href: "/dashboard/keywords/upload", icon: Plus },
    ]
  },
  {
    title: "Scans",
    href: "/dashboard/scans",
    icon: ScanLine,
    badge: "89",
    children: [
      { title: "All Scans", href: "/dashboard/scans", icon: ScanLine },
      { title: "Schedule Scan", href: "/dashboard/scans/new", icon: Plus },
    ]
  },
];

const bottomItems: SidebarItem[] = [
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
  { title: "Help", href: "/dashboard/help", icon: HelpCircle },
];

export function Sidebar() {
  const pathname = usePathname();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleExpanded = (href: string) => {
    setExpandedItems(prev => 
      prev.includes(href) 
        ? prev.filter(item => item !== href)
        : [...prev, href]
    );
  };

  const SidebarItemComponent = ({ item }: { item: SidebarItem }) => {
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
    const isExpanded = expandedItems.includes(item.href);
    const hasChildren = item.children && item.children.length > 0;

    return (
      <div key={item.href}>
        <div className="flex items-center gap-1">
          <Link 
            href={item.href}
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
          <div className="ml-6 mt-1 space-y-1">
            {item.children!.map((child) => (
              <Link
                key={child.href}
                href={child.href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-xs font-light rounded-md transition-colors",
                  pathname === child.href
                    ? "bg-accent/30 text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/20"
                )}
              >
                <child.icon className="h-3 w-3" />
                {child.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="w-64 h-full rounded-none border-r border-l-0 border-t-0 border-b-0 flex flex-col">
      <div className="p-4 border-b">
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
      
      <div className="flex-1 p-3 space-y-1">
        {sidebarItems.map((item) => (
          <SidebarItemComponent key={item.href} item={item} />
        ))}
        
        {/* Settings and Help items with reduced spacing */}
        <div className="pt-2 mt-2 border-t space-y-1">
          {bottomItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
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
        </div>
      </div>

      {/* User Profile Section */}
      <div className="px-3 py-2 border-t">
        <Link
          href="/dashboard/profile"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 text-sm font-light rounded-md transition-colors",
            pathname === "/dashboard/profile"
              ? "bg-accent/50 text-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
          )}
        >
          <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
            <span className="text-xs font-light">JD</span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-light">John Doe</p>
            <p className="text-xs text-muted-foreground font-light">Pro Plan</p>
          </div>
        </Link>
      </div>
    </Card>
  );
}