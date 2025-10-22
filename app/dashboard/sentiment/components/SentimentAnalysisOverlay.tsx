"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Play, Loader2, ArrowUpRight } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SentimentAnalysisOverlayProps {
  brand: string;
  setBrand: (value: string) => void;
  onStart: () => void;
  isRunning: boolean;
}

export default function SentimentAnalysisOverlay({
  brand,
  setBrand,
  onStart,
  isRunning,
}: SentimentAnalysisOverlayProps) {
  const convexUser = useCurrentConvexUser();
  const isFreeTier = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";
  const hasNoCredits = (convexUser?.currentCycleCreditsAvailable || 0) === 0;
  const shouldShowUpgrade = isFreeTier && hasNoCredits;
  const demoRows = [
    { engine: "ChatGPT", sentiment: "Positive", confidence: "85%", reviews: "10 good", citations: "5" },
    { engine: "Claude", sentiment: "Neutral", confidence: "62%", reviews: "4 mixed", citations: "3" },
    { engine: "Gemini", sentiment: "Positive", confidence: "78%", reviews: "6 good", citations: "7" },
    { engine: "Perplexity", sentiment: "Negative", confidence: "55%", reviews: "5 bad", citations: "2" },
  ];

  return (
    <div className="relative">
      {/* Blurred background content */}
      <Card className="relative overflow-hidden border-0 shadow-none pointer-events-none select-none p-4 sm:p-6">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/90 z-20" />
        <div className="mb-4 relative z-10">
          <h2 className="text-lg font-semibold opacity-30">Sentiment results (preview)</h2>
          <p className="text-sm text-muted-foreground opacity-30">
            Engines, AI opinions, and citations will appear after your first scan
          </p>
        </div>
        <div className="blur-[3px] opacity-80 relative z-10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Engine</TableHead>
                <TableHead>Sentiment</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Reviews</TableHead>
                <TableHead>Citations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demoRows.map((row) => (
                <TableRow key={row.engine}>
                  <TableCell className="font-medium">{row.engine}</TableCell>
                  <TableCell>{row.sentiment}</TableCell>
                  <TableCell>{row.confidence}</TableCell>
                  <TableCell>{row.reviews}</TableCell>
                  <TableCell>{row.citations}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Centered overlay with search controls */}
      <div className="absolute inset-0 flex items-center justify-center z-30 p-4">
        <Card className="p-6 bg-background/95 backdrop-blur-sm border-2 border-dashed border-primary/60 shadow-xl max-w-xl w-full">
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold mb-2">Start Your Sentiment Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Enter a brand or product to analyze sentiment across multiple AI engines
              </p>
            </div>

            <div className="space-y-3">
              <Label
                htmlFor="brand"
                className="text-sm uppercase tracking-wide text-muted-foreground"
              >
                Brand or product to analyse
              </Label>
              <div className="flex flex-col sm:flex-row justify-center items-center gap-2">
                <Input
                  id="brand"
                  placeholder="e.g., trackings.ai"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onStart();
                  }}
                  disabled={isRunning}
                  className="flex-1 py-5"
                />
                {shouldShowUpgrade ? (
                  <Link href="/dashboard/billing">
                    <Button
                      className="sm:w-40 w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                    >
                      <ArrowUpRight className="h-4 w-4 mr-2" />
                      Upgrade
                    </Button>
                  </Link>
                ) : (
                  <Button
                    onClick={onStart}
                    disabled={!brand.trim() || isRunning}
                    className="sm:w-40 w-full"
                  >
                    {isRunning ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Running…
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <Play className="h-4 w-4" />
                        Deep Research
                      </span>
                    )}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground text-center">
                200 Credits per report.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
