"use client"

import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import {
  History,
  MapPin,
  Play,
  BarChart3,
  Users,
  Package,
  Map,
  Newspaper,
  MessageSquareText,
  ExternalLink,
  Zap,
  BookOpen,
  Trophy,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useIsMobile } from "@/components/hooks/use-mobile"
import { useFeatureSidebar } from "@/components/contexts/feature-sidebar-context"

interface FeatureSidebarProps {
  className?: string
}

// Sidebar content component
function SidebarContent({ currentTabs, currentFeature, pathname, isOpen, toggle }: {
  currentTabs: any[]
  currentFeature: string
  pathname: string
  isOpen: boolean
  toggle: () => void
}) {
  return (
    <div className={cn(
      "flex h-full flex-col border-r bg-background transition-all duration-200",
      isOpen ? "w-48" : "w-12"
    )}>
      <div className="flex h-11 items-center border-b px-3 justify-between">
        {isOpen && (
          <h2 className="text-sm font-semibold text-foreground antialiased truncate">
            {currentFeature}
          </h2>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggle}
          className="h-6 w-6 p-0 hover:bg-accent"
          title={isOpen ? "Collapse sidebar" : "Expand sidebar"}
        >
          {isOpen ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
      </div>
      
      <ScrollArea className="flex-1 px-2">
        <div className="py-2">
          <div className="space-y-0.5">
            {currentTabs.map((tab) => {
              // Active state logic with special handling for find-leads tab
              let isActive = pathname === tab.href
              
              // Special case: "Find Leads" should be active for both /leads and /leads/search
              if (tab.id === 'find-leads' && (pathname === '/leads' || pathname === '/leads/search')) {
                isActive = true
              }
              
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={cn(
                    "flex items-center rounded-md transition-all hover:bg-accent hover:text-accent-foreground antialiased",
                    isOpen ? "px-3 py-1.5" : "p-2 justify-center",
                    "text-sm font-medium",
                    isActive 
                      ? "bg-accent text-accent-foreground font-semibold" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title={!isOpen ? tab.label : undefined}
                >
                  {!isOpen && tab.icon && (
                    <tab.icon className="h-4 w-4 flex-shrink-0" />
                  )}
                  {isOpen && (
                    <span className="truncate">{tab.label}</span>
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}

// Mobile tabs component
function MobileTabs({ currentTabs, pathname }: { currentTabs: any[], pathname: string }) {
  return (
    <div className="w-full border-b bg-background md:hidden">
      <div className="flex overflow-x-auto scrollbar-hide">
        {currentTabs.map((tab) => {
          // Active state logic with special handling for find-leads tab
          let isActive = pathname === tab.href
          
          // Special case: "Find Leads" should be active for both /leads and /leads/search
          if (tab.id === 'find-leads' && (pathname === '/leads' || pathname === '/leads/search')) {
            isActive = true
          }
          
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={cn(
                "flex-1 min-w-fit flex items-center justify-center px-6 py-3.5 text-sm font-medium transition-all whitespace-nowrap border-b-2 antialiased",
                isActive 
                  ? "border-primary text-primary bg-primary/5 font-semibold" 
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function FeatureSidebar({ className }: FeatureSidebarProps) {
  const pathname = usePathname()
  const isMobile = useIsMobile()
  const { isOpen, toggle } = useFeatureSidebar()

  // Define tabs based on the current route
  const scanTabs = [
    {
      id: "overview",
      label: "Overview",
      href: "/scan/overview",
      icon: BarChart3
    },
    {
      id: "start-scan", 
      label: "Start Scan",
      href: "/scan",
      icon: Play
    },
    {
      id: "history", 
      label: "History",
      href: "/history",
      icon: History
    },
    {
      id: "success",
      label: "Compare",
      href: "/success",
      icon: History
    }
  ]

  const citationTabs = [
    {
      id: "overview",
      label: "Overview", 
      href: "/citations/overview",
      icon: BarChart3
    },
    {
      id: "start-citation",
      label: "Create Citations",
      href: "/citations",
      icon: MapPin
    },
    {
      id: "links",
      label: "LocalLinks",
      href: "/links",
      icon: ExternalLink
    },
    {
      id: "settings",
      label: "Settings",
      href: "/citations/settings",
      icon: Settings
    }
  ]

  const leadsTabs = [
    {
      id: "overview",
      label: "Overview",
      href: "/leads/overview",
      icon: BarChart3
    },
    {
      id: "find-leads",
      label: "Find Leads",
      href: "/leads",
      icon: Users
    },
    {
      id: "history",
      label: "History",
      href: "/leads/history",
      icon: History
    },
    {
      id: "lead-packs",
      label: "Lead Packs",
      href: "/leads/packs",
      icon: Package
    }
    // {
    //   id: "dfy",
    //   label: "DFY",
    //   href: "/leads/dfy",
    //   icon: Zap
    // }
  ]

  const gbpTabs = [
    {
      id: "overview",
      label: "Overview",
      href: "/gbp/overview",
      icon: BarChart3
    },
    {
      id: "gbp-connection",
      label: "GBP Connection", 
      href: "/gbp",
      icon: Settings
    },
    {
      id: "gbp-posts",
      label: "GBP Posts",
      href: "/gbp-posts",
      icon: Newspaper
    },
    {
      id: "gbp-reviews",
      label: "GBP Reviews",
      href: "/gbp-reviews",
      icon: MessageSquareText
    },
    {
      id: "review-booster",
      label: "Review Booster",
      href: "/review-booster",
      icon: Map
    }
  ]

  const learnTabs = [
    {
      id: "courses",
      label: "Courses",
      href: "/learn",
      icon: BookOpen
    },
    {
      id: "tutorials", 
      label: "Tutorials",
      href: "/learn/tutorials",
      icon: Play
    },
    {
      id: "certification",
      label: "Certification", 
      href: "/learn/certification",
      icon: Trophy
    },
    {
      id: "masterclass",
      label: "Masterclass", 
      href: "/learn/masterclass",
      icon: FileText
    }
  ]

  const extraTabs = [
    {
      id: "overview",
      label: "Overview",
      href: "/extra",
      icon: BarChart3
    },
    {
      id: "whats-new",
      label: "What's New",
      href: "/extra/whats-new",
      icon: Zap
    },
    {
      id: "pro-perks",
      label: "PRO PERK",
      href: "/extra/pro-perks",
      icon: Trophy
    },
    {
      id: "billing",
      label: "Billing",
      href: "/extra/billing",
      icon: Settings
    },
    {
      id: "games",
      label: "Games",
      href: "/extra/games",
      icon: Trophy
    },
    {
      id: "earn",
      label: "Earn $$",
      href: "/extra/earn",
      icon: Settings
    },
    {
      id: "customer-success",
      label: "Customer Success",
      href: "/extra/customer-success",
      icon: Settings
    }
  ]

  // Determine which tabs to show based on current route
  const isOnLearnRoute = pathname.startsWith('/learn')
  const isOnScanRoute = pathname.startsWith('/scan') || pathname.startsWith('/history') || pathname.startsWith('/success')
  const isOnCitationRoute = pathname.startsWith('/citations') || pathname.startsWith('/links')
  const isOnLeadsRoute = pathname.startsWith('/leads')
  const isOnGbpRoute = pathname.startsWith('/gbp') || pathname.startsWith('/review-booster') || pathname.startsWith('/gbp-posts') || pathname.startsWith('/gbp-reviews')
  const isOnExtraRoute = pathname.startsWith('/extra') || pathname.startsWith('/pro-perks') || pathname.startsWith('/upgrade') || pathname.startsWith('/games') || pathname.startsWith('/earn') || pathname.startsWith('/customer-success')
  
  const currentTabs = isOnLearnRoute ? learnTabs : isOnScanRoute ? scanTabs : isOnCitationRoute ? citationTabs : isOnLeadsRoute ? leadsTabs : isOnGbpRoute ? gbpTabs : isOnExtraRoute ? extraTabs : []
  const currentFeature = isOnLearnRoute
    ? 'Learn Local SEO'
    : isOnScanRoute 
    ? 'Track your Rankings' 
    : isOnCitationRoute 
    ? 'Boost Ranking' 
    : isOnLeadsRoute 
    ? 'Find More Clients' 
    : isOnGbpRoute 
    ? 'Manage GBP' 
    : isOnExtraRoute
    ? 'Extra Features'
    : ''

  if (!currentFeature) return null

  if (isMobile) {
    return <MobileTabs currentTabs={currentTabs} pathname={pathname} />
  }

  return (
    <div className={cn("hidden md:flex h-full", className)}>
      <SidebarContent 
        currentTabs={currentTabs} 
        currentFeature={currentFeature} 
        pathname={pathname}
        isOpen={isOpen}
        toggle={toggle}
      />
    </div>
  )
}
