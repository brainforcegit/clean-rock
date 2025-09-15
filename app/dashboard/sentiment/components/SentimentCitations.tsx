"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import * as React from "react";

const engineLabel: Record<string, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  perplexity: "Perplexity",
};

interface CitationItem {
  id: string;
  engine: string;
  title: string;
  url: string;
}

interface SentimentCitationsProps {
  items: CitationItem[];
}

const isVertex = (u: string) =>
  /vertexaisearch|grounding-api-redirect|vertexaisearch\.cloud\.google\.com/i.test(
    u,
  );

export function SentimentCitations({ items }: SentimentCitationsProps) {
  const [resolved, setResolved] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const pairs = await Promise.all(
        items.map(async (it) => {
          if (!it.url || !isVertex(it.url)) return [it.id, it.url] as const;
          try {
            const res = await fetch(
              `/api/resolve?url=${encodeURIComponent(it.url)}`,
            );
            const json = await res.json();
            return [it.id, json?.url || it.url] as const;
          } catch {
            return [it.id, it.url] as const;
          }
        }),
      );
      if (cancelled) return;
      const map: Record<string, string> = {};
      for (const [id, url] of pairs) map[id] = url;
      setResolved(map);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [items]);

  return (
    <Card className="p-4 sm:p-6 overflow-y-auto max-h-[520px] mb-96">
      <div className="mb-4 space-y-1">
        <h3 className="text-md font-semibold">Citations</h3>
        <p className="text-sm text-muted-foreground">
          Sources referenced by AI engines and extracted reviews.
        </p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No citations were captured for this scan.
        </p>
      ) : (
        <div className="space-y-3 pr-3">
          {items.map((item, idx) => {
            const url = resolved[item.id] || item.url;
            return (
              <div key={item.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">
                    {engineLabel[item.engine] ?? item.engine}
                  </Badge>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary underline truncate"
                  >
                    {item.title || url}
                  </a>
                </div>
                <p className="text-xs text-muted-foreground break-all">{url}</p>
                {idx < items.length - 1 ? <Separator /> : null}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
