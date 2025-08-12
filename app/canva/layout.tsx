"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePathname } from "next/navigation";

export default function CanvaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<string>("design");
  const pathname = usePathname();

  useEffect(() => {
    // Update the active tab based on the URL if needed
    if (pathname.includes("/history")) {
      setActiveTab("history");
    } else {
      setActiveTab("design");
    }
  }, [pathname]);

  return (
    <div className="flex flex-col h-screen">
      <div className="border-b">
        <div className="container mx-auto py-2">
          <div className="flex items-center justify-between">
            
          </div>
        </div>
      </div>
      
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
} 