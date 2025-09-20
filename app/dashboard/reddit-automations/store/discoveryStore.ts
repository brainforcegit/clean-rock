"use client";

import { create } from "zustand";

export interface KeywordData {
  keyword: string;
  volume: number;
  difficulty?: number;
  selected: boolean;
  source: "ranked" | "expanded" | "manual";
}

export interface DomainData {
  domain: string;
  enabled: boolean;
  keywords: KeywordData[];
  loading: boolean;
  error?: string;
}

export interface LoadingStep {
  id: string;
  title: string;
  description: string;
  status: "pending" | "loading" | "completed" | "error";
}

interface DiscoveryState {
  // Project configuration
  projectName: string;
  businessDescription: string;
  testMode: boolean;
  inputType: "domains" | "keywords";
  initialDomains: string[];
  initialKeywords: string[];

  // Discovery data
  domains: DomainData[];
  manualKeywords: KeywordData[];

  // Progress tracking
  currentStep: "config" | "loading" | "keywords" | "confirmation";
  loadingSteps: LoadingStep[];
  progress: number;
  progressMessage: string;

  // UI state
  newDomainInput: string;
  newKeywordInput: string;
  addMoreTab: "domains" | "keywords";

  // Discovery status
  isDiscovering: boolean;
  discoveryError: string | null;
}

interface DiscoveryActions {
  // Configuration actions
  setProjectName: (name: string) => void;
  setBusinessDescription: (description: string) => void;
  setTestMode: (enabled: boolean) => void;
  setInputType: (type: "domains" | "keywords") => void;
  setInitialData: (domains: string[], keywords: string[]) => void;

  // Step navigation
  setCurrentStep: (step: "config" | "loading" | "keywords" | "confirmation") => void;

  // Domain management
  setDomains: (domains: DomainData[]) => void;
  addDomain: (domain: string) => void;
  removeDomain: (domain: string) => void;
  updateDomainKeywords: (domain: string, keywords: KeywordData[]) => void;
  toggleDomainEnabled: (domain: string, enabled: boolean) => void;

  // Keyword management
  setManualKeywords: (keywords: KeywordData[]) => void;
  addManualKeyword: (keyword: string) => void;
  removeManualKeyword: (keyword: string) => void;
  toggleKeywordSelected: (keyword: string, selected: boolean, domainName?: string) => void;

  // Progress tracking
  setProgress: (progress: number, message?: string) => void;
  setLoadingSteps: (steps: LoadingStep[]) => void;
  updateStepStatus: (stepId: string, status: LoadingStep["status"]) => void;
  updateStepDescription: (stepId: string, description: string) => void;

  // UI state
  setNewDomainInput: (value: string) => void;
  setNewKeywordInput: (value: string) => void;
  setAddMoreTab: (tab: "domains" | "keywords") => void;

  // Discovery control
  setDiscovering: (discovering: boolean) => void;
  setDiscoveryError: (error: string | null) => void;

  // Utilities
  getSelectedKeywords: () => KeywordData[];
  getEnabledDomains: () => DomainData[];

  // Reset
  reset: () => void;
}

type DiscoveryStore = DiscoveryState & DiscoveryActions;

const initialState: DiscoveryState = {
  // Project configuration
  projectName: "",
  businessDescription: "",
  testMode: false,
  inputType: "domains",
  initialDomains: [],
  initialKeywords: [],

  // Discovery data
  domains: [],
  manualKeywords: [],

  // Progress tracking
  currentStep: "config",
  loadingSteps: [],
  progress: 0,
  progressMessage: "",

  // UI state
  newDomainInput: "",
  newKeywordInput: "",
  addMoreTab: "domains",

  // Discovery status
  isDiscovering: false,
  discoveryError: null,
};

export const useDiscoveryStore = create<DiscoveryStore>((set, get) => ({
  ...initialState,

  // Configuration actions
  setProjectName: (name) => set({ projectName: name }),
  setBusinessDescription: (description) => set({ businessDescription: description }),
  setTestMode: (enabled) => set({ testMode: enabled }),
  setInputType: (type) => set({ inputType: type }),
  setInitialData: (domains, keywords) => {
    set({
      initialDomains: domains,
      initialKeywords: keywords,
      domains: domains.map(domain => ({
        domain,
        enabled: true,
        keywords: [],
        loading: false,
      })),
      manualKeywords: keywords.map(keyword => ({
        keyword,
        volume: 0,
        selected: true,
        source: "manual" as const,
      })),
    });
  },

  // Step navigation
  setCurrentStep: (step) => set({ currentStep: step }),

  // Domain management
  setDomains: (domains) => set({ domains }),
  addDomain: (domain) => {
    const { domains } = get();
    if (domains.some(d => d.domain === domain)) return;

    set({
      domains: [...domains, {
        domain,
        enabled: true,
        keywords: [],
        loading: false,
      }]
    });
  },
  removeDomain: (domain) => {
    const { domains } = get();
    set({ domains: domains.filter(d => d.domain !== domain) });
  },
  updateDomainKeywords: (domain, keywords) => {
    const { domains } = get();
    set({
      domains: domains.map(d =>
        d.domain === domain
          ? { ...d, keywords, loading: false }
          : d
      )
    });
  },
  toggleDomainEnabled: (domain, enabled) => {
    const { domains } = get();
    set({
      domains: domains.map(d =>
        d.domain === domain
          ? { ...d, enabled }
          : d
      )
    });
  },

  // Keyword management
  setManualKeywords: (keywords) => set({ manualKeywords: keywords }),
  addManualKeyword: (keyword) => {
    const { manualKeywords, domains } = get();

    // Check for duplicates
    const existsInManual = manualKeywords.some(k => k.keyword.toLowerCase() === keyword.toLowerCase());
    const existsInDomains = domains.some(d =>
      d.keywords.some(k => k.keyword.toLowerCase() === keyword.toLowerCase())
    );

    if (existsInManual || existsInDomains) return false;

    set({
      manualKeywords: [...manualKeywords, {
        keyword,
        volume: 0,
        selected: true,
        source: "manual" as const,
      }]
    });
    return true;
  },
  removeManualKeyword: (keyword) => {
    const { manualKeywords } = get();
    set({
      manualKeywords: manualKeywords.filter(k => k.keyword !== keyword)
    });
  },
  toggleKeywordSelected: (keyword, selected, domainName) => {
    if (domainName) {
      // Toggle domain keyword
      const { domains } = get();
      set({
        domains: domains.map(d =>
          d.domain === domainName
            ? {
                ...d,
                keywords: d.keywords.map(k =>
                  k.keyword === keyword
                    ? { ...k, selected }
                    : k
                )
              }
            : d
        )
      });
    } else {
      // Toggle manual keyword
      const { manualKeywords } = get();
      set({
        manualKeywords: manualKeywords.map(k =>
          k.keyword === keyword
            ? { ...k, selected }
            : k
        )
      });
    }
  },

  // Progress tracking
  setProgress: (progress, message = "") => set({ progress, progressMessage: message }),
  setLoadingSteps: (steps) => set({ loadingSteps: steps }),
  updateStepStatus: (stepId, status) => {
    const { loadingSteps } = get();
    set({
      loadingSteps: loadingSteps.map(step =>
        step.id === stepId
          ? { ...step, status }
          : step
      )
    });
  },
  updateStepDescription: (stepId, description) => {
    const { loadingSteps } = get();
    set({
      loadingSteps: loadingSteps.map(step =>
        step.id === stepId
          ? { ...step, description }
          : step
      )
    });
  },

  // UI state
  setNewDomainInput: (value) => set({ newDomainInput: value }),
  setNewKeywordInput: (value) => set({ newKeywordInput: value }),
  setAddMoreTab: (tab) => set({ addMoreTab: tab }),

  // Discovery control
  setDiscovering: (discovering) => set({ isDiscovering: discovering }),
  setDiscoveryError: (error) => set({ discoveryError: error }),

  // Utilities
  getSelectedKeywords: () => {
    const { domains, manualKeywords } = get();
    return [
      ...domains.flatMap(d =>
        d.enabled
          ? d.keywords.filter(k => k.selected)
          : []
      ),
      ...manualKeywords.filter(k => k.selected),
    ];
  },
  getEnabledDomains: () => {
    const { domains } = get();
    return domains.filter(d => d.enabled);
  },

  // Reset
  reset: () => set(initialState),
}));