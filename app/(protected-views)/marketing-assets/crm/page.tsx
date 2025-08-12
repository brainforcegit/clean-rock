"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GeneratedTab } from "./components/GeneratedTab";
import { PostedTab } from "./components/PostedTab";
import { KanbanTab } from "./components/KanbanTab";

export default function MarketingCRMPage() {
  const [activeTab, setActiveTab] = useState("kanban");

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Marketing CRM</h1>
        <p className="text-muted-foreground">Manage your generated content</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-lg">
          <TabsTrigger value="kanban">Board</TabsTrigger>
          <TabsTrigger value="generated">Generated</TabsTrigger>
          <TabsTrigger value="posted">Posted</TabsTrigger>
        </TabsList>
        
        <TabsContent value="kanban" className="mt-6">
          <KanbanTab />
        </TabsContent>
        
        <TabsContent value="generated" className="mt-6">
          <GeneratedTab />
        </TabsContent>
        
        <TabsContent value="posted" className="mt-6">
          <PostedTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}