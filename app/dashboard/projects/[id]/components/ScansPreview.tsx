"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScanLine, Sparkles, TrendingUp } from "lucide-react";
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
        <div className="text-center py-12 px-4">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <ScanLine className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-lg font-medium mb-2">No scans yet</h3>
          <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
            Run your first scan to see where you rank on ChatGPT, Perplexity, Claude, Gemini, and Google AI Overview
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg mx-auto mt-8">
            <div className="flex items-start gap-3 text-left p-3 rounded-lg bg-muted/30">
              <div className="mt-0.5">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Track AI Rankings</p>
                <p className="text-xs text-muted-foreground">Monitor your position across 5+ AI search engines</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-left p-3 rounded-lg bg-muted/30">
              <div className="mt-0.5">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">See Competitors</p>
                <p className="text-xs text-muted-foreground">Discover who ranks above you for each keyword</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
