"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, Globe, Hash, Plus, Trash2 } from "lucide-react";

interface DomainData {
  domain: string;
  enabled: boolean;
  keywords: KeywordData[];
  loading: boolean;
  error?: string;
}

interface KeywordData {
  keyword: string;
  volume: number;
  difficulty?: number;
  selected: boolean;
  source: "ranked" | "expanded" | "manual";
}

interface KeywordSelectionScreenProps {
  domains: DomainData[];
  setDomains: React.Dispatch<React.SetStateAction<DomainData[]>>;
  manualKeywords: KeywordData[];
  setManualKeywords: React.Dispatch<React.SetStateAction<KeywordData[]>>;
  newDomainInput: string;
  setNewDomainInput: (value: string) => void;
  newKeywordInput: string;
  setNewKeywordInput: (value: string) => void;
  addMoreTab: "domains" | "keywords";
  setAddMoreTab: (tab: "domains" | "keywords") => void;
  onAddDomain: () => void;
  onRemoveDomain: (domain: string) => void;
  onAddCustomKeyword: () => void;
  onRemoveCustomKeyword: (keyword: string) => void;
  formatNumber: (num: number) => string;
  selectedCount: number;
  onBack: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function KeywordSelectionScreen({
  domains,
  setDomains,
  manualKeywords,
  setManualKeywords,
  newDomainInput,
  setNewDomainInput,
  newKeywordInput,
  setNewKeywordInput,
  addMoreTab,
  setAddMoreTab,
  onAddDomain,
  onRemoveDomain,
  onAddCustomKeyword,
  onRemoveCustomKeyword,
  formatNumber,
  selectedCount,
  onBack,
  onConfirm,
  isLoading = false,
}: KeywordSelectionScreenProps) {
  return (
    <>
      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-6 py-4 space-y-2 flex-shrink-0 border-b">
          {/* Add More Section with Tabs */}
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Add More</h4>
            <Tabs value={addMoreTab} onValueChange={(value) => setAddMoreTab(value as "domains" | "keywords")}>
              <TabsList className="w-fit rounded-none bg-transparent border-b border-border p-0 h-auto">
                <TabsTrigger
                  value="domains"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground"
                >
                  Domains
                </TabsTrigger>
                <TabsTrigger
                  value="keywords"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/20 data-[state=active]:text-primary text-muted-foreground"
                >
                  Keywords
                </TabsTrigger>
              </TabsList>

              <TabsContent value="domains" className="mt-2">
                <div className="flex gap-2">
                  <Input
                    value={newDomainInput}
                    onChange={(e) => setNewDomainInput(e.target.value)}
                    placeholder="Enter domain (e.g., shopify.com)"
                    className="flex-1"
                    onKeyDown={(e) => e.key === "Enter" && onAddDomain()}
                  />
                  <Button onClick={onAddDomain} variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Fetch Keywords
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="keywords" className="mt-2">
                <div className="flex gap-2">
                  <Input
                    value={newKeywordInput}
                    onChange={(e) => setNewKeywordInput(e.target.value)}
                    placeholder="Enter keyword (e.g., best seo tool)"
                    className="flex-1"
                    onKeyDown={(e) => e.key === "Enter" && onAddCustomKeyword()}
                  />
                  <Button onClick={onAddCustomKeyword} variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Keyword
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Unified Keywords Table */}
        <div className="flex-1 overflow-y-auto px-6 pt-4 pb-4">
          <div className="space-y-1">
            {/* Domain Keywords */}
            {domains.map((domainData) => (
              <div key={domainData.domain} className="space-y-3">
                {/* Domain Header Row */}
                <div className="flex items-center justify-between py-3 px-3 border-l-4 border-primary bg-muted/30">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={domainData.enabled}
                      onCheckedChange={(checked) =>
                        setDomains((prev) =>
                          prev.map((d) =>
                            d.domain === domainData.domain
                              ? { ...d, enabled: !!checked }
                              : d,
                          ),
                        )
                      }
                    />
                    <Globe className="w-4 h-4" />
                    <span className="font-medium">{domainData.domain}</span>
                    {domainData.loading && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {domainData.keywords.length} keywords
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveDomain(domainData.domain)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 h-6 w-6 p-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                {/* Domain Keywords */}
                {domainData.enabled &&
                  domainData.keywords
                    .sort((a, b) => b.volume - a.volume)
                    .map((keyword, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-2 px-3 ml-6 hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={keyword.selected}
                          onCheckedChange={(checked) =>
                            setDomains((prev) =>
                              prev.map((d) =>
                                d.domain === domainData.domain
                                  ? {
                                      ...d,
                                      keywords: d.keywords.map((k) =>
                                        k.keyword === keyword.keyword
                                          ? { ...k, selected: !!checked }
                                          : k,
                                      ),
                                    }
                                  : d,
                              ),
                            )
                          }
                        />
                        <Hash className="w-3 h-3 text-muted-foreground" />
                        <span className="text-sm">{keyword.keyword}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm text-muted-foreground">
                          {keyword.volume > 0 ? (
                            formatNumber(keyword.volume)
                          ) : (
                            <span className="text-xs">Unknown</span>
                          )}
                        </span>
                        {keyword.volume > 0 && (
                          <span className="text-xs text-muted-foreground/70 ml-1">
                            searches/mo
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ))}

            {/* Manual Keywords */}
            {manualKeywords
              .sort((a, b) => b.volume - a.volume)
              .map((keyword, idx) => (
              <div
                key={`manual-${idx}`}
                className="flex items-center justify-between py-2 px-3 hover:bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={keyword.selected}
                    onCheckedChange={(checked) =>
                      setManualKeywords((prev) =>
                        prev.map((k) =>
                          k.keyword === keyword.keyword
                            ? { ...k, selected: !!checked }
                            : k,
                        ),
                      )
                    }
                  />
                  <Hash className="w-3 h-3 text-muted-foreground" />
                  <span className="text-sm">{keyword.keyword}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-sm text-muted-foreground">
                      {keyword.volume > 0 ? (
                        formatNumber(keyword.volume)
                      ) : (
                        <span className="text-xs">Unknown</span>
                      )}
                    </span>
                    {keyword.volume > 0 && (
                      <span className="text-xs text-muted-foreground/70 ml-1">
                        searches/mo
                      </span>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveCustomKeyword(keyword.keyword)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 h-6 w-6 p-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className="border-t p-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <span className="font-medium">Selected Keywords</span>
            <span className="text-lg font-bold">{selectedCount}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-2 p-6 border-t flex-shrink-0">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onConfirm} disabled={isLoading || selectedCount === 0}>
          Create Project ({selectedCount} keywords)
        </Button>
      </div>
    </>
  );
}
