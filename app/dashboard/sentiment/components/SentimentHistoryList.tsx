"use client";

import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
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
  const [searchQuery, setSearchQuery] = useState("");

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const query = searchQuery.toLowerCase();
    return items.filter(item => item.brand.toLowerCase().includes(query));
  }, [items, searchQuery]);

  if(items.length === 0) {
    return ;
  }

  return (
    <Card className="p-4 sm:p-6 space-y-4">
      <div className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Recent sentiment scans</h2>
          <p className="text-sm text-muted-foreground">
            Jump back into the last 50 brand audits.
          </p>
        </div>
        {items.length > 3 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by brand name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          No scans found matching "{searchQuery}"
        </p>
      ) : (
        <div className="space-y-2">
          {filteredItems.map((item) => (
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
