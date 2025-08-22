"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScanLine } from "lucide-react";
import { Id } from "../../../../../convex/_generated/dataModel";

interface ScansPreviewProps {
  projectId: Id<"projects">;
}

export default function ScansPreview({ projectId }: ScansPreviewProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg ">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground ">
              Latest scan activity and upcoming scheduled runs
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="text-center py-8">
          <ScanLine className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            You don't have any scans right now
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
