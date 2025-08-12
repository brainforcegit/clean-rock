"use client"

import { FeatureSidebar } from "@/components/feature-sidebar"
import { FeatureSidebarProvider } from "@/components/contexts/feature-sidebar-context"
import { usePathname } from "next/navigation"
import { useIsMobile } from "@/components/hooks/use-mobile"

interface FeatureLayoutProps {
  children: React.ReactNode
}

export default function FeatureLayout({ children }: FeatureLayoutProps) {
  const pathname = usePathname()
  const isMobile = useIsMobile()
  
  // Only show feature sidebar for learn, scan, citations, leads, GBP, review-booster, and extra routes
  const shouldShowFeatureSidebar = 
    pathname.startsWith('/learn') ||
    pathname.startsWith('/scan') || 
    pathname.startsWith('/citations') || 
    pathname.startsWith('/history') ||
    pathname.startsWith('/success') ||
    pathname.startsWith('/leads') ||
    pathname.startsWith('/gbp') ||
    pathname.startsWith('/links') ||
    pathname.startsWith('/review-booster') ||
    pathname.startsWith('/gbp-posts') ||
    pathname.startsWith('/gbp-reviews') ||
    pathname.startsWith('/extra') ||
    pathname.startsWith('/pro-perks') ||
    pathname.startsWith('/upgrade') ||
    pathname.startsWith('/games') ||
    pathname.startsWith('/earn') ||
    pathname.startsWith('/customer-success')
  
  if (!shouldShowFeatureSidebar) {
    return <>{children}</>
  }

  return (
    <FeatureSidebarProvider>
      <div className={`relative h-screen flex ${isMobile ? 'flex-col' : 'flex-row'} overflow-hidden`}>
        <div className={`relative ${isMobile ? 'w-full' : 'h-full'} z-10`}>
          <FeatureSidebar />
        </div>
        <div className={`${isMobile ? 'flex-1' : 'h-full flex-1'} overflow-auto`} id="features-scroll-container">
          {children}
        </div>
      </div>
    </FeatureSidebarProvider>
  )
}
