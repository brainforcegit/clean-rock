"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, Globe, Hash, Plus, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useCreateRedditProject } from "../logic/useRedditAutomations";

interface MultiStepScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDomains: string[];
  initialKeywords: string[];
  inputType: "domains" | "keywords";
  onProjectCreated: () => void;
}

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

type Step = "config" | "loading" | "keywords";

interface LoadingStep {
  id: string;
  title: string;
  description: string;
  status: "pending" | "loading" | "completed" | "error";
}

export default function MultiStepScanModal({
  isOpen,
  onClose,
  initialDomains,
  initialKeywords,
  inputType,
  onProjectCreated,
}: MultiStepScanModalProps) {
  const [currentStep, setCurrentStep] = useState<Step>("config");
  const [projectName, setProjectName] = useState("");
  const [testMode, setTestMode] = useState(false);
  const [domains, setDomains] = useState<DomainData[]>([]);
  const [manualKeywords, setManualKeywords] = useState<KeywordData[]>([]);
  const [newDomainInput, setNewDomainInput] = useState("");
  const [newKeywordInput, setNewKeywordInput] = useState("");
  const [addMoreTab, setAddMoreTab] = useState("domains");
  const [loadingSteps, setLoadingSteps] = useState<LoadingStep[]>([]);

  const convexUser = useCurrentConvexUser();
  const createProject = useCreateRedditProject();

  // Initialize data based on input type
  useEffect(() => {
    if (!isOpen) return;

    if (inputType === "domains") {
      setDomains(
        initialDomains.map((domain) => ({
          domain,
          enabled: true,
          keywords: [],
          loading: false,
        })),
      );
      setManualKeywords([]);
    } else {
      setDomains([]);
      setManualKeywords(
        initialKeywords.map((keyword) => ({
          keyword,
          volume: 0,
          selected: true,
          source: "manual",
        })),
      );
    }
  }, [isOpen, inputType, initialDomains, initialKeywords]);

  // Get real user credits
  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;
  const CREDITS_PER_DOMAIN = 200;
  const enabledDomains = domains.filter((d) => d.enabled);
  const creditsRequired = testMode
    ? 0
    : enabledDomains.length * CREDITS_PER_DOMAIN;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const initializeLoadingSteps = () => {
    const steps: LoadingStep[] = [
      {
        id: "credit_charge",
        title: "Processing Payment",
        description: `Charging ${formatNumber(creditsRequired)} credits`,
        status: "pending",
      },
    ];

    // Add unified steps
    if (enabledDomains.length > 0) {
      steps.push(
        {
          id: "analyze_domains",
          title: "Analyzing Domains",
          description: "Fetching homepages and extracting business context",
          status: "pending",
        },
        {
          id: "find_ranked_keywords",
          title: "Finding Ranked Keywords",
          description: "Discovering keywords your domains already rank for",
          status: "pending",
        },
        {
          id: "expand_keywords",
          title: "Expanding Keywords",
          description: "Finding related high-intent keyword variations",
          status: "pending",
        },
      );
    }

    // Add manual keyword expansion if present
    if (manualKeywords.length > 0) {
      steps.push({
        id: "expand_manual",
        title: "Expanding Manual Keywords",
        description: "Finding related keyword variations",
        status: "pending",
      });
    }

    steps.push({
      id: "finalize",
      title: "Preparing Results",
      description: "Organizing and ranking discovered keywords",
      status: "pending",
    });

    setLoadingSteps(steps);
  };

  const updateStepDescription = (stepId: string, description: string) => {
    setLoadingSteps((prev) =>
      prev.map((step) =>
        step.id === stepId ? { ...step, description } : step,
      ),
    );
  };

  const simulateKeywordFetching = async () => {
    initializeLoadingSteps();
    setCurrentStep("loading");

    // Simulate credit charging
    await updateStepStatus("credit_charge", "loading");
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await updateStepStatus("credit_charge", "completed");

    // Simulate domain analysis
    if (enabledDomains.length > 0) {
      await updateStepStatus("analyze_domains", "loading");

      for (const domain of enabledDomains) {
        await updateStepDescription(
          "analyze_domains",
          `Analyzing ${domain.domain} - fetching homepage and extracting business context`,
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      await updateStepStatus("analyze_domains", "completed");

      // Simulate ranked keywords discovery
      await updateStepStatus("find_ranked_keywords", "loading");

      for (const domain of enabledDomains) {
        await updateStepDescription(
          "find_ranked_keywords",
          `Finding ranked keywords for ${domain.domain}`,
        );
        await new Promise((resolve) => setTimeout(resolve, 2500));

        const rankedKeywords: KeywordData[] = [
          {
            keyword: `best ${domain.domain.split(".")[0]} tool`,
            volume: 2400,
            selected: true,
            source: "ranked",
          },
          {
            keyword: `${domain.domain.split(".")[0]} alternative`,
            volume: 1800,
            selected: true,
            source: "ranked",
          },
          {
            keyword: `${domain.domain.split(".")[0]} review`,
            volume: 3200,
            selected: true,
            source: "ranked",
          },
        ];
        setDomains((prev) =>
          prev.map((d) =>
            d.domain === domain.domain ? { ...d, keywords: rankedKeywords } : d,
          ),
        );
      }
      await updateStepStatus("find_ranked_keywords", "completed");

      // Simulate keyword expansion
      await updateStepStatus("expand_keywords", "loading");

      for (const domain of enabledDomains) {
        await updateStepDescription(
          "expand_keywords",
          `Expanding keywords for ${domain.domain} - finding high-intent variations`,
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));

        const expandedKeywords: KeywordData[] = [
          {
            keyword: `top ${domain.domain.split(".")[0]} software`,
            volume: 1600,
            selected: false,
            source: "expanded",
          },
          {
            keyword: `${domain.domain.split(".")[0]} vs competitors`,
            volume: 900,
            selected: false,
            source: "expanded",
          },
          {
            keyword: `how to use ${domain.domain.split(".")[0]}`,
            volume: 1200,
            selected: false,
            source: "expanded",
          },
        ];
        setDomains((prev) =>
          prev.map((d) =>
            d.domain === domain.domain
              ? { ...d, keywords: [...d.keywords, ...expandedKeywords] }
              : d,
          ),
        );
      }
      await updateStepStatus("expand_keywords", "completed");
    }

    // Process manual keywords (simulate keywords-for-keywords expansion)
    if (manualKeywords.length > 0) {
      await updateStepStatus("expand_manual", "loading");
      await updateStepDescription(
        "expand_manual",
        "Expanding manual keywords - finding related variations",
      );
      await new Promise((resolve) => setTimeout(resolve, 2500));

      // Add expanded variations for manual keywords
      const expandedManual: KeywordData[] = [];
      manualKeywords.forEach((kw) => {
        // Keep original keyword
        expandedManual.push({
          ...kw,
          volume: Math.floor(Math.random() * 5000) + 500,
        });

        // Add related keywords
        expandedManual.push(
          {
            keyword: `best ${kw.keyword}`,
            volume: Math.floor(Math.random() * 3000) + 300,
            selected: false,
            source: "expanded",
          },
          {
            keyword: `${kw.keyword} tool`,
            volume: Math.floor(Math.random() * 2000) + 200,
            selected: false,
            source: "expanded",
          },
          {
            keyword: `${kw.keyword} software`,
            volume: Math.floor(Math.random() * 1500) + 150,
            selected: false,
            source: "expanded",
          },
        );
      });

      setManualKeywords(expandedManual);
      await updateStepStatus("expand_manual", "completed");
    }

    // Finalize
    await updateStepStatus("finalize", "loading");
    await updateStepDescription(
      "finalize",
      "Organizing and ranking discovered keywords",
    );
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await updateStepStatus("finalize", "completed");

    // Move to keyword selection
    setTimeout(() => {
      setCurrentStep("keywords");
    }, 500);
  };

  const updateStepStatus = async (
    stepId: string,
    status: LoadingStep["status"],
  ) => {
    setLoadingSteps((prev) =>
      prev.map((step) => (step.id === stepId ? { ...step, status } : step)),
    );
  };

  const handleInitialConfirm = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    // Check credits before proceeding
    if (!testMode && creditsRequired > availableCredits) {
      toast.error(
        `Insufficient credits. Required: ${formatNumber(creditsRequired)}, Available: ${formatNumber(availableCredits)}`,
      );
      return;
    }

    // Start keyword fetching process
    await simulateKeywordFetching();
  };

  const handleAddDomain = async () => {
    if (!newDomainInput.trim()) {
      toast.error("Please enter a domain");
      return;
    }

    const domain = newDomainInput.trim().toLowerCase();
    if (domains.some((d) => d.domain === domain)) {
      toast.error("Domain already added");
      return;
    }

    setDomains((prev) => [
      ...prev,
      {
        domain,
        enabled: true,
        keywords: [],
        loading: true,
      },
    ]);
    setNewDomainInput("");

    // Simulate fetching keywords for new domain
    setTimeout(() => {
      const mockKeywords: KeywordData[] = [
        {
          keyword: `best ${domain.split(".")[0]} tool`,
          volume: 1500,
          selected: true,
          source: "ranked",
        },
        {
          keyword: `${domain.split(".")[0]} pricing`,
          volume: 800,
          selected: false,
          source: "expanded",
        },
      ];
      setDomains((prev) =>
        prev.map((d) =>
          d.domain === domain
            ? { ...d, keywords: mockKeywords, loading: false }
            : d,
        ),
      );
    }, 2000);
  };

  const handleRemoveDomain = (domainToRemove: string) => {
    setDomains((prev) => prev.filter((d) => d.domain !== domainToRemove));
  };

  const handleAddCustomKeyword = () => {
    if (!newKeywordInput.trim()) {
      toast.error("Please enter a keyword");
      return;
    }

    const keyword = newKeywordInput.trim().toLowerCase();

    // Check if keyword already exists
    const existsInManual = manualKeywords.some(
      (k) => k.keyword.toLowerCase() === keyword,
    );
    const existsInDomains = domains.some((d) =>
      d.keywords.some((k) => k.keyword.toLowerCase() === keyword),
    );

    if (existsInManual || existsInDomains) {
      toast.error("Keyword already added");
      return;
    }

    const newKeyword: KeywordData = {
      keyword: newKeywordInput.trim(),
      volume: 0, // Will be populated if we expand it
      selected: true,
      source: "manual",
    };

    setManualKeywords((prev) => [...prev, newKeyword]);
    setNewKeywordInput("");
    toast.success("Keyword added successfully");
  };

  const handleRemoveCustomKeyword = (keywordToRemove: string) => {
    setManualKeywords((prev) =>
      prev.filter((k) => k.keyword !== keywordToRemove),
    );
  };

  const handleFinalConfirm = async () => {
    const selectedKeywords = [
      ...domains.flatMap((d) =>
        d.enabled
          ? d.keywords.filter((k) => k.selected).map((k) => k.keyword)
          : [],
      ),
      ...manualKeywords.filter((k) => k.selected).map((k) => k.keyword),
    ];

    if (selectedKeywords.length === 0) {
      toast.error("Please select at least one keyword");
      return;
    }

    try {
      const projectId = await createProject({
        userId: convexUser!._id,
        name: projectName.trim(),
        keywordSource:
          inputType === "domains" ? "domain_extraction" : "manual_entry",
        domains:
          inputType === "domains"
            ? enabledDomains.map((d) => d.domain)
            : undefined,
        keywords: selectedKeywords,
        testMode,
      });

      toast.success(`Project "${projectName.trim()}" created successfully!`);
      onProjectCreated();
      onClose();
    } catch (error) {
      console.error("Failed to create project:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create project",
      );
    }
  };

  const getAllSelectedKeywords = () => {
    return [
      ...domains.flatMap((d) =>
        d.enabled ? d.keywords.filter((k) => k.selected) : [],
      ),
      ...manualKeywords.filter((k) => k.selected),
    ];
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-[700px] h-[70vh] bg-background border border-border rounded-lg shadow-lg overflow-hidden flex flex-col">
        {currentStep === "config" && (
          <>
            {/* Header */}
            <div className="flex items-center justify-between gap-x-10 p-6 border-b">
              <div>
                <h2 className="text-lg font-semibold">Configure Scan</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Set up your Reddit automation project
                </p>
              </div>
              <div className="flex items-center gap-5">
                <span
                  className={`text-sm font-medium whitespace-nowrap ${testMode ? "text-orange-500" : ""}`}
                >
                  ✨ Test Mode
                </span>
                <Switch
                  checked={testMode}
                  onCheckedChange={setTestMode}
                  className={`scale-150 ${testMode ? "data-[state=checked]:bg-orange-400" : ""}`}
                />
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4 max-h-[calc(90vh-200px)] overflow-y-auto">
              {testMode && (
                <div className="p-2 bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 rounded-md">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800 text-xs"
                    >
                      ✨ Test Mode
                    </Badge>
                    <span className="text-sm text-orange-600 dark:text-orange-400">
                      Uses sample data - no credits will be used
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm mb-2">Project Name</h4>
                  <Input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Enter project name..."
                    className="w-full"
                  />
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-2">
                    {inputType === "domains"
                      ? "Domains to Analyze"
                      : "Keywords to Expand"}
                  </h4>
                  <div className="h-[120px] border rounded-md bg-muted/30 overflow-y-auto p-3 space-y-1">
                    {inputType === "domains"
                      ? initialDomains.map((domain, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 text-sm text-muted-foreground"
                          >
                            <Globe className="h-3 w-3 flex-shrink-0" />
                            {domain}
                          </div>
                        ))
                      : initialKeywords.map((keyword, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 text-sm text-muted-foreground"
                          >
                            <Hash className="h-3 w-3 flex-shrink-0" />
                            {keyword}
                          </div>
                        ))}
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Credits Required</h4>
                    <p className="text-sm text-muted-foreground">
                      {inputType === "domains"
                        ? "200 credits per domain"
                        : "Keywords use manual entry (no processing cost)"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-2xl font-bold ${!testMode && creditsRequired > availableCredits ? "text-red-500" : ""}`}
                    >
                      {formatNumber(creditsRequired)}
                    </span>
                    <p
                      className={`text-sm ${!testMode && creditsRequired > availableCredits ? "text-red-500" : "text-muted-foreground"}`}
                    >
                      Available: {formatNumber(availableCredits)}
                      {!testMode && creditsRequired > availableCredits && (
                        <span className="block text-red-500 text-xs mt-1">
                          Insufficient credits
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 p-6 border-t">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleInitialConfirm}
                disabled={
                  !projectName.trim() ||
                  (!testMode && creditsRequired > availableCredits)
                }
              >
                Confirm & Start Analysis
              </Button>
            </div>
          </>
        )}

        {/*{true && (*/}
        {currentStep === "loading" && (
          <div className="p-8">
            <div className="text-center mb-8">
              <h2 className="text-xl font-semibold mb-2">
                Analyzing Your Input
              </h2>
              <p className="text-muted-foreground">
                We're discovering keywords and preparing your Reddit automation
              </p>
            </div>

            <div className="relative max-h-[65vh] overflow-y-auto">
              {loadingSteps.map((step, index) => (
                <div key={step.id} className="relative flex items-center">
                  {/* Vertical Line */}
                  {index < loadingSteps.length - 1 && (
                    <div
                      className={`absolute left-6 top-12 w-0.5 h-16 ${
                        step.status === "completed"
                          ? "bg-primary"
                          : "bg-muted-foreground/20"
                      }`}
                    />
                  )}

                  {/* Step Content */}
                  <div className="flex items-center gap-4 w-full py-4">
                    {/* Step Circle */}
                    <div className="flex-shrink-0 relative z-10">
                      {step.status === "pending" && (
                        <div className="w-12 h-12 border-2 border-muted-foreground/30 rounded-full bg-background flex items-center justify-center">
                          <span className="text-sm font-medium text-muted-foreground">
                            {index + 1}
                          </span>
                        </div>
                      )}
                      {step.status === "loading" && (
                        <div className="w-12 h-12 border-2 border-primary rounded-full bg-background flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        </div>
                      )}
                      {step.status === "completed" && (
                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                          <Check className="w-6 h-6 text-primary-foreground" />
                        </div>
                      )}
                      {step.status === "error" && (
                        <div className="w-12 h-12 bg-destructive rounded-full flex items-center justify-center">
                          <span className="text-destructive-foreground text-lg">
                            ×
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Step Details */}
                    <div className="flex-1">
                      <h4
                        className={`font-medium ${
                          step.status === "loading"
                            ? "text-primary"
                            : step.status === "completed"
                              ? "text-primary"
                              : "text-muted-foreground"
                        }`}
                      >
                        {step.title}
                      </h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentStep === "keywords" && (
          <>
            {/* Header */}
            <div className="p-6 border-b flex-shrink-0">
              <h2 className="text-lg font-semibold">Select Keywords</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Choose which keywords to track for Reddit conversations
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-6 space-y-4 flex-shrink-0 border-b">
                {/* Add More Section with Tabs */}
                <div className="space-y-3">
                  <h4 className="font-medium">Add More</h4>
                  <Tabs value={addMoreTab} onValueChange={setAddMoreTab}>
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

                    <TabsContent value="domains" className="mt-3">
                      <div className="flex gap-2">
                        <Input
                          value={newDomainInput}
                          onChange={(e) => setNewDomainInput(e.target.value)}
                          placeholder="Enter domain (e.g., shopify.com)"
                          className="flex-1"
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleAddDomain()
                          }
                        />
                        <Button onClick={handleAddDomain} variant="outline">
                          <Plus className="w-4 h-4 mr-2" />
                          Fetch Keywords
                        </Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="keywords" className="mt-3">
                      <div className="flex gap-2">
                        <Input
                          value={newKeywordInput}
                          onChange={(e) => setNewKeywordInput(e.target.value)}
                          placeholder="Enter keyword (e.g., best seo tool)"
                          className="flex-1"
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleAddCustomKeyword()
                          }
                        />
                        <Button
                          onClick={handleAddCustomKeyword}
                          variant="outline"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add Keyword
                        </Button>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>

              {/* Unified Keywords Table */}
              <div className="flex-1 overflow-y-auto px-6">
                <div className="space-y-1">
                  {/* Domain Keywords */}
                  {domains.map((domainData) => (
                    <div key={domainData.domain} className="space-y-1">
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
                          <span className="font-medium">
                            {domainData.domain}
                          </span>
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
                            onClick={() =>
                              handleRemoveDomain(domainData.domain)
                            }
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-6 w-6 p-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Domain Keywords */}
                      {domainData.enabled &&
                        domainData.keywords.map((keyword, idx) => (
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
                                {formatNumber(keyword.volume)}
                              </span>
                              <span className="text-xs text-muted-foreground/70 ml-1">
                                searches/mo
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  ))}

                  {/* Manual Keywords */}
                  {manualKeywords.map((keyword, idx) => (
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
                            {keyword.volume > 0
                              ? formatNumber(keyword.volume)
                              : "Unknown"}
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
                          onClick={() =>
                            handleRemoveCustomKeyword(keyword.keyword)
                          }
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
                  <span className="text-lg font-bold">
                    {getAllSelectedKeywords().length}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 p-6 border-t flex-shrink-0">
              <Button
                variant="outline"
                onClick={() => setCurrentStep("config")}
              >
                Back
              </Button>
              <Button
                onClick={handleFinalConfirm}
                disabled={getAllSelectedKeywords().length === 0}
              >
                Create Project ({getAllSelectedKeywords().length} keywords)
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
