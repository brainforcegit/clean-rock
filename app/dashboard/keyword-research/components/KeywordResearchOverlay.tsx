"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, ArrowUpRight, Clock } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface KeywordResearchOverlayProps {
  input: string;
  setInput: (value: string) => void;
  domain: string;
  setDomain: (value: string) => void;
  activeTab: string;
  setActiveTab: (value: string) => void;
  onResearch: () => void;
  onDiscoverDomain: () => void;
  isStarting: boolean;
  error: string | null;
  estimatedCredits: number;
  keywordCount: number;
  perKeywordCredits: number;
  recentKeywords?: string[][];
  recentDomains?: string[];
}

export default function KeywordResearchOverlay({
  input,
  setInput,
  domain,
  setDomain,
  activeTab,
  setActiveTab,
  onResearch,
  onDiscoverDomain,
  isStarting,
  error,
  estimatedCredits,
  keywordCount,
  perKeywordCredits,
  recentKeywords = [],
  recentDomains = [],
}: KeywordResearchOverlayProps) {
  const convexUser = useCurrentConvexUser();
  const isFreeTier = !convexUser?.subscriptionTier || convexUser.subscriptionTier === "free";
  const hasNoCredits = (convexUser?.currentCycleCreditsAvailable || 0) === 0;
  const shouldShowUpgrade = isFreeTier && hasNoCredits;
  const demoRows = [
    { k: "best local seo software", ai: 480, g: 1250, kd: 18, trend: [2, 3, 5, 7, 9, 8, 6, 4] },
    { k: "ai seo tools", ai: 920, g: 8450, kd: 62, trend: [1, 2, 2, 3, 5, 7, 10, 8] },
    { k: "content optimizer", ai: 260, g: 1600, kd: 48, trend: [1, 1, 2, 3, 3, 4, 4, 3] },
    { k: "local seo software", ai: 120, g: 3200, kd: 71, trend: [1, 1, 2, 3, 5, 6, 5, 4] },
    { k: "rank tracker tool", ai: 80, g: 5400, kd: 77, trend: [1, 1, 1, 2, 3, 3, 3, 2] },
    { k: "seo content briefs", ai: 140, g: 650, kd: 23, trend: [1, 2, 2, 3, 4, 4, 5, 4] },
  ];

  return (
    <div className="relative">
      {/* Blurred background content */}
      <Card className="p-4 sm:p-6 shadow-none border-0 relative overflow-hidden pointer-events-none select-none">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/80 z-20" />
        <div className="mb-3">
          <h2 className="text-lg font-semibold opacity-30">Results (preview)</h2>
          <p className="text-sm text-muted-foreground opacity-30">
            AI Traffic Volume and trend
          </p>
        </div>
        <div className="blur-[3px] opacity-80">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Keyword</TableHead>
                <TableHead className="text-center">AI Search Volume</TableHead>
                <TableHead className="text-center">Google Search Volume</TableHead>
                <TableHead className="text-center">Keyword Difficulty</TableHead>
                <TableHead className="text-right">Trend</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demoRows.map((r) => (
                <TableRow key={r.k}>
                  <TableCell className="font-medium">{r.k}</TableCell>
                  <TableCell className="text-center">{r.ai}</TableCell>
                  <TableCell className="text-center">{r.g}</TableCell>
                  <TableCell className="text-center">
                    <span className="px-2 py-0.5 text-xs rounded-md bg-secondary/30 text-foreground">{r.kd}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-end justify-end gap-1 h-8">
                      {r.trend.map((t, i, arr) => {
                        const max = Math.max(...arr);
                        const h = Math.max(2, Math.round((t / max) * 24));
                        return (
                          <span
                            key={i}
                            className="w-1.5 bg-primary/60 rounded-sm"
                            style={{ height: `${h}px` }}
                          />
                        );
                      })}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Centered overlay with search controls */}
      <div className="absolute inset-0 flex items-center justify-center z-30">
        <Card className="p-6 bg-background/95 backdrop-blur-sm border border-dashed border-primary shadow-lg max-w-2xl w-full mx-4">
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold mb-2">Start Your Keyword Research</h3>
              <p className="text-sm text-muted-foreground">
                Enter keywords or a domain to begin analyzing search volume and trends
              </p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="keywords">Keywords</TabsTrigger>
                <TabsTrigger value="domain">Domain</TabsTrigger>
              </TabsList>
              
              <TabsContent value="keywords" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="seed">Keywords</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      id="seed"
                      placeholder="Enter keywords, separated by commas"
                      className="flex-1 placeholder:opacity-40 border border-dashed border-primary shadow-md py-5"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onResearch();
                      }}
                      disabled={isStarting}
                    />
                    {shouldShowUpgrade ? (
                      <Link href="/dashboard/billing">
                        <Button
                          type="button"
                          variant="default"
                          className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                        >
                          <ArrowUpRight className="mr-2 h-4 w-4" />
                          Upgrade
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        type="button"
                        variant="default"
                        disabled={isStarting}
                        onClick={onResearch}
                      >
                        <Search className="mr-2 h-4 w-4" />
                        {isStarting ? "Starting…" : "Research"}
                      </Button>
                    )}
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}

                  {/* Recent keyword searches */}
                  {recentKeywords && recentKeywords.length > 0 && !input && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>Recent searches:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentKeywords.slice(0, 3).map((keywords, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="cursor-pointer hover:bg-primary/10"
                            onClick={() => setInput(keywords.join(", "))}
                          >
                            {keywords.slice(0, 2).join(", ")}
                            {keywords.length > 2 && ` +${keywords.length - 2}`}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {keywordCount > 0 ? (
                    <p className="text-sm font-medium text-muted-foreground/70">
                      {`${estimatedCredits} Credits (${perKeywordCredits} x ${keywordCount} keyword${keywordCount > 1 ? "s" : ""})`}
                    </p>
                  ) : (
                    <p className="font-medium text-sm text-muted-foreground/70">
                      {`${perKeywordCredits} Credits / keyword`}
                    </p>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="domain" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="domain">Domain</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      id="domain"
                      placeholder="Enter domain, e.g., example.com"
                      className="flex-1 placeholder:opacity-40 border border-dashed border-primary shadow-md py-5"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onDiscoverDomain();
                      }}
                      disabled={isStarting}
                    />
                    {shouldShowUpgrade ? (
                      <Link href="/dashboard/billing">
                        <Button
                          type="button"
                          variant="default"
                          className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                        >
                          <ArrowUpRight className="mr-2 h-4 w-4" />
                          Upgrade
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        type="button"
                        variant="default"
                        disabled={isStarting || !domain}
                        onClick={onDiscoverDomain}
                      >
                        <Search className="mr-2 h-4 w-4" />
                        {isStarting ? "Discovering…" : "Discover"}
                      </Button>
                    )}
                  </div>

                  {/* Recent domain searches */}
                  {recentDomains && recentDomains.length > 0 && !domain && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>Recent domains:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentDomains.slice(0, 3).map((domainItem, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="cursor-pointer hover:bg-primary/10"
                            onClick={() => setDomain(domainItem)}
                          >
                            {domainItem}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="font-medium text-sm text-muted-foreground/70">
                    Up to 10 keywords • up to {perKeywordCredits * 10} credits.
                    We only charge for keywords actually found.
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </Card>
      </div>
    </div>
  );
}
