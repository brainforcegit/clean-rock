"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
// Removed Badge for status chips; using dot indicator instead

export type KeywordSession = {
  id: string;
  createdAt: number;
  keywords: string[];
  status: "pending" | "running" | "completed" | "failed" | "scheduled";
  errorMessage?: string;
  mode?: 'keywords' | 'domain';
  seedDomain?: string;
};

interface KeywordHistoryProps {
  sessions: KeywordSession[];
  onSelect: (id: string) => void;
  onClear: () => void;
  loading?: boolean;
  selectedId?: string | null;
}

export default function KeywordHistory({
  sessions,
  onSelect,
  onClear,
  loading,
  selectedId,
}: KeywordHistoryProps) {
  return (
    <Card
      id="keyword-history-scroll"
      className="p-2 border-none shadow-none"
      style={{
        maxHeight: "75vh",
        overflowY: "auto",
      }}
    >
      <div className="flex items-center justify-between p-2 pb-0">
        <h3 className="text-md font-bold">History</h3>
        {sessions.length > 0 && (
          <Button variant="ghost" size="sm" className="h-7" onClick={onClear}>
            Clear
          </Button>
        )}
      </div>
      <div className="space-y-2">
        {loading && (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-2 border rounded-md">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        )}
        {sessions.length === 0 && !loading && (
          <p className="text-sm text-muted-foreground">No previous sessions</p>
        )}
        {sessions.map((s) => (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={`cursor-pointer w-full text-left p-2 px-3 rounded-md border transition-colors ${selectedId === s.id ? "bg-primary/10 border-primary hover:bg-accent/40" : "hover:bg-accent/20"}`}
            title={
              s.status === "failed" && s.errorMessage
                ? s.errorMessage
                : undefined
            }
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-sm font-medium break-words">
                {s.mode === 'domain' && s.seedDomain
                  ? s.seedDomain
                  : (() => {
                      const limit = 3;
                      const list = s.keywords || [];
                      const shown = list.slice(0, limit).join(", ");
                      const more = list.length > limit ? "…" : "";
                      return `${shown}${more}`;
                    })()}
              </div>
              <div className="text-xs text-muted-foreground whitespace-nowrap">
                {new Date(s.createdAt).toLocaleString()}
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    s.status === "completed"
                      ? "bg-secondary"
                      : s.status === "failed"
                        ? "bg-destructive"
                        : s.status === "running"
                          ? "bg-primary"
                          : s.status === "pending"
                            ? "bg-primary/50"
                            : "bg-muted-foreground/40"
                  }`}
                  aria-hidden
                />
                <span className="capitalize">
                  {s.status}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
      <style jsx>{`
        /* Firefox-specific styling */
        #keyword-history-scroll {
          scrollbar-width: thin;
          scrollbar-color: hsl(var(--muted-foreground) / 0.12) var(--background);
        }

        /* WebKit-only thin scrollbar scoped to KeywordHistory */
        #keyword-history-scroll::-webkit-scrollbar {
          width: 1px;
          height: 1px;
        }
        #keyword-history-scroll::-webkit-scrollbar-track {
          background: var(--background);
        }
        #keyword-history-scroll::-webkit-scrollbar-thumb {
          background: hsl(var(--muted-foreground) / 0.12);
          border-radius: 9999px;
          min-height: 8px;
        }
        #keyword-history-scroll::-webkit-scrollbar-thumb:hover {
          background: hsl(var(--muted-foreground) / 0.16);
        }
      `}</style>
    </Card>
  );
}
