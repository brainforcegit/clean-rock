"use client";

import { useRouter } from "next/navigation";
import { Sparkles, Loader2, Play, ArrowUpRight, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSentiment } from "@/hooks/useSentiment";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { SentimentHistoryList } from "./components/SentimentHistoryList";
import SentimentAnalysisOverlay from "./components/SentimentAnalysisOverlay";
import Image from "next/image";
import Link from "next/link";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function SentimentPage() {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const { brand, setBrand, isRunning, start, history, historyLoading } =
    useSentiment();
  
  const isFreeTier = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";
  const hasNoCredits = (convexUser?.currentCycleCreditsAvailable || 0) === 0;
  const shouldShowUpgrade = isFreeTier && hasNoCredits;

  const handleStart = async () => {
    const res = await start();
    if (res?.ok && res.reportId) {
      router.push(`/dashboard/sentiment/${res.reportId}`);
    }
  };

  const handleSelect = (id: string) => {
    router.push(`/dashboard/sentiment/${id}`);
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs uppercase tracking-wide">
              AI brand sentiment
            </span>
          </div>
          <div className="flex flex-row justify-start items-center gap-2">
            <Image
              src="/favicon.ico"
              alt="trackings.ai"
              width={48}
              height={48}
              className="rounded-sm"
            />{" "}
            <h1 className="text-2xl sm:text-3xl font-bold">
              Sentiment Analysis
            </h1>
          </div>
          <p className="max-w-2xl text-sm sm:text-base text-muted-foreground">
            Launch deep-dive reports across ChatGPT, Claude, Gemini, and
            Perplexity.
          </p>
        </div>
      </header>

      {/* Show overlay when no history exists, otherwise show regular form */}
      {(!history || history.length === 0) && !historyLoading ? (
        <SentimentAnalysisOverlay
          brand={brand}
          setBrand={setBrand}
          onStart={handleStart}
          isRunning={isRunning}
        />
      ) : (
        <Card className="p-4 sm:p-6 border border-dashed border-primary/40 bg-card/60">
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
                  if (e.key === "Enter") handleStart();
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
                  onClick={handleStart}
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
            <div className="flex items-center gap-1.5">
              <p className="text-xs text-muted-foreground">
                200 Credits per report
              </p>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">
                      Each report analyzes your brand across 4 AI engines (ChatGPT, Claude, Gemini, Perplexity) and includes sentiment summaries, confidence scores, and user review classifications.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </Card>
      )}

<SentimentHistoryList
        items={history || []}
        loading={historyLoading}
        onSelect={handleSelect}
      />
    </div>
  );
}
