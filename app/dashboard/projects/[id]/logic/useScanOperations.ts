import { useMemo } from "react";
import { useMutation, useAction, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";

type ScanType = "one-time" | "recurring";
type RecurringSchedule = "daily" | "weekly" | "monthly";
type ScanTrackingType = "broad_mention" | "exact_url";

interface CreateScanData {
  projectId: Id<"projects">;
  keywords: string[];
  type: ScanType;
  scanType?: ScanTrackingType;
  recurringInterval?: RecurringSchedule;
  testMode?: boolean;
}

interface ScanOperationResult {
  success: boolean;
  scanId?: Id<"projectScans">;
  scanRunId?: Id<"projectScanRuns">;
  message?: string;
  error?: string;
}

export const useScanOperations = () => {
  const createProjectScan = useMutation(api.projectScans.createProjectScan);
  const triggerScanRun = useAction(api.projectScans.triggerScanRun);
  const deleteProjectScan = useMutation(api.projectScans.deleteProjectScan);
  const updateScanStatus = useMutation(api.projectScans.updateScanStatus);

  const createAndTriggerScan = async (
    userId: Id<"users">,
    scanData: CreateScanData
  ): Promise<ScanOperationResult> => {
    try {
      // 1. Create scan configuration
      const scanId = await createProjectScan({
        userId,
        projectId: scanData.projectId,
        keywords: scanData.keywords,
        type: scanData.type,
        scanType: scanData.scanType,
        recurringInterval: scanData.recurringInterval,
        testMode: scanData.testMode,
      });

      // 2. Trigger immediate scan run
      const result = await triggerScanRun({ scanId });

      return {
        success: true,
        scanId,
        scanRunId: result.scanRunId,
        message: `${scanData.type === "recurring" ? "Recurring scan" : "One-time scan"} started successfully!`,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const triggerExistingScan = async (scanId: Id<"projectScans">): Promise<ScanOperationResult> => {
    try {
      const result = await triggerScanRun({ scanId });

      return {
        success: true,
        scanId,
        scanRunId: result.scanRunId,
        message: "Scan triggered successfully!",
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const deleteScan = async (
    userId: Id<"users">,
    scanId: Id<"projectScans">
  ): Promise<ScanOperationResult> => {
    try {
      await deleteProjectScan({ scanId, userId });

      return {
        success: true,
        message: "Scan deleted successfully!",
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const pauseScan = async (scanId: Id<"projectScans">): Promise<ScanOperationResult> => {
    try {
      await updateScanStatus({
        scanId,
        status: "failed", // Use failed status to stop recurring scans
      });

      return {
        success: true,
        message: "Scan paused successfully!",
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const resumeScan = async (scanId: Id<"projectScans">): Promise<ScanOperationResult> => {
    try {
      await updateScanStatus({
        scanId,
        status: "pending",
        nextRunAt: Date.now() + 60000, // Resume in 1 minute
      });

      return {
        success: true,
        message: "Scan resumed successfully!",
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  return {
    createAndTriggerScan,
    triggerExistingScan,
    deleteScan,
    pauseScan,
    resumeScan,
  };
};

// Hook to get live scan data with real-time updates (optimized to prevent flickering)
export const useLiveScanData = (scanId: Id<"projectScans"> | undefined, userId: Id<"users"> | undefined) => {
  const scan = useQuery(
    api.projectScans.getProjectScan,
    scanId && userId ? { scanId, userId } : "skip"
  );

  const scanRuns = useQuery(
    api.projectScanRuns.getScanRuns,
    scanId && userId ? { projectScanId: scanId, userId } : "skip"
  );

  const latestRun = useMemo(() => scanRuns?.[0], [scanRuns]);

  const keywordResults = useQuery(
    api.keywordEngineScans.getConsolidatedKeywordResults,
    latestRun && userId ? { scanRunId: latestRun._id, userId } : "skip"
  );

  // Memoize computed values to prevent unnecessary re-renders
  const computedData = useMemo(() => {
    // With the new schema, keywordResults is an array of consolidated keyword data
    // Each item represents a keyword with all engine results
    const completedKeywords = keywordResults?.length || 0;
    const totalKeywords = scan?.keywords?.length || 0;
    const isRunning = latestRun?.status === "running";
    const isCompleted = latestRun?.status === "completed";
    const progress = latestRun?.progress || 0;

    return {
      completedKeywords,
      totalKeywords,
      isRunning,
      isCompleted,
      progress,
    };
  }, [keywordResults?.length, scan?.keywords?.length, latestRun?.status, latestRun?.progress]);

  return useMemo(() => ({
    scan,
    scanRuns: scanRuns || [],
    latestRun,
    keywordResults: keywordResults || [],
    isLoading: scan === undefined,
    ...computedData,
  }), [scan, scanRuns, latestRun, keywordResults, computedData]);
};

// Hook for project-level scan management (optimized)
export const useProjectScans = (projectId: Id<"projects">, userId: Id<"users">) => {
  const scans = useQuery(
    api.projectScans.getProjectScans,
    projectId && userId ? { projectId, userId } : "skip"
  );

  const projectKeywordResults = useQuery(
    api.keywordEngineScans.getProjectKeywordResults,
    projectId && userId ? { projectId, userId } : "skip"
  );

  const stats = useQuery(
    api.keywordEngineScans.getProjectScanStats,
    projectId && userId ? { projectId, userId } : "skip"
  );

  // Memoize computed values to prevent unnecessary re-renders
  const computedData = useMemo(() => {
    const hasActiveScans = scans?.some(scan => scan.status === "running") || false;
    const hasRecurringScans = scans?.some(scan => scan.type === "recurring") || false;
    
    return {
      hasActiveScans,
      hasRecurringScans,
    };
  }, [scans]);

  return useMemo(() => ({
    scans: scans || [],
    keywordResults: projectKeywordResults || [],
    stats: stats || {
      totalKeywords: 0,
      totalScanRuns: 0,
      completedScanRuns: 0,
      runningScanRuns: 0,
      failedScanRuns: 0,
      totalEngineScans: 0,
      completedEngineScans: 0,
      totalCost: 0,
      lastScanDate: null,
    },
    isLoading: scans === undefined,
    ...computedData,
  }), [scans, projectKeywordResults, stats, computedData]);
};