"use client";

import type { ReactElement } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Minus,
  Smile,
  Frown,
  Meh,
  Eye,
} from "lucide-react";
import { VerifiedPill } from "./VerifiedPill";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const engineAssets: Record<string, { label: string; icon: string }> = {
  chatgpt: { label: "ChatGPT", icon: "/3.png" },
  claude: { label: "Claude", icon: "/1.png" },
  gemini: { label: "Gemini", icon: "/2.png" },
  perplexity: { label: "Perplexity", icon: "/perplexity.png" },
};

export type EngineMood = "positive" | "negative" | "neutral" | "unknown";

export interface EngineRow {
  engine: "chatgpt" | "claude" | "gemini" | "perplexity";
  summaryText?: string;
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
          <h2 className="text-lg font-semibold">Sentiment breakdown</h2>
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
                <TableHead className="w-auto">LLM Opinion</TableHead>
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
                        className={`object-contain ${
                          row.engine !== "gemini" ? "dark:invert dark:hue-rotate-180" : ""
                        }`}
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
                      {row.summaryText ? (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              aria-label="View full LLM opinion"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[720px]">
                            <DialogHeader>
                              <DialogTitle>LLM Opinion — {engineAssets[row.engine].label}</DialogTitle>
                            </DialogHeader>
                            <div className="text-sm max-h-[65vh] overflow-auto pr-2">
                              <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                  h1: ({node, ...props}) => (
                                    <h1 className="text-xl font-semibold text-foreground mb-3" {...props} />
                                  ),
                                  h2: ({node, ...props}) => (
                                    <h2 className="text-lg font-semibold text-foreground mb-2" {...props} />
                                  ),
                                  h3: ({node, ...props}) => (
                                    <h3 className="text-base font-semibold text-foreground mb-2" {...props} />
                                  ),
                                  p: ({node, ...props}) => (
                                    <p className="mb-3 leading-relaxed text-foreground" {...props} />
                                  ),
                                  ul: ({node, ...props}) => (
                                    <ul className="list-disc pl-5 my-2 text-foreground" {...props} />
                                  ),
                                  ol: ({node, ...props}) => (
                                    <ol className="list-decimal pl-5 my-2 text-foreground" {...props} />
                                  ),
                                  li: ({node, ...props}) => <li className="my-1" {...props} />,
                                  a: ({node, ...props}) => (
                                    <a
                                      className="text-primary underline underline-offset-4"
                                      target="_blank"
                                      rel="noreferrer noopener"
                                      {...props}
                                    />
                                  ),
                                  code: ({ node, ...props }) => {
                                    const isInline = (props as any).inline as boolean | undefined
                                    return isInline ? (
                                      <code
                                        className="px-1.5 py-0.5 rounded border border-border bg-muted text-foreground"
                                        {...props}
                                      />
                                    ) : (
                                      <code
                                        className="block px-3 py-2 rounded border border-border bg-muted text-foreground text-xs overflow-auto"
                                        {...props}
                                      />
                                    )
                                  },
                                  blockquote: ({node, ...props}) => (
                                    <blockquote className="border-l-2 border-border pl-3 my-2 text-muted-foreground" {...props} />
                                  ),
                                  hr: ({node, ...props}) => <hr className="my-4 border-border" {...props} />,
                                }}
                              >
                                {row.summaryText}
                              </ReactMarkdown>
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : null}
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
