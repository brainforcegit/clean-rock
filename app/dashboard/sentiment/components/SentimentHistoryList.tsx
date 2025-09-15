"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SentimentEmptyPreview } from "./SentimentEmptyPreview";

interface HistoryItem {
  id: string;
  brand: string;
  status: "pending" | "running" | "completed" | "failed" | "scheduled";
  createdAt: number;
}

interface SentimentHistoryListProps {
  items: HistoryItem[];
  loading?: boolean;
  onSelect: (id: string) => void;
}

export function SentimentHistoryList({
  items,
  loading,
  onSelect,
}: SentimentHistoryListProps) {
  if (!loading && items.length === 0) {
    return <SentimentEmptyPreview />;
  }

  return (
    <Card className="p-4 sm:p-6 space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Recent sentiment scans</h2>
        <p className="text-sm text-muted-foreground">
          Jump back into the last 50 brand audits.
        </p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              className="w-full h-auto justify-start border border-border/60 bg-background/40 hover:bg-primary/10 hover:text-primary"
              onClick={() => onSelect(item.id)}
            >
              <div className="flex w-full items-center gap-3">
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-medium truncate">{item.brand}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge
                  variant={
                    item.status === "completed"
                      ? "secondary"
                      : item.status === "failed"
                        ? "destructive"
                        : "outline"
                  }
                  className="capitalize"
                >
                  {item.status}
                </Badge>
              </div>
            </Button>
          ))}
        </div>
      )}
    </Card>
  );
}
