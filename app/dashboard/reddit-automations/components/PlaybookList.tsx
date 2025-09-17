"use client";

import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";

interface PlaybookStats {
  pending: number;
  responded: number;
  completed: number;
  total: number;
}

export interface PlaybookListItem {
  playbook: Doc<"redditAutomationsPlaybooks">;
  stats: PlaybookStats;
}

interface PlaybookListProps {
  items: PlaybookListItem[] | undefined;
  isLoading: boolean;
  selectedId?: Id<"redditAutomationsPlaybooks">;
  onSelect: (id: Id<"redditAutomationsPlaybooks">) => void;
  onCreate: () => void;
}

export function PlaybookList({ items, isLoading, selectedId, onSelect, onCreate }: PlaybookListProps) {
  const sortedItems = useMemo(() => {
    if (!items) return [];
    return [...items].sort((a, b) => (b.playbook.updatedAt ?? 0) - (a.playbook.updatedAt ?? 0));
  }, [items]);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">Reddit Playbooks</CardTitle>
            <CardDescription>Track keywords and subreddits for VA outreach.</CardDescription>
          </div>
          <Button size="sm" onClick={onCreate} className="gap-1">
            <Plus className="h-4 w-4" /> New
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="ml-2 text-sm">Loading playbooks…</span>
          </div>
        ) : sortedItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/40 p-6 text-center">
            <p className="text-sm text-muted-foreground">
              No playbooks yet. Create one to start watching Reddit.
            </p>
          </div>
        ) : (
          <ScrollArea className="max-h-[520px] pr-2">
            <div className="space-y-2">
              {sortedItems.map(({ playbook, stats }) => {
                const isActive = playbook._id === selectedId;
                return (
                  <button
                    key={playbook._id}
                    type="button"
                    onClick={() => onSelect(playbook._id)}
                    className={cn(
                      "w-full rounded-lg border px-4 py-3 text-left transition",
                      isActive ? "border-primary bg-primary/10" : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium line-clamp-1">{playbook.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {playbook.includeSubreddits.slice(0, 3).join(", ") || "All subreddits"}
                        </p>
                      </div>
                      <Badge variant="secondary" className="rounded-sm">
                        {stats.pending} open
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        Keywords: {playbook.keywords.slice(0, 3).join(", ") || "-"}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-muted-foreground/60" aria-hidden />
                      <span>Completed: {stats.completed}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

