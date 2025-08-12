"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useIsMobile } from "@/components/hooks/use-mobile"

interface LeadsLayoutProps {
  children: React.ReactNode
}

export default function LeadsLayout({ children }: LeadsLayoutProps) {
  const isMobile = useIsMobile()
  
  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <AppSidebar />
      <SidebarInset>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
