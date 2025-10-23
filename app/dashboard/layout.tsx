"use client";

import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { UserVerification } from "@/components/UserVerification";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import { OnboardingAgentOverlay } from "@/components/onboarding-agent/OnboardingAgentOverlay";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ProtectedRoute>
      <UserVerification>
        <div className="flex bg-background" style={{ height: 'calc(100vh - var(--banner-height))', marginTop: 'var(--banner-height)' }}>
          {/* Mobile header */}
          <div className="lg:hidden fixed left-0 right-0 z-50 bg-background border-b h-14 flex items-center justify-between px-4" style={{ top: 'var(--banner-height)' }}>
            <div className="flex items-center gap-2">
              <Image src="/favicon.ico" alt="trackings.ai" width={24} height={24} className="w-6 h-6" />
              <span className="text-sm font-medium">trackings.ai</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="h-8 w-8 p-0"
            >
              {sidebarOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Sidebar overlay for mobile */}
          {sidebarOpen && (
            <div 
              className="lg:hidden fixed inset-0 z-40 bg-black/50" 
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <div className={`${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-50 lg:z-auto transition-transform duration-200 ease-in-out`}>
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </div>

          {/* Main content */}
          <main className="flex-1 overflow-auto lg:ml-0 pt-14 lg:pt-0">
            {children}
          </main>

          {/* Onboarding Agent - Only shows for free users */}
          <OnboardingAgentOverlay />
        </div>
      </UserVerification>
    </ProtectedRoute>
  );
}