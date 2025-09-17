"use client";

import React, { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Activity, Loader2 } from "lucide-react";
import {
  SentimentEngineTable,
  EngineRow,
  EngineMood,
} from "../components/SentimentEngineTable";
import { ReviewSentimentPie } from "../components/ReviewSentimentPie";
import { ReviewStream } from "../components/ReviewStream";
import { SentimentCitations } from "../components/SentimentCitations";
import { VerifiedPill } from "../components/VerifiedPill";
import { normalizeCitationUrl } from "../utils";

const engineOrder: ("chatgpt" | "claude" | "gemini" | "perplexity")[] = [
  "chatgpt",
  "claude",
  "gemini",
  "perplexity",
];

type SentimentDoc = {
  engine: "chatgpt" | "claude" | "gemini" | "perplexity";
  summaryText?: string;
  sentimentLabel: "positive" | "neutral" | "negative";
  confidence: number;
  citations?: { title: string; url: string }[];
};

type ReviewDoc = {
  engine: string;
  items?: {
    review: string;
    classification: "positive" | "neutral" | "negative";
    confidence?: number;
    citations?: { title: string; url: string }[];
  }[];
  citations?: { title: string; url: string }[];
};

export default function SentimentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const user = useCurrentConvexUser();
  const brandSentimentApi = (api as any).brandSentiment;
  const data = useQuery(
    brandSentimentApi.getReport as any,
    user?._id && id ? { reportId: id as any, userId: user._id } : "skip",
  );
  const logs = useQuery(
    brandSentimentApi.getLogs as any,
    user?._id && id
      ? { reportId: id as any, userId: user._id, limit: 1 }
      : "skip",
  );

  const sentiments: SentimentDoc[] = useMemo(
    () => (Array.isArray(data?.sentiments) ? data!.sentiments : []),
    [data],
  );
  const reviews: ReviewDoc[] = useMemo(
    () => (Array.isArray(data?.reviews) ? data!.reviews : []),
    [data],
  );

  const reviewMoodForEngine = (engine: string): EngineMood => {
    const reviewEntry = reviews.find((r) => r.engine === engine);
    const items = reviewEntry?.items ?? [];
    if (!items.length) return "unknown";
    const tally = items.reduce(
      (acc, item) => {
        acc[item.classification] = (acc[item.classification] || 0) + 1;
        return acc;
      },
      { positive: 0, negative: 0, neutral: 0 } as Record<
        "positive" | "negative" | "neutral",
        number
      >,
    );
    if (tally.positive === tally.negative && tally.positive === tally.neutral)
      return "neutral";
    if (tally.positive >= tally.negative && tally.positive >= tally.neutral)
      return "positive";
    if (tally.negative >= tally.positive && tally.negative >= tally.neutral)
      return "negative";
    return "neutral";
  };

  const engineRows: EngineRow[] = useMemo(() => {
    return engineOrder
      .map((engine) => {
        const sentiment = sentiments.find((s) => s.engine === engine);
        if (!sentiment) return null;
        const reviewEntry = reviews.find((r) => r.engine === engine);
        return {
          engine,
          summaryText: sentiment.summaryText,
          sentimentLabel: sentiment.sentimentLabel,
          confidence: sentiment.confidence ?? 0,
          reviewMood: reviewMoodForEngine(engine),
          reviewCount: reviewEntry?.items?.length ?? 0,
        } satisfies EngineRow;
      })
      .filter(Boolean) as EngineRow[];
  }, [reviews, sentiments]);

  const flattenedReviews = useMemo(() => {
    const out: {
      id: string;
      engine: string;
      review: string;
      classification: "positive" | "neutral" | "negative";
      confidence?: number;
      citationUrl?: string;
    }[] = [];
    const seen = new Set<string>();
    reviews.forEach((rev) => {
      (rev.items ?? []).forEach((item, idx) => {
        const normalizedText = String(item.review || "")
          .trim()
          .replace(/\s+/g, " ")
          .toLowerCase();
        if (!normalizedText) return; // skip empty
        const key = `${rev.engine}:${normalizedText}`;
        if (seen.has(key)) return; // de-duplicate same review text within an engine
        seen.add(key);
        out.push({
          id: `${rev.engine}-${idx}`,
          engine: rev.engine,
          review: item.review,
          classification: item.classification,
          confidence: item.confidence,
          citationUrl: normalizeCitationUrl(
            item.citations?.[0]?.url || rev.citations?.[0]?.url,
          ),
        });
      });
    });
    return out;
  }, [reviews]);

  const pieData = useMemo(() => {
    const totals = flattenedReviews.reduce(
      (acc, item) => {
        acc[item.classification] = (acc[item.classification] || 0) + 1;
        return acc;
      },
      { positive: 0, neutral: 0, negative: 0 } as Record<
        "positive" | "neutral" | "negative",
        number
      >,
    );
    return ["positive", "neutral", "negative"].map((label) => ({
      label,
      value: totals[label as keyof typeof totals],
    }));
  }, [flattenedReviews]);

  const citations = useMemo(() => {
    const entries: {
      id: string;
      engine: string;
      title: string;
      url: string;
    }[] = [];
    const seen = new Set<string>();

    sentiments.forEach((sentiment) => {
      sentiment.citations?.forEach((citation, idx) => {
        const normalized = normalizeCitationUrl(citation.url);
        if (!normalized) return;
        const key = `${sentiment.engine}-${normalized}`;
        if (seen.has(key)) return;
        seen.add(key);
        entries.push({
          id: `${sentiment.engine}-sentiment-${idx}`,
          engine: sentiment.engine,
          title: citation.title,
          url: normalized,
        });
      });
    });

    reviews.forEach((review) => {
      review.citations?.forEach((citation, idx) => {
        const normalized = normalizeCitationUrl(citation.url);
        if (!normalized) return;
        const key = `${review.engine}-${normalized}`;
        if (seen.has(key)) return;
        seen.add(key);
        entries.push({
          id: `${review.engine}-review-${idx}`,
          engine: review.engine,
          title: citation.title,
          url: normalized,
        });
      });
    });

    return entries;
  }, [reviews, sentiments]);

  const status = data?.report?.status;
  const latestLog = Array.isArray(logs) && logs.length > 0 ? logs[0] : null;

  if (data === null) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
        <Button
          variant="ghost"
          size="sm"
          className="w-fit px-2"
          onClick={() => router.push("/dashboard/sentiment")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="rounded-lg border border-dashed border-border/60 bg-card/60 p-6 text-sm text-muted-foreground">
          We couldn’t find that sentiment report. It may have been deleted or
          belongs to a different account.
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Button
            variant="ghost"
            size="sm"
            className="w-fit px-2"
            onClick={() => router.push("/dashboard/sentiment")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">
              {data?.report?.brand || "Sentiment report"}
            </h1>
            {status ? (
              <Badge
                variant={
                  status === "completed"
                    ? "secondary"
                    : status === "failed"
                      ? "destructive"
                      : "outline"
                }
                className="capitalize"
              >
                {status}
              </Badge>
            ) : null}
          </div>
          {status === "completed" ? (
            <p className="text-sm text-muted-foreground">
              Completed 200-credit scan summarising AI opinions, customer reviews, and citations in real-time.
            </p>
          ) : null}
        </div>
      </div>

      {data && status !== "completed" ? (
        <div className="rounded-lg border border-dashed border-border/70 bg-card/60 p-4 flex items-start gap-3">
          <div className="mt-0.5">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              Processing sentiment scan…
            </p>
            <p className="text-xs text-muted-foreground">
              {latestLog
                ? `${new Date(latestLog.createdAt).toLocaleTimeString()} • ${latestLog.step}${latestLog.engine ? ` (${latestLog.engine})` : ""} — ${latestLog.message}`
                : "Awaiting first update from AI engines."}
            </p>
          </div>
        </div>
      ) : null}

      {data === undefined ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-stretch">
            <div className="w-full md:w-2/3">
              <SentimentEngineTable rows={engineRows} />
            </div>
            <div className="w-full md:w-1/3">
              <ReviewSentimentPie data={pieData} />
            </div>
          </div>

          <div className="w-full">
            <ReviewStream items={flattenedReviews} />
          </div>
          <SentimentCitations items={citations} />
        </>
      )}
    </div>
  );
}
