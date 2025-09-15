"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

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

export function SentimentCitations({ items }: SentimentCitationsProps) {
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
          {items.map((item, idx) => (
            <div key={item.id} className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize">
                  {engineLabel[item.engine] ?? item.engine}
                </Badge>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-primary underline truncate"
                >
                  {item.title || item.url}
                </a>
              </div>
              <p className="text-xs text-muted-foreground break-all">
                {item.url}
              </p>
              {idx < items.length - 1 ? <Separator /> : null}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
