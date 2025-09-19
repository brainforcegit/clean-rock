"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useCreateRedditProject } from "../logic/useRedditAutomations";
import ConfigScreen from "./ConfigScreen";
import LoadingScreen from "./LoadingScreen";
import KeywordSelectionScreen from "./KeywordSelectionScreen";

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
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await updateStepStatus("credit_charge", "completed");

    // Simulate domain analysis (parallel processing)
    if (enabledDomains.length > 0) {
      await updateStepStatus("analyze_domains", "loading");

      // Process all domains in parallel
      await Promise.all(
        enabledDomains.map(async (domain, index) => {
          // Stagger the start times to show realistic progress
          await new Promise((resolve) => setTimeout(resolve, index * 300));
          await updateStepDescription(
            "analyze_domains",
            `Analyzing ${domain.domain} - fetching homepage and extracting business context`,
          );
          await new Promise((resolve) => setTimeout(resolve, 1200));
        })
      );
      await updateStepStatus("analyze_domains", "completed");

      // Simulate ranked keywords discovery (parallel processing)
      await updateStepStatus("find_ranked_keywords", "loading");

      await Promise.all(
        enabledDomains.map(async (domain, index) => {
          // Stagger the start times
          await new Promise((resolve) => setTimeout(resolve, index * 400));
          await updateStepDescription(
            "find_ranked_keywords",
            `Finding ranked keywords for ${domain.domain}`,
          );
          await new Promise((resolve) => setTimeout(resolve, 1500));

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
        })
      );
      await updateStepStatus("find_ranked_keywords", "completed");

      // Simulate keyword expansion (parallel processing)
      await updateStepStatus("expand_keywords", "loading");

      await Promise.all(
        enabledDomains.map(async (domain, index) => {
          // Stagger the start times
          await new Promise((resolve) => setTimeout(resolve, index * 350));
          await updateStepDescription(
            "expand_keywords",
            `Expanding keywords for ${domain.domain} - finding high-intent variations`,
          );
          await new Promise((resolve) => setTimeout(resolve, 1200));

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
        })
      );
      await updateStepStatus("expand_keywords", "completed");
    }

    // Process manual keywords (simulate keywords-for-keywords expansion)
    if (manualKeywords.length > 0) {
      await updateStepStatus("expand_manual", "loading");
      await updateStepDescription(
        "expand_manual",
        "Expanding manual keywords - finding related variations",
      );
      await new Promise((resolve) => setTimeout(resolve, 1800));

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
    await new Promise((resolve) => setTimeout(resolve, 1000));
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
          <ConfigScreen
            projectName={projectName}
            setProjectName={setProjectName}
            testMode={testMode}
            setTestMode={setTestMode}
            inputType={inputType}
            initialDomains={initialDomains}
            initialKeywords={initialKeywords}
            creditsRequired={creditsRequired}
            availableCredits={availableCredits}
            formatNumber={formatNumber}
            onCancel={onClose}
            onConfirm={handleInitialConfirm}
          />
        )}

        {currentStep === "loading" && (
          <LoadingScreen steps={loadingSteps} />
        )}

        {currentStep === "keywords" && (
          <KeywordSelectionScreen
            domains={domains}
            setDomains={setDomains}
            manualKeywords={manualKeywords}
            setManualKeywords={setManualKeywords}
            newDomainInput={newDomainInput}
            setNewDomainInput={setNewDomainInput}
            newKeywordInput={newKeywordInput}
            setNewKeywordInput={setNewKeywordInput}
            addMoreTab={addMoreTab}
            setAddMoreTab={setAddMoreTab}
            onAddDomain={handleAddDomain}
            onRemoveDomain={handleRemoveDomain}
            onAddCustomKeyword={handleAddCustomKeyword}
            onRemoveCustomKeyword={handleRemoveCustomKeyword}
            formatNumber={formatNumber}
            selectedCount={getAllSelectedKeywords().length}
            onBack={() => setCurrentStep("config")}
            onConfirm={handleFinalConfirm}
          />
        )}
      </div>
    </div>
  );
}
