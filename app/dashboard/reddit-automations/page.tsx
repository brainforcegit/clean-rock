"use client";

import React, { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";

import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  useDeletePlaybook,
  usePreviewDiscovery,
  useRedditPlaybooks,
  useRerunDiscovery,
  useStartDiscovery,
  useRunDiscovery,
} from "@/logic/useRedditAutomations";
import AutomationCard from "./components/AutomationCard";

const MAX_CUSTOM_KEYWORDS = 10;

export default function RedditAutomationsLander() {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const userId = convexUser?._id as Id<"users"> | undefined;
  const playbooks = useRedditPlaybooks(userId);

  const previewDiscovery = usePreviewDiscovery();
  const startDiscovery = useStartDiscovery();
  const runDiscovery = useRunDiscovery();
  const rerunDiscovery = useRerunDiscovery();
  const deletePlaybook = useDeletePlaybook();
  const [domain, setDomain] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2>(1);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<PreviewResult | null>(null);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [businessSummary, setBusinessSummary] = useState("");
  const [customKeywords, setCustomKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [selectedKeywords, setSelectedKeywords] = useState<HighIntentKeyword[]>([]);
  const [isSubmitting, startTransition] = useTransition();

  const hasPlaybooks = (playbooks?.length ?? 0) > 0;

  const handleOpenModal = async () => {
    if (!domain.trim()) {
      toast.warning("Please enter a domain first.");
      return;
    }
    if (!userId) {
      toast.error("You need to be signed in to create an automation.");
      return;
    }

    setModalOpen(true);
    setActiveStep(1);
    setPreviewError(null);
    setPreviewData(null);
    setAdditionalInfo("");
    setCustomKeywords([]);
    setKeywordInput("");
    setSelectedKeywords([]);

    // Fast client-side metadata fetch for instant UX
    await fetchInitialMetadata(domain.trim());
  };

  const fetchInitialMetadata = async (rawDomain: string) => {
    try {
      setIsFetchingMetadata(true);
      const res = await fetch("/api/fetch-website-metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: rawDomain }),
      });
      const data = await res.json();
      const normalizedDomain = data.website || rawDomain;
      setPreviewData({
        domain: normalizedDomain,
        metadata: {
          title: data.name || undefined,
          description: data.description || undefined,
          image: data.logo || undefined,
          icon: undefined,
        },
        businessSummary: data.description || "",
        rankedKeywords: [],
        adsKeywordSuggestions: [],
        mergedKeywords: [],
        highIntentKeywords: [],
      });
      setBusinessSummary(data.description || "");
    } catch (e) {
      console.error(e);
      // Still allow continuation; server action will handle metadata later
      setPreviewData({
        domain: rawDomain,
        businessSummary: "",
        rankedKeywords: [],
        adsKeywordSuggestions: [],
        mergedKeywords: [],
        highIntentKeywords: [],
      });
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  const runPreview = async (rawDomain: string, extraInfo: string) => {
    if (!userId) return;
    setIsPreviewing(true);
    setPreviewError(null);
    try {
      const result = await previewDiscovery({ userId, domain: rawDomain, additionalInfo: extraInfo || undefined });
      setPreviewData(result);
      setBusinessSummary(result.businessSummary ?? "");
      setSelectedKeywords(result.highIntentKeywords ?? []);
    } catch (error) {
      console.error(error);
      setPreviewError(error instanceof Error ? error.message : "Failed to fetch domain details");
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleStepOneContinue = async () => {
    if (!previewData || !userId) return;
    // Move to step 2 immediately; compute preview in background and show step logs
    setPreviewError(null);
    setActiveStep(2);
    void runPreview(previewData.domain, additionalInfo);
  };

  const handleAddKeyword = () => {
    const value = keywordInput.trim();
    if (!value) return;
    if (selectedKeywords.find((item) => item.rewritten.toLowerCase() === value.toLowerCase())) {
      toast.info("Keyword already selected.");
      return;
    }
    if (customKeywords.length >= MAX_CUSTOM_KEYWORDS) {
      toast.warning(`You can add up to ${MAX_CUSTOM_KEYWORDS} custom keywords.`);
      return;
    }
    const newKeyword: HighIntentKeyword = { original: value, rewritten: value, volume: undefined };
    setSelectedKeywords((prev) => [...prev, newKeyword]);
    setCustomKeywords((prev) => [...prev, value]);
    setKeywordInput("");
  };

  const handleToggleKeyword = (keyword: HighIntentKeyword) => {
    setSelectedKeywords((prev) => {
      const exists = prev.find((item) => item.rewritten === keyword.rewritten);
      if (exists) {
        return prev.filter((item) => item.rewritten !== keyword.rewritten);
      }
      return [...prev, keyword];
    });
  };

  const handleStartDiscovery = () => {
    if (!previewData || !userId) return;
    if (selectedKeywords.length === 0) {
      toast.warning("Select at least one keyword to continue.");
      return;
    }

    startTransition(async () => {
      try {
        const response = await startDiscovery({
          userId,
          name: derivePlaybookName(previewData),
          domain: previewData.domain,
          businessSummary: businessSummary.trim() || undefined,
          businessMetadata: previewData.metadata,
          additionalNotes: additionalInfo.trim() || undefined,
          rankedKeywords: previewData.rankedKeywords ?? [],
          adsKeywordSuggestions: previewData.adsKeywordSuggestions ?? [],
          highIntentKeywords: selectedKeywords,
        });

        // Kick off discovery in background via action (network allowed)
        void runDiscovery({ playbookId: response.playbookId as any, userId });

        toast.success("Reddit automation created");
        setModalOpen(false);
        router.push(`/dashboard/reddit-automations/${response.playbookId}`);
      } catch (error) {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "Failed to start discovery");
      }
    });
  };

  const modalContent = useMemo(() => {
    if (!modalOpen) return null;
    if (previewError) {
      return (
        <div className="py-10 space-y-4">
          <p className="text-sm text-muted-foreground">{previewError}</p>
          <Button variant="outline" onClick={() => runPreview(domain.trim(), additionalInfo)}>
            Retry preview
          </Button>
        </div>
      );
    }

    if (isPreviewing && !previewData) {
      return (
        <div className="py-10 space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-12" />
          <Skeleton className="h-24" />
        </div>
      );
    }

    if (!previewData) return null;

    if (activeStep === 1) {
      return (
        <div className="space-y-6">
          {previewData.metadata?.image ? (
            <div className="w-1/2 mx-auto">
              <AspectRatio ratio={16 / 9}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewData.metadata.image}
                  alt="Open Graph image"
                  className="h-full w-full rounded-lg object-cover border"
                />
              </AspectRatio>
            </div>
          ) : null}

          <div>
            <Label htmlFor="siteName" className="text-xs text-muted-foreground">Site name</Label>
            <Input
              id="siteName"
              value={previewData.metadata?.title ?? ""}
              onChange={(e) =>
                setPreviewData((prev) =>
                  prev
                    ? {
                        ...prev,
                        metadata: { ...(prev.metadata ?? {}), title: e.target.value },
                      }
                    : prev,
                )
              }
              placeholder={previewData.domain}
              className="mt-1"
            />
            <Label htmlFor="siteDesc" className="text-xs text-muted-foreground mt-3 block">Description</Label>
            <Textarea
              id="siteDesc"
              value={previewData.metadata?.description ?? ""}
              onChange={(e) =>
                setPreviewData((prev) =>
                  prev
                    ? {
                        ...prev,
                        metadata: { ...(prev.metadata ?? {}), description: e.target.value },
                      }
                    : prev,
                )
              }
              placeholder="We couldn’t detect a meta description."
              className="mt-1 min-h-[80px]"
            />
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="businessSummary">Business summary</Label>
              <Textarea
                id="businessSummary"
                value={businessSummary}
                onChange={(e) => setBusinessSummary(e.target.value)}
                placeholder="Tell us about your product, ICP, tone, value props..."
                className="min-h-[120px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="additionalInfo">Additional context (optional)</Label>
              <Textarea
                id="additionalInfo"
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                placeholder="Any extra notes that help tailor outreach or filtering."
                className="min-h-[100px]"
              />
            </div>
            {(isFetchingMetadata || isPreviewing) && (
              <p className="text-xs text-muted-foreground">Prefilling details…</p>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {!previewData.highIntentKeywords?.length && isPreviewing ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Preparing keyword suggestions…</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Fetching ranked keywords</li>
              <li>• Expanding via Ads suggestions</li>
              <li>• Rewriting into high-intent angles</li>
            </ul>
            <div className="mt-2 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm font-medium">Suggestions</p>
                <p className="text-xs text-muted-foreground">Select the rows you want us to track.</p>
              </div>
              <p className="text-xs text-muted-foreground">{selectedKeywords.length} selected</p>
            </div>

            <div className="rounded-lg border overflow-y-auto max-h-[44vh] min-h-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead>Keyword</TableHead>
                    <TableHead className="w-32 text-right">Volume</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.highIntentKeywords?.map((item) => {
                    const checked = !!selectedKeywords.find((k) => k.rewritten === item.rewritten);
                    return (
                      <TableRow key={item.rewritten} onClick={() => handleToggleKeyword(item)} className="cursor-pointer">
                        <TableCell className="align-middle">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => handleToggleKeyword(item)}
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`Select ${item.rewritten}`}
                          />
                        </TableCell>
                        <TableCell className="text-sm">{item.rewritten}</TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">
                          {item.volume ? item.volume.toLocaleString() : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customKeyword">Add custom keyword</Label>
              <div className="flex gap-2">
                <Input
                  id="customKeyword"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  placeholder="e.g. best geogrid rank tracker"
                />
                <Button type="button" onClick={handleAddKeyword} variant="secondary">
                  Add
                </Button>
              </div>
              {!!customKeywords.length && (
                <p className="text-xs text-muted-foreground">Custom keywords added: {customKeywords.join(", ")}</p>
              )}
            </div>
          </>
        )}
      </div>
    );
  }, [
    activeStep,
    additionalInfo,
    businessSummary,
    customKeywords,
    domain,
    isFetchingMetadata,
    isPreviewing,
    keywordInput,
    modalOpen,
    previewData,
    previewError,
    previewDiscovery,
    selectedKeywords,
  ]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <header className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <Image src="/favicon.ico" alt="trackings.ai" width={40} height={40} className="rounded" />
          <h1 className="text-3xl font-semibold tracking-tight">Reddit Automations</h1>
        </div>
        <p className="max-w-2xl mx-auto text-sm sm:text-base text-muted-foreground">
          Identify Reddit conversations already ranking on Google for your niche. Enter a domain and we’ll surface high-intent keywords, matching threads, and AI-ready replies.
        </p>
      </header>

      <section className="max-w-3xl mx-auto w-full">
        <div className="rounded-2xl border border-dashed border-primary/60 bg-primary/10 px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-3 shadow-sm">
          <Input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="Enter a customer domain (e.g. localrank.so)"
            className="flex-1 h-11 text-base"
          />
          <Button size="lg" onClick={handleOpenModal} disabled={!domain.trim()} className="w-full sm:w-auto">
            Rank higher
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground text-center sm:text-left">
          We’ll fetch their site metadata, generate high-intent keywords, and hydrate Reddit threads automatically.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Automations</h2>
          {hasPlaybooks ? (
            <span className="text-xs text-muted-foreground">{playbooks.length} total</span>
          ) : null}
        </div>
        <div className="space-y-3">
          {playbooks === undefined ? (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-16 rounded-xl" />)
          ) : playbooks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-muted-foreground/40 py-10 text-center text-sm text-muted-foreground">
              No automations yet. Enter a domain above to get started.
            </div>
          ) : (
            playbooks.map(({ playbook, stats }) => (
              <AutomationCard
                key={playbook._id}
                automation={playbook}
                stats={stats}
                onSelect={() => router.push(`/dashboard/reddit-automations/${playbook._id}`)}
                onRerun={async () => {
                  try {
                    await rerunDiscovery({ playbookId: playbook._id, userId: playbook.userId });
                    toast.success("Discovery job triggered");
                  } catch (error) {
                    console.error(error);
                    toast.error(error instanceof Error ? error.message : "Failed to rerun discovery");
                  }
                }}
                onDelete={async () => {
                  try {
                    await deletePlaybook({ playbookId: playbook._id, userId: playbook.userId });
                    toast.success("Automation deleted");
                  } catch (error) {
                    console.error(error);
                    toast.error(error instanceof Error ? error.message : "Failed to delete automation");
                  }
                }}
              />
            ))
          )}
        </div>
      </section>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl w-[min(90vw,900px)] max-h-[90vh] p-0 overflow-hidden">
          <div className="flex h-full max-h-[90vh] flex-col">
            <DialogHeader className="px-6 pt-6">
              <DialogTitle>{activeStep === 1 ? "Review business details" : "Select high-intent keywords"}</DialogTitle>
              <DialogDescription>
                {activeStep === 1
                  ? "We pulled metadata from the domain. Adjust or add context so AI replies stay on-brand."
                  : "These are the keyword angles we’ll use to find Reddit conversations. Pick the ones to track."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="space-y-6 pb-6">{modalContent}</div>
            </div>

            <DialogFooter className="px-6 pb-6 flex flex-col justify-end gap-2 sm:flex-row sm:items-center">
              <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              {activeStep === 1 ? (
                <Button onClick={handleStepOneContinue} disabled={isPreviewing || !!previewError}>
                  Continue
                </Button>
              ) : (
                <Button onClick={handleStartDiscovery} disabled={isSubmitting || selectedKeywords.length === 0}>
                  {isSubmitting ? "Starting…" : "Start scan"}
                </Button>
              )}
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type PreviewResult = {
  domain: string;
  metadata?: {
    title?: string;
    description?: string;
    image?: string;
    icon?: string;
  };
  businessSummary?: string;
  rankedKeywords?: RankedKeyword[];
  adsKeywordSuggestions?: AdsKeyword[];
  mergedKeywords?: Array<{ keyword: string; volume?: number }>;
  highIntentKeywords: HighIntentKeyword[];
};

type RankedKeyword = {
  keyword: string;
  volume?: number;
  position?: number;
  landingUrl?: string;
};

type AdsKeyword = {
  keyword: string;
  volume?: number;
  competition?: string;
  cpc?: number;
};

type HighIntentKeyword = {
  original: string;
  rewritten: string;
  volume?: number;
};

function derivePlaybookName(preview: PreviewResult) {
  if (preview.metadata?.title) return `${preview.metadata.title} — Reddit`;
  try {
    const { hostname } = new URL(preview.domain);
    return `${hostname} — Reddit`;
  } catch {
    return `${preview.domain} — Reddit`;
  }
}
