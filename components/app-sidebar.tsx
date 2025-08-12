"use client"

import { Bot, ChevronDown, ChevronRight, Zap, BookOpen, Map, MessageSquareText, Newspaper, Settings, Building2, Home, Sparkles, Settings2, Rocket, Calendar, Search } from "lucide-react"
import { NavUser } from "@/components/nav-user"
import { dashboardRoutes, rankTrackerRoutes, citationRoutes, leadsRoutes, utilityRoutes, gbpRoutes, learnRoutes, academyRoutes } from "@/config/routes"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenuItem,
  SidebarMenu,
  SidebarRail,
  SidebarTrigger,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import { SidebarSectionHeader } from "@/components/ui/sidebar-section-header"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { CreditsCard } from "./credits-card"
import { CustomerSuccessCard } from "./customer-success-card"
import { useIsMobile } from "./hooks/use-mobile"
import { useState } from "react"
import { Button } from "./ui/button"
import { useAuth } from "@/contexts/auth-context"
import { WhatsNewDialog } from "./ui/whats-new-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"

export function AppSidebar() {
  const pathname = usePathname()
  const isMobile = useIsMobile()
  const [isGbpExpanded, setIsGbpExpanded] = useState(false)
  const { user } = useAuth()
  const { setOpenMobile } = useSidebar()
  
  // State for collapsible sections
  const [isNewFeaturesVisible, setIsNewFeaturesVisible] = useState(false) // Default hidden
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false)
  
  // Function to close mobile sidebar
  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }
  
  // Flag to determine if GBP features should be shown
  // Removed email restriction - GBP features now available to all users
  const showGbpFeatures = true

  // Define custom GBP routes
  const customGbpRoutes = [
    {
      name: "GBP",
      path: "/gbp",
      icon: Bot
    }
  ]

  // Define new standalone routes with subtle blue badges
  const newFeatureRoutes = [
    {
      name: "Audit",
      path: "/business",
      icon: Building2,
      isNew: true,
      isCrispGated: false
    },
    // {
    //   name: "LocalAgent",
    //   path: "/agent",
    //   icon: Bot,
    //   isNew: true,
    //   isCrispGated: false
    // }
  ]

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex flex-col pl-4 group-data-[collapsible=icon]:pl-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:pl-4 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:items-start">
        <div className="my-2 flex items-center group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:my-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:my-2">
          <div className="group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">
            <Link href="/dashboard">
              <Image 
                src="/Local-Rank-Tracker-logo.svg" 
                alt="LocalRank Logo" 
                width={95} 
                height={21} 
                className="h-3/5 w-[70%]"
                priority
              />
            </Link>
          </div>
          <div className="hidden group-data-[collapsible=icon]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:hidden">
            <Link href="/dashboard">
              <Image 
                src="/favicon-32x32.png" 
                alt="LocalRank Icon" 
                width={22} 
                height={22} 
                className="h-6 w-6"
                priority
              />
            </Link>
          </div>
        </div>
        <SidebarSeparator className="my-2"/>
      </SidebarHeader>
      <div className="px-4 mb-4 mt-1 group-data-[collapsible=icon]:px-1 flex items-center gap-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-4 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" className="flex-1 h-8 font-semibold group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-0 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:group-data-[hover-expanded=true]:flex-1 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mr-2 h-4 w-4 group-data-[collapsible=icon]:mr-0 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mr-2"
              >
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
              <span className="group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="start">
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/scan" onClick={handleLinkClick}>
                  <Zap className="mr-2 h-4 w-4 transition-transform duration-200 hover:scale-110" />
                  <div className="flex flex-col">
                    <span className="font-semibold">Scan</span>
                    <span className="text-xs text-gray-500">Track rankings</span>
                  </div>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/citations" onClick={handleLinkClick}>
                  <BookOpen className="mr-2 h-4 w-4 transition-transform duration-200 hover:scale-110" />
                  <div className="flex flex-col">
                    <span className="font-semibold">Citation</span>
                    <span className="text-xs text-gray-500">Rank higher</span>
                  </div>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <SidebarContent className="pl-4 overflow-y-auto group-data-[collapsible=icon]:pl-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:pl-4 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:items-start">
        {/* Search - Commented out */}
        {/* <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
          <SidebarMenuItem>
            <div
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                "hover:bg-accent hover:text-accent-foreground",
                "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-between group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                "text-gray-800"
              )}
              onClick={() => {
                // Trigger the global search modal
                const event = new KeyboardEvent('keydown', {
                  key: 'k',
                  metaKey: true,
                  bubbles: true
                });
                window.dispatchEvent(event);
                handleLinkClick();
              }}
            >
              <div className="flex items-center gap-3">
                <Search className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">Search</span>
              </div>
              <kbd className="hidden group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                <span className="text-xs">⌘</span>K
              </kbd>
            </div>
          </SidebarMenuItem>
        </SidebarMenu> */}
        
        <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
          {dashboardRoutes.map((route) => {
            const isActive = pathname === route.path
            return (
              <SidebarMenuItem key={route.path}>
                <Link
                  href={route.path}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-gray-800"
                  )}
                  target={route.target}
                  onClick={handleLinkClick}
                >
                  <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                  <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                </Link>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
        
        {/* Track your rankings section */}
        <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
            {rankTrackerRoutes.map((route) => {
              const isActive = pathname === route.path
              return (
                <SidebarMenuItem key={route.path}>
                  <Link
                    href={route.path}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                      isActive
                        ? "bg-accent text-accent-foreground"
                        : "text-gray-800"
                    )}
                    target={route.target}
                    onClick={handleLinkClick}
                  >
                    <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                    <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                  </Link>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        
        {/* Boost rankings section */}
        <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
            {citationRoutes.map((route) => {
              const isActive = pathname === route.path
              return (
                <SidebarMenuItem key={route.path}>
                  <Link
                    href={route.path}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                      isActive
                        ? "bg-accent text-accent-foreground"
                        : "text-gray-800"
                    )}
                    target={route.target}
                    onClick={handleLinkClick}
                  >
                    <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                    <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                  </Link>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        
        {/* Find more clients section */}
        <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
            {leadsRoutes.map((route) => {
              const isActive = pathname === route.path
              return (
                <SidebarMenuItem key={route.path}>
                  <Link
                    href={route.path}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                      isActive
                        ? "bg-accent text-accent-foreground"
                        : "text-gray-800"
                    )}
                    target={route.target}
                    onClick={handleLinkClick}
                  >
                    <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                    <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                  </Link>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        
        {/* GBP Section */}
        <>
            <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
                {customGbpRoutes.map((route) => {
                  const isActive = pathname === route.path
                  return (
                    <SidebarMenuItem key={route.path}>
                      <Link
                        href={route.path}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                          "hover:bg-accent hover:text-accent-foreground",
                          "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                          isActive
                            ? "bg-accent text-accent-foreground"
                            : "text-gray-800"
                        )}
                        onClick={handleLinkClick}
                      >
                        <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                        <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                      </Link>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            
            {/* Audit Section - moved above Academy */}
            <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
              {newFeatureRoutes.map((route) => {
                const isActive = pathname === route.path
                
                const handleClick = (e: React.MouseEvent) => {
                  // If this route has Crisp gate and user is not exempt
                  if (route.isCrispGated && user?.email !== "wpeter+devin@vt.edu") {
                    e.preventDefault()
                    // Open Crisp chat
                    if (typeof window !== 'undefined' && (window as any).$crisp) {
                      try {
                        (window as any).$crisp.push(["do", "chat:open"]);
                        (window as any).$crisp.push(["do", "message:send", ["text", "I want access to Review Booster 🚀"]]);
                      } catch (error) {
                        console.error('Failed to open Crisp chat:', error);
                      }
                    }
                  } else {
                    handleLinkClick()
                  }
                }
                
                return (
                  <SidebarMenuItem key={route.path}>
                    <Link
                      href={route.path}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors relative",
                        "hover:bg-accent hover:text-accent-foreground",
                        "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                        isActive
                          ? "bg-accent text-accent-foreground"
                          : "text-gray-800"
                      )}
                      onClick={handleClick}
                    >
                      <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                      <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                    </Link>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
            
            {/* Academy Section */}
            <SidebarMenu className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start">
              {academyRoutes.map((route) => {
                const isActive = pathname === route.path
                return (
                  <SidebarMenuItem key={route.path}>
                    <Link
                      href={route.path}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                        "hover:bg-accent hover:text-accent-foreground",
                        "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                        isActive
                          ? "bg-accent text-accent-foreground"
                          : "text-gray-800"
                      )}
                      target={route.target}
                      onClick={handleLinkClick}
                    >
                      <route.icon className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
                      <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">{route.name}</span>
                    </Link>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </>
      </SidebarContent>
      <SidebarFooter className="px-4 w-full group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-4 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:items-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-full">
        <SidebarSeparator className="my-2" />
        <div className="mb-0.5 w-full group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-full">
          <CustomerSuccessCard />
        </div>
        
        <SidebarMenu className="mb-1 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
          <SidebarMenuItem>
            <Link
              href="/extra"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                "hover:bg-accent hover:text-accent-foreground",
                "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:justify-start group-data-[collapsible=icon]:group-data-[hover-expanded=true]:px-3 group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:h-auto group-data-[collapsible=icon]:group-data-[hover-expanded=true]:mx-0",
                "text-gray-800"
              )}
              onClick={handleLinkClick}
            >
              <Settings className="size-4 shrink-0 group-data-[collapsible=icon]:size-5 transition-transform duration-200 hover:scale-110" />
              <span className="truncate group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block">Extra</span>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="mb-0.5 w-full group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:group-data-[hover-expanded=true]:block group-data-[collapsible=icon]:group-data-[hover-expanded=true]:w-full">
          <CreditsCard />
        </div>
        
        {/* Epic Rocket Upgrade Button - Only visible when sidebar is collapsed */}
        <div className="mb-2 hidden group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:group-data-[hover-expanded=true]:hidden">
          <Link
            href="/upgrade"
            className="group flex items-center justify-center rounded-lg p-2 transition-all hover:bg-accent"
            title="🚀 Blast off to Pro!"
          >
            <Rocket className="h-5 w-5 text-muted-foreground rocket-epic group-hover:text-primary" />
          </Link>
        </div>
        
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
      
      <WhatsNewDialog 
        open={isWhatsNewOpen} 
        onOpenChange={setIsWhatsNewOpen} 
      />
    </Sidebar>
  )
}
