"use client";

import React, { useEffect } from "react";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useCreateRedditProject } from "../logic/useRedditAutomations";
import { useKeywordDiscovery } from "../hooks/useKeywordDiscovery";
import { useDiscoveryStore, type KeywordData, type DomainData, type LoadingStep } from "../store/discoveryStore";
import StepIndicator from "./StepIndicator";
import ConfigScreen from "./ConfigScreen";
import LoadingScreen from "./LoadingScreen";
import KeywordSelectionScreen from "./KeywordSelectionScreen";
import FinalConfirmationScreen from "./FinalConfirmationScreen";

interface MultiStepScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDomains: string[];
  initialKeywords: string[];
  inputType: "domains" | "keywords";
  initialTestMode?: boolean;
  onProjectCreated: () => void;
}

export default function MultiStepScanModal({
  isOpen,
  onClose,
  initialDomains,
  initialKeywords,
  inputType,
  initialTestMode = false,
  onProjectCreated,
}: MultiStepScanModalProps) {
  const convexUser = useCurrentConvexUser();
  const createProject = useCreateRedditProject();
  const { discoverKeywords } = useKeywordDiscovery();

  // Zustand store state and actions
  const {
    // State
    projectName,
    businessDescription,
    testMode,
    currentStep,
    domains,
    manualKeywords,
    newDomainInput,
    newKeywordInput,
    addMoreTab,
    loadingSteps,
    isDiscovering,
    discoveryError,

    // Actions
    setProjectName,
    setBusinessDescription,
    setTestMode,
    setCurrentStep,
    setInitialData,
    setInputType,
    addDomain,
    removeDomain,
    addManualKeyword,
    removeManualKeyword,
    toggleKeywordSelected,
    toggleDomainEnabled,
    setNewDomainInput,
    setNewKeywordInput,
    setAddMoreTab,
    setLoadingSteps,
    updateStepStatus: updateStepStatusStore,
    updateStepDescription: updateStepDescriptionStore,
    setDiscovering,
    setDiscoveryError,
    getSelectedKeywords,
    getEnabledDomains,
    setDomains,
    setManualKeywords,
    reset,
  } = useDiscoveryStore();

  // Initialize data based on input type
  useEffect(() => {
    if (!isOpen) return;

    // Reset store and initialize with new data
    reset();
    setInputType(inputType);
    setInitialData(initialDomains, initialKeywords);
    setTestMode(initialTestMode);

    // If test mode, prefill project name and business description
    if (initialTestMode) {
      const trackingsAiProjectName = "Trackings.ai Reddit Monitoring";
      const trackingsAiBusinessDescription = "Trackings.ai is an AI-powered rank tracking and SEO analytics platform that helps marketing agencies and businesses monitor their search engine rankings across multiple keywords and locations. We provide real-time rank tracking, competitor analysis, and automated reporting tools. Our platform uses advanced AI to predict ranking trends and identify optimization opportunities. We're looking to understand how our target audience - SEO professionals, marketing agencies, and business owners - discuss rank tracking tools and SEO challenges in Reddit communities to improve our product positioning and content strategy.";

      setProjectName(trackingsAiProjectName);
      setBusinessDescription(trackingsAiBusinessDescription);
    }
  }, [isOpen, inputType, initialDomains, initialKeywords, initialTestMode, reset, setInputType, setInitialData, setTestMode, setProjectName, setBusinessDescription]);

  // Get real user credits
  const availableCredits = convexUser?.currentCycleCreditsAvailable || 0;
  const CREDITS_PER_KEYWORD = 20;
  const enabledDomains = getEnabledDomains();
  const selectedKeywords = getSelectedKeywords();
  const creditsRequired = testMode
    ? 0
    : selectedKeywords.length * CREDITS_PER_KEYWORD;

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const initializeLoadingSteps = () => {
    const steps: LoadingStep[] = [];

    if (enabledDomains.length > 0) {
      steps.push(
        {
          id: "fetch_ranked",
          title: "Ranked Keywords",
          description: "Preparing ranked keyword request",
          status: "pending",
        },
        {
          id: "fetch_site",
          title: "Site Suggestions",
          description: "Collecting Google Ads suggestions",
          status: "pending",
        },
      );
    }

    steps.push({
      id: "expand_keywords",
      title: "Keyword Expansion",
      description: "Expanding seed keywords",
      status: "pending",
    });

    steps.push({
      id: "ai_filtering",
      title: "High-Intent Filtering",
      description: "Applying AI rewrite for buying intent",
      status: "pending",
    });

    steps.push({
      id: "finalize",
      title: "Preparing Results",
      description: "Organizing high-intent keywords",
      status: "pending",
    });

    setLoadingSteps(steps);
  };

  const updateStepDescription = (stepId: string, description: string) => {
    updateStepDescriptionStore(stepId, description);
  };

  const performKeywordDiscovery = async () => {
    initializeLoadingSteps();
    setCurrentStep("loading");
    setDiscovering(true);
    setDiscoveryError(null);

    try {
      await updateStepStatusStore("finalize", "loading");

      const discoveryResults = await discoverKeywords({
        domains: enabledDomains.map((d) => d.domain),
        manualKeywords: manualKeywords.map((k) => k.keyword),
        businessDescription,
        testMode,
        progress: {
          onStep: (stepId, message) => updateStepDescription(stepId, message),
          setStatus: (stepId, status) => updateStepStatusStore(stepId, status),
        },
      });

      if (!discoveryResults.success) {
        throw new Error(discoveryResults.error || "Discovery failed");
      }

      const { highIntent } = discoveryResults;

      // Update store with high-intent keywords based on input type
      if (inputType === "domains") {
        const updatedDomains = domains.map((domainItem, index) => ({
          ...domainItem,
          keywords: index === 0 ? highIntent : [],
        }));
        setDomains(updatedDomains);
        setManualKeywords([]);
      } else {
        setManualKeywords(highIntent);
        setDomains(domains.map((domainItem) => ({
          ...domainItem,
          keywords: [],
        })));
      }

      await updateStepDescription("finalize", `Prepared ${highIntent.length} high-intent keywords`);
      await updateStepStatusStore("finalize", "completed");

      toast.success(`Discovery complete! Found ${highIntent.length} high-intent keywords`);

      // Move to keyword selection
      setTimeout(() => {
        setCurrentStep("keywords");
      }, 500);

    } catch (error) {
      console.error("❌ Discovery failed:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      setDiscoveryError(errorMessage);

      // Show user-friendly error message with more details
      if (errorMessage.includes("DataForSEO")) {
        toast.error("DataForSEO API Error", {
          description: "Check your credentials in .env.local. Look at browser console for API response details."
        });
      } else if (errorMessage.includes("credentials not configured")) {
        toast.error("Missing API Credentials", {
          description: "Add NEXT_PUBLIC_DATAFORSEO_USERNAME and NEXT_PUBLIC_DATAFORSEO_PASSWORD to .env.local"
        });
      } else if (errorMessage.includes("Unexpected DataForSEO API response")) {
        toast.error("API Response Error", {
          description: "DataForSEO returned unexpected data structure. Check console for details."
        });
      } else if (errorMessage.includes("OpenRouter")) {
        toast.error("AI Filtering Error", {
          description: "OpenRouter API unavailable. Using basic keywords only."
        });
      } else {
        toast.error("Discovery Failed", {
          description: errorMessage
        });
      }

      // Find the step that was loading when error occurred
      const currentLoadingStep = loadingSteps.find(step => step.status === "loading");
      if (currentLoadingStep) {
        updateStepStatusStore(currentLoadingStep.id, "error");
        updateStepDescription(currentLoadingStep.id, `Failed: ${errorMessage}`);
      }

      // Mark remaining pending steps as error
      const currentSteps = [...loadingSteps];
      currentSteps.forEach(step => {
        if (step.status === "pending") {
          updateStepStatusStore(step.id, "error");
          updateStepDescription(step.id, "Skipped due to previous error");
        }
      });

      // DO NOT mark step as completed when there's an error
      // The UI will show retry button instead
    } finally {
      setDiscovering(false);
    }
  };


  const handleInitialConfirm = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!businessDescription.trim()) {
      toast.error("Please enter a business description");
      return;
    }

    if (!convexUser) {
      toast.error("User not authenticated");
      return;
    }

    // Start keyword discovery process
    await performKeywordDiscovery();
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

    setDomains([
      ...domains,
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
      setDomains(
        domains.map((d) =>
          d.domain === domain
            ? { ...d, keywords: mockKeywords, loading: false }
            : d,
        )
      );
    }, 2000);
  };

  const handleRemoveDomain = (domainToRemove: string) => {
    setDomains(domains.filter((d) => d.domain !== domainToRemove));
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

    setManualKeywords([...manualKeywords, newKeyword]);
    setNewKeywordInput("");
    toast.success("Keyword added successfully");
  };

  const handleRemoveCustomKeyword = (keywordToRemove: string) => {
    setManualKeywords(
      manualKeywords.filter((k) => k.keyword !== keywordToRemove)
    );
  };

  const handleKeywordConfirm = () => {
    // Get all selected keywords using store utility
    const selectedKeywords = getSelectedKeywords();

    if (selectedKeywords.length === 0) {
      toast.error("Please select at least one keyword");
      return;
    }

    // Move to final confirmation step
    setCurrentStep("confirmation");
  };

  const handleFinalConfirm = async () => {
    // Get all selected keywords using store utility
    const selectedKeywords = getSelectedKeywords();

    if (selectedKeywords.length === 0) {
      toast.error("Please select at least one keyword");
      return;
    }

    // Check credits before creating project
    if (!testMode && creditsRequired > availableCredits) {
      toast.error(
        `Insufficient credits. Required: ${formatNumber(creditsRequired)}, Available: ${formatNumber(availableCredits)}`,
      );
      return;
    }

    try {
      // Transform KeywordData to Convex format
      const keywordsForConvex = selectedKeywords.map((k) => ({
        keyword: k.keyword,
        searchVolume: k.volume || 0,
        // Map frontend source to Convex source values
        source: k.source === "manual" || k.source === "ranked" || k.source === "expanded"
          ? "original" as const
          : "openrouter" as const,
      }));

      const projectId = await createProject({
        userId: convexUser!._id,
        name: projectName.trim(),
        description: businessDescription.trim(),
        keywordSource: inputType === "domains" ? "domain_extraction" : "manual_entry",
        domains: inputType === "domains" ? getEnabledDomains().map((d) => d.domain) : undefined,
        keywords: keywordsForConvex,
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


  if (!isOpen) return null;

  // Define steps for the indicator
  const steps = [
    {
      number: 1,
      title: "Project Setup",
      isCompleted: currentStep !== "config",
      isActive: currentStep === "config",
    },
    {
      number: 2,
      title: "Keyword Discovery",
      isCompleted: currentStep === "keywords" || currentStep === "confirmation",
      isActive: currentStep === "loading",
    },
    {
      number: 3,
      title: "Select Keywords",
      isCompleted: currentStep === "confirmation",
      isActive: currentStep === "keywords",
    },
    {
      number: 4,
      title: "Review & Create",
      isCompleted: false,
      isActive: currentStep === "confirmation",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-[700px] h-[75vh] bg-background border border-border rounded-lg shadow-lg overflow-hidden flex flex-col">
        {/* Step Indicator */}
        <StepIndicator steps={steps} />

        {currentStep === "config" && (
          <ConfigScreen
            projectName={projectName}
            setProjectName={setProjectName}
            businessDescription={businessDescription}
            setBusinessDescription={setBusinessDescription}
            testMode={testMode}
            setTestMode={setTestMode}
            inputType={inputType}
            initialDomains={initialDomains}
            initialKeywords={initialKeywords}
            onCancel={onClose}
            onConfirm={handleInitialConfirm}
          />
        )}

        {currentStep === "loading" && (
          <LoadingScreen
            steps={loadingSteps}
            onRetry={performKeywordDiscovery}
            hasError={discoveryError !== null}
          />
        )}

        {currentStep === "keywords" && (
          <KeywordSelectionScreen
            domains={domains}
            setDomains={(newDomains) => {
              if (typeof newDomains === 'function') {
                setDomains(newDomains(domains));
              } else {
                setDomains(newDomains);
              }
            }}
            manualKeywords={manualKeywords}
            setManualKeywords={(newKeywords) => {
              if (typeof newKeywords === 'function') {
                setManualKeywords(newKeywords(manualKeywords));
              } else {
                setManualKeywords(newKeywords);
              }
            }}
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
            selectedCount={getSelectedKeywords().length}
            onBack={() => setCurrentStep("config")}
            onConfirm={handleKeywordConfirm}
          />
        )}

        {currentStep === "confirmation" && (
          <FinalConfirmationScreen
            projectName={projectName}
            businessDescription={businessDescription}
            selectedKeywords={getSelectedKeywords()}
            creditsRequired={creditsRequired}
            availableCredits={availableCredits}
            testMode={testMode}
            formatNumber={formatNumber}
            onBack={() => setCurrentStep("keywords")}
            onConfirm={handleFinalConfirm}
          />
        )}
      </div>
    </div>
  );
}
