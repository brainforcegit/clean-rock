"use client"

import { usePathname } from "next/navigation"
import { useIsMobile } from "@/components/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import Link from "next/link"
import {
  BarChart3,
  Wand2,
  FileText,
  History,
  FolderOpen,
  Library,
  GitBranch,
  Kanban,
} from "lucide-react"
import { AssetChatSidebar } from "./components/AssetChatSidebar"
import { useChatStore } from "./store/chatStore"
import { useAuth } from "@/contexts/auth-context"

interface MarketingAssetsLayoutProps {
  children: React.ReactNode
}

const marketingAssetsTabs = [
  {
    id: "overview",
    label: "Overview",
    href: "/marketing-assets/overview",
    icon: BarChart3,
  },
  {
    id: "generate",
    label: "Generate Content",
    href: "/marketing-assets/generate",
    icon: Wand2,
  },
  {
    id: "crm",
    label: "CRM",
    href: "/marketing-assets/crm",
    icon: Kanban,
  },
  {
    id: "ideation",
    label: "Ideation",
    href: "/marketing-assets/ideation",
    icon: GitBranch,
  },
  {
    id: "sources",
    label: "Source Library",
    href: "/marketing-assets/sources",
    icon: Library,
  },
  {
    id: "templates",
    label: "Templates",
    href: "/marketing-assets/templates",
    icon: FileText,
  },
  {
    id: "projects",
    label: "Projects & Brands",
    href: "/marketing-assets/projects",
    icon: FolderOpen,
  },
  {
    id: "history",
    label: "History",
    href: "/marketing-assets/history",
    icon: History,
  },
]

// Sidebar content component
function SidebarContent({ pathname }: { pathname: string }) {
  return (
    <div className="flex h-full w-48 flex-col border-r bg-background">
      <div className="flex h-11 items-center border-b px-3">
        <h2 className="text-sm font-semibold text-foreground antialiased">Content Generation</h2>
      </div>
      
      <ScrollArea className="flex-1 px-2">
        <div className="py-2">
          <div className="space-y-0.5">
            {marketingAssetsTabs.map((tab) => {
              const isActive = pathname === tab.href || 
                             (tab.id === 'generate' && pathname === '/marketing-assets')
              
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={cn(
                    "block rounded-md px-3 py-1.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground antialiased",
                    isActive 
                      ? "bg-accent text-accent-foreground font-semibold" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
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
function MobileTabs({ pathname }: { pathname: string }) {
  return (
    <div className="w-full border-b bg-background md:hidden">
      <div className="flex overflow-x-auto scrollbar-hide">
        {marketingAssetsTabs.map((tab) => {
          const isActive = pathname === tab.href || 
                         (tab.id === 'generate' && pathname === '/marketing-assets')
          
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

export default function MarketingAssetsLayout({ children }: MarketingAssetsLayoutProps) {
  const pathname = usePathname()
  const isMobile = useIsMobile()
  const { user } = useAuth()
  const { isOpen, selectedAsset, brandTone, closeChat, updateAsset } = useChatStore()

  if (isMobile) {
    return (
      <div className="relative h-screen flex flex-col overflow-hidden">
        <MobileTabs pathname={pathname} />
        <div className="flex-1 overflow-auto">
          {children}
        </div>
        <AssetChatSidebar
          asset={selectedAsset}
          isOpen={isOpen}
          onClose={closeChat}
          brandTone={brandTone}
          onAssetUpdate={updateAsset}
        />
      </div>
    )
  }

  return (
    <div className="relative h-screen flex flex-row overflow-hidden">
      <div className="relative h-full z-10">
        <SidebarContent pathname={pathname} />
      </div>
      <div className={cn(
        "h-full flex-1 overflow-auto transition-all duration-300",
        isOpen && "mr-[400px]"
      )}>
        {children}
      </div>
      <AssetChatSidebar
        asset={selectedAsset}
        isOpen={isOpen}
        onClose={closeChat}
        brandTone={brandTone}
        onAssetUpdate={updateAsset}
      />
    </div>
  )
}