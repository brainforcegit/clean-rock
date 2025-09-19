"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { TabsContent } from "@/components/ui/tabs";
import { LucideIcon } from "lucide-react";

interface EmptyStateTabProps {
  value: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

export default function EmptyStateTab({
  value,
  icon: Icon,
  title,
  description,
}: EmptyStateTabProps) {
  return (
    <TabsContent value={value} className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12 text-muted-foreground">
            <Icon className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <h3 className="text-lg font-semibold mb-2">{title}</h3>
            <p>{description}</p>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}