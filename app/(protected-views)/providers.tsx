"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { ProtectedRoute } from "@/components/protected-route"
import { SidebarInset } from "@/components/ui/sidebar"
import { useIsMobile } from "@/components/hooks/use-mobile"
import { TrialBanner } from "@/components/ui/trial-banner"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

import { SidebarProvider } from "@/components/ui/sidebar"

// Import the configured OpenAPI to ensure it's properly initialized
import '@/lib/api';

interface ProvidersProps {
  children: React.ReactNode
}

const Providers = ({ children }: ProvidersProps) => {
  const isMobile = useIsMobile()
  const pathname = usePathname()
  const [sidebarDefaultOpen, setSidebarDefaultOpen] = useState(!isMobile)

  // Only show feature sidebar for learn, scan, citations, history, success, leads, links, and GBP routes
  const shouldShowFeatureSidebar =
    pathname.startsWith('/learn') ||
    pathname.startsWith('/scan') ||
    pathname.startsWith('/citations') ||
    pathname.startsWith('/history') ||
    pathname.startsWith('/success') ||
    pathname.startsWith('/leads') ||
    pathname.startsWith('/links') ||
    pathname.startsWith('/gbp') ||
    pathname.startsWith('/review-booster')

  // Keep primary sidebar state independent of secondary sidebar
  // On mobile, preserve the default open/close logic
  const sidebarOpen = isMobile ? undefined : undefined

  // Read sidebar state from cookie on mount (only for desktop)
  useEffect(() => {
    if (!isMobile) {
      const cookies = document.cookie.split('; ')
      const sidebarCookie = cookies.find(cookie => cookie.startsWith('sidebar:state='))
      
      if (sidebarCookie) {
        const sidebarState = sidebarCookie.split('=')[1] === 'true'
        setSidebarDefaultOpen(sidebarState)
      }
    }
  }, [isMobile])

  // OpenAPI is now configured immediately when the module loads
  // No need for useEffect configuration here

  return (
    <ProtectedRoute>
      <SidebarProvider defaultOpen={sidebarDefaultOpen} open={sidebarOpen}>
        <AppSidebar />
        <SidebarInset>
          <TrialBanner />
          {isMobile && <DashboardHeader />}
          {children}
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  )
}

export default Providers
