"use client";

import type { ReactElement } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Smile,
  Frown,
  Meh,
} from "lucide-react";
import { VerifiedPill } from "./VerifiedPill";

const engineAssets: Record<string, { label: string; icon: string }> = {
  chatgpt: { label: "ChatGPT", icon: "/3.png" },
  claude: { label: "Claude", icon: "/1.png" },
  gemini: { label: "Gemini", icon: "/2.png" },
  perplexity: { label: "Perplexity", icon: "/perplexity.png" },
};

export type EngineMood = "positive" | "negative" | "neutral" | "unknown";

export interface EngineRow {
  engine: "chatgpt" | "claude" | "gemini" | "perplexity";
  sentimentLabel: "positive" | "neutral" | "negative";
  confidence: number;
  reviewMood: EngineMood;
  reviewCount: number;
}

const sentimentBadgeVariant: Record<
  string,
  "secondary" | "destructive" | "outline"
> = {
  positive: "secondary",
  negative: "destructive",
  neutral: "outline",
};

const sentimentTrendIcon: Record<string, ReactElement> = {
  positive: <TrendingUp className="h-4 w-4" />,
  negative: <TrendingDown className="h-4 w-4" />,
  neutral: <Minus className="h-4 w-4" />,
};

const reviewMoodIcon: Record<EngineMood, ReactElement> = {
  positive: <Smile className="h-4 w-4" />,
  negative: <Frown className="h-4 w-4" />,
  neutral: <Meh className="h-4 w-4" />,
  unknown: <Minus className="h-4 w-4" />,
};

const reviewMoodCopy: Record<EngineMood, string> = {
  positive: "Mostly positive",
  negative: "Mostly negative",
  neutral: "Mixed",
  unknown: "Not enough data",
};

const reviewMoodColor: Record<EngineMood, string> = {
  positive: "text-emerald-600",
  negative: "text-destructive",
  neutral: "text-muted-foreground",
  unknown: "text-muted-foreground",
};

interface SentimentEngineTableProps {
  rows: EngineRow[];
}

export function SentimentEngineTable({ rows }: SentimentEngineTableProps) {
  return (
    <Card className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div>
          <h2 className="text-lg font-semibold">Engine breakdown</h2>
          <p className="text-sm text-muted-foreground">
            How each AI assistant feels about the brand and how customers sound
            in the wild.
          </p>
        </div>
        <div>
          <VerifiedPill />
        </div>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="md:w-auto w-16">LLM</TableHead>
              <TableHead className="w-auto">Sentiment</TableHead>
              <TableHead className="pl-4 sm:pl-8 w-auto">
                User reviews
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const asset = engineAssets[row.engine];
              return (
                <TableRow key={row.engine}>
                  <TableCell>
                    <div className="flex items-center gap-3 md:w-auto w-16">
                      <Image
                        src={asset.icon}
                        alt={asset.label}
                        width={28}
                        height={28}
                        className="object-contain"
                        style={{
                          filter: row.engine !== 'gemini' ? 'invert(1) hue-rotate(180deg)' : 'none'
                        }}
                      />
                      <p className="hidden text-sm font-semibold md:block">
                        {asset.label}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={sentimentBadgeVariant[row.sentimentLabel]}
                        className="capitalize"
                      >
                        {row.sentimentLabel}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        {sentimentTrendIcon[row.sentimentLabel]}
                        AI opinion
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="pl-4 sm:pl-8">
                    <div
                      className={`flex items-center gap-2 text-sm ${reviewMoodColor[row.reviewMood]}`}
                    >
                      {reviewMoodIcon[row.reviewMood]}
                      <span>
                        {reviewMoodCopy[row.reviewMood]}
                        {row.reviewCount ? ` (${row.reviewCount})` : ""}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
