"use client";

import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ExternalLink, Filter } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const engineLabel: Record<string, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  perplexity: "Perplexity",
};

const moodVariant: Record<string, "secondary" | "destructive" | "outline"> = {
  positive: "secondary",
  negative: "destructive",
  neutral: "outline",
};

interface ReviewItem {
  id: string;
  engine: string;
  review: string;
  classification: "positive" | "neutral" | "negative";
  confidence?: number;
  citationUrl?: string;
}

interface ReviewStreamProps {
  items: ReviewItem[];
}

export function ReviewStream({ items }: ReviewStreamProps) {
  const [filter, setFilter] = useState<"all" | "positive" | "neutral" | "negative">("all");

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter(item => item.classification === filter);
  }, [items, filter]);

  const counts = useMemo(() => {
    return {
      all: items.length,
      positive: items.filter(i => i.classification === "positive").length,
      neutral: items.filter(i => i.classification === "neutral").length,
      negative: items.filter(i => i.classification === "negative").length,
    };
  }, [items]);

  return (
    <Card className="p-4 sm:p-6 h-full">
      <div className="mb-4 space-y-3">
        <div className="space-y-1">
          <h3 className="text-md font-semibold">User reviews ({filteredItems.length})</h3>
          <p className="text-sm text-muted-foreground">
            All snippets pulled from AI-sourced reviews for this scan.
          </p>
        </div>

        {items.length > 0 && (
          <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" className="text-xs">
                All ({counts.all})
              </TabsTrigger>
              <TabsTrigger value="positive" className="text-xs">
                Positive ({counts.positive})
              </TabsTrigger>
              <TabsTrigger value="neutral" className="text-xs">
                Neutral ({counts.neutral})
              </TabsTrigger>
              <TabsTrigger value="negative" className="text-xs">
                Negative ({counts.negative})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>
      {filteredItems.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {filter === "all" ? "No customer reviews available." : `No ${filter} reviews found.`}
        </p>
      ) : (
        <ScrollArea className="max-h-[350px] pr-3 overflow-y-scroll">
          <div className="space-y-4">
            {filteredItems.map((item, idx) => (
              <div key={item.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {engineLabel[item.engine] ?? item.engine}
                    </Badge>
                    <Badge
                      variant={moodVariant[item.classification]}
                      className="capitalize"
                    >
                      {item.classification}
                    </Badge>
                    {item.citationUrl ? (
                      <a
                        href={item.citationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="View source"
                        className="inline-flex"
                      >
                        <Button variant="outline" size="icon" className="h-7 w-7">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                    ) : null}
                  </div>
                  {typeof item.confidence === "number" ? (
                    <span className="text-xs text-muted-foreground">
                      {Math.round(item.confidence * 100)}% sure
                    </span>
                  ) : null}
                </div>
                <p className="text-sm leading-relaxed text-foreground/90">
                  “{item.review}”
                </p>
                {/* Source link moved to header as external icon */}
                {idx < items.length - 1 ? <Separator /> : null}
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </Card>
  );
}
