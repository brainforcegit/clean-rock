"use client";

import React from "react";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Loader2 } from "lucide-react";
import KeywordResultsTable from "./components/KeywordResultsTable";
import KeywordHistory from "./components/KeywordHistory";
import KeywordResearchOverlay from "./components/KeywordResearchOverlay";
import { useKeywordResearch } from "@/hooks/useKeywordResearch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function KeywordResearchPage() {
  const {
    input,
    setInput,
    sessionsLoading,
    resultsLoading,
    isStarting,
    error,
    results,
    research,
    discoverDomain,
    history,
    selectSession,
    clearHistory,
    selectedSession,
    clearSelection,
    exploreRelated,
    isExploring,
    loadMoreDomain,
    isLoadingMore,
    editSessionKeywords,
    isEditingKeywords,
  } = useKeywordResearch();
  const [activeTab, setActiveTab] = React.useState<string>("keywords");
  const [domain, setDomain] = React.useState<string>("");
  const [showCreate, setShowCreate] = React.useState<boolean>(true);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editText, setEditText] = React.useState("");
  const perKeywordCredits = 10; // UI indicator only; server enforces real deduction
  const keywordCount = input
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean).length;
  const estimatedCredits = keywordCount * perKeywordCredits;

  React.useEffect(() => {
    // If a session is selected, show details view; otherwise show create view
    setShowCreate(!selectedSession);
    if (selectedSession) {
      setEditText((selectedSession.keywords || []).join("\n"));
    }
  }, [selectedSession]);
  const mappedResults = React.useMemo(
    () =>
      Array.isArray(results)
        ? results.map((r: any) => ({
            keyword: r.keyword,
            volume: r.searchVolume ?? null,
            monthly: r.aiMonthly,
            googleVolume: r.googleVolume ?? null,
            googleDifficulty: (r as any).googleDifficulty ?? null,
            rankedPosition: (r as any).rankedPosition ?? null,
            rankedUrl: (r as any).rankedUrl ?? null,
          }))
        : [],
    [results],
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8">
      <div className="text-center">
        <div className="flex items-center justify-center gap-3">
          <Image
            src="/favicon.ico"
            alt="trackings.ai"
            width={48}
            height={48}
            className="rounded-sm"
          />
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Keyword Research
          </h1>
        </div>
        {/* Removed tagline per request */}
      </div>

      <div className={`grid grid-cols-1 gap-6 ${(history && history.length > 0) ? 'lg:grid-cols-[minmax(0,1fr)_320px]' : 'lg:grid-cols-1'}`}>
        <div className="max-w-3xl w-full mx-auto lg:mx-0 lg:max-w-none">
          {showCreate ? (
            <KeywordResearchOverlay
              input={input}
              setInput={setInput}
              domain={domain}
              setDomain={setDomain}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onResearch={research}
              onDiscoverDomain={async () => {
                await discoverDomain(domain, 10);
                setDomain("");
              }}
              isStarting={isStarting}
              error={error}
              estimatedCredits={estimatedCredits}
              keywordCount={keywordCount}
              perKeywordCredits={perKeywordCredits}
            />
          ) : (
            <div className="flex items-center justify-between gap-x-10 py-5">
              <div className="flex items-center gap-3 min-w-0">
                <Badge
                  variant={
                    selectedSession?.status === "completed"
                      ? "secondary"
                      : selectedSession?.status === "failed"
                        ? "destructive"
                        : "default"
                  }
                >
                  {selectedSession?.status
                    ? selectedSession.status.charAt(0).toUpperCase() +
                      selectedSession.status.slice(1)
                    : "Session"}
                </Badge>
                {selectedSession && (
                  <p className="text-sm text-muted-foreground truncate whitespace-nowrap max-w-[60vw]">
                    {(selectedSession as any).mode === "domain" &&
                    (selectedSession as any).seedDomain
                      ? (selectedSession as any).seedDomain
                      : selectedSession.keywords.join(", ")}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4 pl-4">
                {(selectedSession as any)?.mode === "domain" ? null : (
                  <Dialog open={editOpen} onOpenChange={setEditOpen}>
                    <DialogTrigger asChild>
                      <Button variant="secondary" size="sm">
                        Edit Keywords
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-lg">
                      <DialogHeader>
                        <DialogTitle>Edit Session Keywords</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          One keyword per line. Max 20 keywords. Added keywords
                          will be scanned; removed ones will be deleted from
                          this session.
                        </p>
                        <Textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          rows={10}
                        />
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setEditOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={async () => {
                            const list = editText
                              .split(/\n|\r|,/)
                              .map((s) => s.trim())
                              .filter(Boolean);
                            const unique = Array.from(new Set(list)).slice(
                              0,
                              20,
                            );
                            await editSessionKeywords(unique);
                            setEditOpen(false);
                          }}
                          disabled={isEditingKeywords}
                        >
                          {isEditingKeywords ? (
                            <span className="inline-flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Saving…
                            </span>
                          ) : (
                            "Save & Sync"
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    clearSelection();
                    setShowCreate(true);
                  }}
                >
                  Run Another Scan
                </Button>
              </div>
            </div>
          )}

          {!showCreate && selectedSession?.status === "failed" && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {selectedSession.errorMessage ||
                  "The keyword research session failed. Please try again."}
                <br />
                <span className="text-muted-foreground">
                  No credits were deducted.
                </span>
                <br />
                <button
                  type="button"
                  className="underline text-primary"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      const selectors = [
                        'charla-widget .widget',
                        'charla-icon',
                        'charla-widget',
                        '.charla-launcher',
                        '[class*="widget"]'
                      ];

                      for (const selector of selectors) {
                        const element = document.querySelector(selector) as HTMLElement;
                        if (element) {
                          element.click();
                          return;
                        }
                      }
                    }
                  }}
                >
                  Need help? Contact support
                </button>
              </AlertDescription>
            </Alert>
          )}


          <KeywordResultsTable
            results={mappedResults}
            isDomainMode={(selectedSession as any)?.mode === "domain"}
            loading={
              resultsLoading ||
              selectedSession?.status === "running" ||
              selectedSession?.status === "pending"
            }
            statusText={
              selectedSession?.status === "failed"
                ? "Failed"
                : selectedSession?.status === "running"
                  ? "Running…"
                  : selectedSession?.status === "pending"
                    ? "Queued…"
                    : null
            }
            onExploreRelated={
              selectedSession?.mode === "domain" ? undefined : exploreRelated
            }
            exploreLoading={
              selectedSession?.mode === "domain" ? false : isExploring
            }
            onLoadMore={
              (selectedSession as any)?.mode === "domain" &&
              typeof (selectedSession as any)?.rankedTotalCount === "number" &&
              selectedSession!.keywords.length <
                (selectedSession as any).rankedTotalCount
                ? loadMoreDomain
                : undefined
            }
            loadMoreLoading={
              (selectedSession as any)?.mode === "domain"
                ? isLoadingMore
                : false
            }
          />
        </div>

        {/* Only show history panel when there are sessions */}
        {(history && history.length > 0) && (
          <div className="lg:sticky lg:top-4 h-fit">
            <KeywordHistory
              sessions={history}
              onSelect={selectSession}
              onClear={clearHistory}
              loading={sessionsLoading}
              selectedId={selectedSession?._id as any}
            />
          </div>
        )}
      </div>
    </div>
  );
}
