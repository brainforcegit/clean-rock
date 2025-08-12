"use client";

import React, { use, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, ArrowLeft, Award, Medal, Target, Trophy, Building, Copy, Search, Download, Code, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
// Removed Radix UI Tooltip import due to naming conflicts
import { useScanDetail } from '@/hooks/use-scan-detail';
import { useToast } from '@/components/hooks/use-toast';
import { ScanHistoryItem, KeywordResult, PinResult } from '@/lib/api/scan-history';
import { BusinessInfoBox } from '../../scan/components/business/BusinessInfoBox';
import { buildDuplicateUrl, truncateUrl } from '@/lib/utils/url-helpers';
import { exportCsv } from '@/lib/utils/export-helpers';
import axios from '@/lib/axios';
import dynamic from 'next/dynamic';
import { formatDate, formatTime, formatHumanDate, formatDateTime } from '@/lib/utils/date-helpers';
import { ScanDateSelector } from './components/ScanDateSelector';
import { PreviousScansDropdown } from '../components/PreviousScansDropdown';
import { getExecutionById, getExecutionByDate, listExecutions } from '@/lib/api/executions';
import type { ExecutionDetail, ExecutionPinData, ExecutionKeywordResult } from '@/lib/api/normaliseExecutions';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { KeywordDisplay } from "@/app/(public)/components/KeywordDisplay";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Legend
);

// Import MapResults dynamically to avoid SSR issues with mapbox-gl
const MapResults = dynamic(() => import("../../scan/components/MapResults").then(mod => mod.default), { ssr: false });
const BoostButton = dynamic(() => import("../../scan/components/BoostButton").then(mod => mod.default), { ssr: false });

type MapResultsRef = {
  getMapCanvas: () => HTMLCanvasElement | null;
  getMap: () => mapboxgl.Map | null;
};

// New SearchResultsSidebar component
function SearchResultsSidebar({ keywordResults }: { keywordResults: KeywordResult[] }) {
  if (!keywordResults || keywordResults.length === 0) {
    return null;
  }

  return (
    <div></div>
  );
}

// Add the decodeBusinessName function near the top of the file
function decodeBusinessName(name: string | undefined): string {
  if (!name) return '';
  
  if (!name.includes('%')) return name;
  
  try {
    return decodeURIComponent(name);
  } catch (error) {
    console.error('Error decoding business name:', error);
    return name;
  }
}

// Transform execution detail to scan format for UI compatibility
function transformExecutionToScan(execution: ExecutionDetail): ScanHistoryItem {
  // Extract share token from share_url if available
  let shareToken: string | null = null;
  if (execution.share_url) {
    const parts = execution.share_url.split('/');
    shareToken = parts[parts.length - 1] || null;
  }
  
  return {
    uuid: execution.scan_uuid,
    url: execution.business?.url || '',
    status: execution.status || 'completed',
    created_at: execution.executed_at || execution.created_at || '',
    completed_at: execution.executed_at || '',
    scanType: execution.scan_type || 'repeating',
    frequency: execution.scan_type === 'repeating' ? 'weekly' : null,
    nextScanDate: null, // Executions don't have next scan date
    radius: execution.radius || 5,
    keyword_results: (execution.keyword_results || []).map((kr: ExecutionKeywordResult) => ({
      term: kr.keyword || '',
      avg_rank: kr.avg_rank || 0,
      pins: (kr.pins || []).map((pin: ExecutionPinData) => ({
        id: pin.id,
        lat: pin.latitude || 0,
        lng: pin.longitude || 0,
        rank: pin.rank || null,
        found: pin.found || false,
        error: null,
        is_center: pin.is_center || false
      }))
    })),
    keywords: execution.keywords || [],
    pinCount: execution.pin_count || 0,
    business_location: execution.business ? {
      lat: execution.business.latitude || 0,
      lng: execution.business.longitude || 0,
      name: execution.business.name || '',
      url: execution.business.url
    } : undefined,
    // Optional fields
    public_share_enabled: execution.public_share_enabled || false,
    public_share_token: shareToken || undefined,
    test_mode: execution.test_mode || false
  };
}

// Hook for fetching execution detail in v2 mode
function useExecutionDetail(executionId: string | null, scanUuid: string | null, isV2Mode: boolean) {
  const [execution, setExecution] = useState<ExecutionDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchExecution = useCallback(async () => {
    if (!isV2Mode) {
      setExecution(null);
      return;
    }

    // Special case: Only scan UUID provided, fetch latest execution
    if (!executionId && scanUuid) {
      setIsLoading(true);
      setError(null);
      
      console.log(`🔄 [v2] Fetching latest execution for scan: ${scanUuid}`);
      
      try {
        const executionsResponse = await listExecutions(scanUuid, {
          page: 1,
          page_size: 1,
          ordering: '-executed_at'
        });
        
        if (executionsResponse.results.length > 0) {
          // Fetch the full detail for the latest execution
          const latestExecutionId = executionsResponse.results[0].id;
          console.log(`🔄 [v2] Found latest execution ID: ${latestExecutionId}, fetching details...`);
          const result = await getExecutionById(latestExecutionId);
          console.log(`✅ [v2] Latest execution detail response:`, result);
          setExecution(result);
        } else {
          throw new Error('No executions found for this scan');
        }
      } catch (err) {
        console.error(`Error fetching latest execution for scan ${scanUuid}:`, err);
        setError(err instanceof Error ? err : new Error(`Failed to fetch executions for scan ${scanUuid}`));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (!executionId) {
      setExecution(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    
    console.log(`🔄 [v2] Fetching execution details for ID: ${executionId}`);
    
    try {
      // Check if executionId is a date (YYYY-MM-DD format) or execution ID
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      let result: ExecutionDetail;
      
      if (dateRegex.test(executionId) && scanUuid) {
        // It's a date, fetch by scan UUID and date
        console.log(`🔄 [v2] Fetching execution by date: ${executionId} for scan: ${scanUuid}`);
        result = await getExecutionByDate(scanUuid, executionId);
      } else if (!dateRegex.test(executionId)) {
        // It's an execution ID
        result = await getExecutionById(executionId);
      } else {
        throw new Error('Date-based execution fetching requires scan UUID');
      }
      
      console.log(`✅ [v2] Execution detail response:`, result);
      setExecution(result);
    } catch (err) {
      console.error(`Error fetching execution ${executionId}:`, err);
      setError(err instanceof Error ? err : new Error(`Failed to fetch execution ${executionId}`));
    } finally {
      setIsLoading(false);
    }
  }, [executionId, scanUuid, isV2Mode]);

  useEffect(() => {
    fetchExecution();
  }, [fetchExecution]);

  return {
    execution,
    isLoading,
    error,
    refetch: fetchExecution
  };
}

export default function ScanDetailPage({ params }: { params: any }) {
  const unwrappedParams = use(params) as { scanId: string };
  const scanId = unwrappedParams.scanId;

  const router = useRouter();
  const searchParams = useSearchParams();
  const isV2Mode = searchParams.has('v2');
  
  // Track current scan being viewed (can be different from URL scanId for recurring scans)
  const [currentScanId, setCurrentScanId] = useState<string>(scanId);
  const [baseScanId, setBaseScanId] = useState<string>(scanId);
  const [isRecurringScanSeries, setIsRecurringScanSeries] = useState<boolean>(false);
  const [timelineDataLoaded, setTimelineDataLoaded] = useState<boolean>(false);
  
  // Extract execution ID and scan UUID from URL params
  const executionDate = searchParams.get('date');
  const executionIdParam = searchParams.get('execution_id');
  const scanUuidParam = searchParams.get('scan_uuid');
  
  // State for fetched execution data
  const [selectedExecutionData, setSelectedExecutionData] = useState<any>(null);
  const [isLoadingExecution, setIsLoadingExecution] = useState(false);
  
  // Fetch execution data when date/execution_id params change
  useEffect(() => {
    const fetchExecutionData = async () => {
      if (executionDate || executionIdParam) {
        setIsLoadingExecution(true);
        console.log('🔥 [EXECUTION FETCH] Loading execution for date:', executionDate, 'or ID:', executionIdParam);
        
        try {
          // First try to get the scan's timeline/history to find the right execution
          let historyResponse;
          let executions = [];
          
          try {
            historyResponse = await axios.get(`/api/scans/${scanId}/scan_history/`);
            executions = historyResponse.data?.executions || [];
            
            // If scan_history returns empty executions for a repeating scan, try legacy timeline
            if (executions.length === 0 && historyResponse.data?.current_scan?.scan_type === 'repeating') {
              console.log('🔥 [EXECUTION FETCH] scan_history empty, trying timeline endpoint');
              historyResponse = await axios.get(`/api/scans/${scanId}/timeline/`);
              executions = historyResponse.data?.available_dates || [];
            }
          } catch (err) {
            console.log('🔥 [EXECUTION FETCH] scan_history failed, trying timeline endpoint');
            historyResponse = await axios.get(`/api/scans/${scanId}/timeline/`);
            executions = historyResponse.data?.available_dates || [];
          }
          
          // Find the execution that matches our date or ID
          const targetExecution = executions.find((exec: any) => {
            const execDate = (exec.executed_at || exec.completed_at || '').split('T')[0];
            return execDate === executionDate || exec.scan_uuid === executionIdParam || exec.uuid === executionIdParam;
          });
          
          if (targetExecution) {
            console.log('🔥 [EXECUTION FETCH] Found execution:', targetExecution);
            
            // Always fetch the full scan data for the execution's scan_uuid
            if (targetExecution.scan_uuid) {
              try {
                const scanResponse = await axios.get(`/api/scans/${targetExecution.scan_uuid}/`);
                console.log('🔥 [EXECUTION FETCH] Loaded scan data for execution:', scanResponse.data);
                console.log('🔥 [EXECUTION FETCH] Scan keyword_results:', scanResponse.data.keyword_results);
                console.log('🔥 [EXECUTION FETCH] Target execution data:', targetExecution);
                
                // Merge execution-specific data if needed
                const mergedData = {
                  ...scanResponse.data,
                  completed_at: targetExecution.completed_at || targetExecution.executed_at,
                  // Preserve any execution-specific pins or keyword results if they exist
                  keyword_results: scanResponse.data.keyword_results || targetExecution.keyword_results || [],
                  pins: scanResponse.data.pins || targetExecution.pins || [],
                  business_location: scanResponse.data.business_location || targetExecution.business_location || targetExecution.business || null
                };
                
                console.log('🔥 [EXECUTION FETCH] Merged data:', mergedData);
                console.log('🔥 [EXECUTION FETCH] Merged keyword_results:', mergedData.keyword_results);
                setSelectedExecutionData(mergedData);
              } catch (err) {
                console.error('🔥 [EXECUTION FETCH] Failed to load scan for execution:', err);
                // Fallback: use the execution data directly, but try to enrich it
                console.log('🔥 [EXECUTION FETCH] Using fallback - targetExecution:', targetExecution);
                
                // Build keyword_results from the execution data
                let keywordResults = [];
                if (targetExecution.keyword_results && targetExecution.keyword_results.length > 0) {
                  keywordResults = targetExecution.keyword_results;
                } else if (targetExecution.pins && targetExecution.pins.length > 0) {
                  // Build keyword results from pins
                  keywordResults = [{
                    term: targetExecution.keywords?.[0] || 'search',
                    avg_rank: targetExecution.average_rank || 0,
                    pins: targetExecution.pins
                  }];
                } else if (targetExecution.keywords && targetExecution.keywords.length > 0) {
                  // Create empty keyword results structure
                  keywordResults = targetExecution.keywords.map((keyword: string) => ({
                    term: keyword,
                    avg_rank: targetExecution.average_rank || 0,
                    pins: []
                  }));
                }
                
                const enrichedExecution = {
                  ...targetExecution,
                  keyword_results: keywordResults,
                  business_location: targetExecution.business_location || targetExecution.business || null
                };
                
                console.log('🔥 [EXECUTION FETCH] Enriched execution data:', enrichedExecution);
                setSelectedExecutionData(enrichedExecution);
              }
            } else {
              // Use the execution data directly
              setSelectedExecutionData(targetExecution);
            }
          } else {
            console.error('🔥 [EXECUTION FETCH] No execution found for date:', executionDate, 'or ID:', executionIdParam);
          }
        } catch (err) {
          console.error('🔥 [EXECUTION FETCH] Error loading execution data:', err);
        } finally {
          setIsLoadingExecution(false);
        }
      } else {
        setSelectedExecutionData(null);
      }
    };
    
    fetchExecutionData();
  }, [executionDate, executionIdParam, scanId]);
  
  // Determine what to fetch in v2 mode
  let executionIdentifier: string | null = null;
  let scanUuidForExecution: string | null = null;
  
  if (isV2Mode) {
    if (executionDate && scanUuidParam) {
      // Case 1: We have a date and scan UUID - fetch by date
      executionIdentifier = executionDate;
      scanUuidForExecution = scanUuidParam;
    } else if (executionIdParam) {
      // Case 2: We have an explicit execution ID - fetch by ID
      executionIdentifier = executionIdParam;
      scanUuidForExecution = scanUuidParam; // Optional for this case
    } else if (executionDate && !scanUuidParam) {
      // Case 3: We have a date but no scan UUID - cannot fetch
      console.error('Cannot fetch execution by date without scan UUID');
      executionIdentifier = null;
    } else {
      // Case 4: Only ?v2 is present - we need to fetch the latest execution for this scan
      // The scanId in the URL path should be a scan UUID in this case
      executionIdentifier = null; // Will handle this case differently
      scanUuidForExecution = scanId; // Assume scanId is a scan UUID
    }
  }
  
  // Use different hooks based on v2 mode
  const { scan: regularScan, isLoading: regularLoading, error: regularError } = useScanDetail(isV2Mode ? null : currentScanId);
  const { execution, isLoading: executionLoading, error: executionError } = useExecutionDetail(
    executionIdentifier,
    scanUuidForExecution,
    isV2Mode
  );
  
  // Combine data based on mode - prioritize selectedExecutionData if available
  const scan = selectedExecutionData || (isV2Mode && execution ? transformExecutionToScan(execution) : regularScan);
  const isLoading = isLoadingExecution || (isV2Mode ? executionLoading : regularLoading);
  const error = isV2Mode ? executionError : regularError;
  
  const mapRef = React.useRef<MapResultsRef>(null);
  const [shareState, setShareState] = useState({
    enabled: false,
    token: null as string | null,
    loading: false,
    showNotification: false
  });
  const [embedState, setEmbedState] = useState({
    showDialog: false,
    copied: false
  });
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  // Handle scan date selection from PreviousScansDropdown
  const handleScanSelect = async (selectedScanId: string, scanDate: string) => {
    console.log('🔥 [SCAN SELECT] User selected scan:', selectedScanId, 'with date:', scanDate);
    
    // For recurring scans, we need to load the specific execution by date
    // The selectedScanId might be an execution ID that doesn't exist as a standalone scan
    
    // Build URL with date parameter to load the specific execution
    const url = new URL(window.location.href);
    
    // Keep the current scan ID in the path (the base scan)
    // But add the date parameter to load specific execution data
    url.pathname = `/history/${scanId}`; // Keep current scan ID
    url.searchParams.set('date', scanDate.split('T')[0]); // Use date part only
    url.searchParams.set('execution_id', selectedScanId); // Store the execution ID
    
    console.log('🔥 [SCAN SELECT] Navigating to:', url.toString());
    router.push(url.pathname + url.search);
  };

  // Check for recurring scan context on component mount
  useEffect(() => {
    const checkRecurringScanContext = async () => {
      try {
        if (isV2Mode && execution) {
          // In v2 mode, check if this is a recurring scan from execution data
          if (execution.scan_type === 'repeating') {
            console.log('🔥 [v2] Detected recurring scan from execution data');
            setIsRecurringScanSeries(true);
            setBaseScanId(execution.scan_uuid);
          }
          setTimelineDataLoaded(true);
        } else if (!isV2Mode) {
          // Try to fetch scan history data to see if this scan is part of a recurring series
          const response = await axios.get(`/api/scans/${scanId}/scan_history/`);
          // Handle both 'runs' (new), 'executions' (scan_history), and 'available_dates' (legacy) field names
          const runs = response.data?.runs || response.data?.executions || response.data?.available_dates;
          if (response.data && runs && runs.length > 1) {
            console.log('🔥 [SCAN HISTORY] Detected recurring scan series with', runs.length, 'scans');
            console.log('🔥 [SCAN HISTORY] Group ID:', response.data.group_id, 'Similarity Score:', response.data.similarity_score);
            setIsRecurringScanSeries(true);
            setTimelineDataLoaded(true);
            
            // Set the base scan ID from the scan history data
            if (response.data.current_scan?.uuid || response.data.base_scan?.uuid) {
              setBaseScanId(response.data.current_scan?.uuid || response.data.base_scan?.uuid);
            }
          } else {
            setTimelineDataLoaded(true);
          }
        }
      } catch (error) {
        console.log('🔥 No timeline data found, treating as standalone scan');
        setTimelineDataLoaded(true);
      }
    };

    if ((scanId && !isV2Mode) || (isV2Mode && execution)) {
      checkRecurringScanContext();
    }
  }, [scanId, isV2Mode, execution]);

  // Determine if current scan is recurring (either direct scanType or part of recurring series)
  const isRecurringScan = scan?.scanType === 'repeating' || isRecurringScanSeries;

  // Function to truncate URL for display
  const truncateShareUrl = (url: string) => {
    if (url.length <= 50) return url;
    return url.substring(0, 30) + '...' + url.substring(url.length - 20);
  };

  // Memoize the share notification to prevent re-renders
  const ShareNotification = useMemo(() => {
    if (!shareState.enabled || !shareState.token || !shareState.showNotification) return null;
    
    const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${shareState.token}`;
    const displayUrl = truncateShareUrl(shareUrl);

    return (
      <div className="fixed top-4 right-4 z-50 w-auto max-w-md p-3 bg-white rounded-md shadow-md border border-gray-200 animate-in fade-in slide-in-from-top-5 duration-300">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <div className="bg-green-100 p-2 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            </div>
          </div>
          <div className="flex-1">
            <p className="font-medium text-sm">Link copied to clipboard!</p>
            <a 
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 hover:text-blue-800 hover:underline truncate block mt-1"
            >
              {displayUrl}
            </a>
          </div>
        </div>
      </div>
    );
  }, [shareState.enabled, shareState.token, shareState.showNotification]);

  // Effect to handle notification timeout
  useEffect(() => {
    if (shareState.showNotification) {
      const timer = setTimeout(() => {
        setShareState(prev => ({ ...prev, showNotification: false }));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [shareState.showNotification]);

  // Memoize the MapResults component to prevent re-renders
  const memoizedMapResults = useMemo(() => {
    if (!scan) return null;
    
    return (
      <MapResults
        ref={mapRef}
        scanDate={scan.completed_at || scan.created_at}
        selectedKeyword={scan.keywords?.[0]}
        businessLocation={(() => {
          if (scan.business_location) {
            return {
              lat: scan.business_location.lat,
              lng: scan.business_location.lng,
              name: scan.url || 'Business Location'
            };
          }
          return undefined;
        })()}
        keywordResults={scan.keyword_results?.map((kr: KeywordResult) => ({
          term: kr.term,
          avg_rank: kr.avg_rank,
          pins: (kr.pins || []).map((pin: PinResult) => ({
            ...pin,
            rank: pin.rank ?? 99,
            error: pin.error || undefined,
            is_center: !!pin.is_center
          }))
        })) || []}
      />
    );
  }, [scan]); // Only re-render when scan data changes

  // Function to get sharable link and copy to clipboard
  const getShareableLink = async () => {
    try {
      setShareState(prev => ({ ...prev, loading: true }));
      
      // In v2 mode with execution data
      if (isV2Mode && execution) {
        // Check if execution already has share_url and is enabled
        if (execution.share_url && execution.public_share_enabled) {
          const token = execution.share_url.split('/').pop();
          setShareState(prev => ({
            ...prev,
            enabled: true,
            token: token || null,
            showNotification: true
          }));
          copyToClipboard(execution.share_url);
          return;
        }
        // If execution has no share URL or sharing is not enabled,
        // we need to enable sharing on the parent scan
      }
      
      // If we already have a token, just copy it
      if (shareState.enabled && shareState.token) {
        copyToClipboard(`${window.location.origin}/share/${shareState.token}`);
        setShareState(prev => ({ ...prev, showNotification: true }));
        return;
      }
      
      // Otherwise, get a new token (only works for regular scans, not executions)
      const targetScanId = isV2Mode && execution ? execution.scan_uuid : scanId;
      const resp = await axios.post(`/api/scans/${targetScanId}/enable_public_share/`, {
        enable: true
      });
      if (resp.data.public_share_token) {
        setShareState(prev => ({
          ...prev,
          enabled: true,
          token: resp.data.public_share_token,
          showNotification: true
        }));
        copyToClipboard(`${window.location.origin}/share/${resp.data.public_share_token}`);
      }
    } catch (error) {
      console.error("Failed to get sharable link:", error);
      toast({
        title: "Error",
        description: "Failed to get sharable link. Please try again.",
        variant: "destructive",
      });
    } finally {
      setShareState(prev => ({ ...prev, loading: false }));
    }
  };
  
  // Function to copy text to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        // toast({
        //   title: "Link copied!",
        //   description: "Sharable link copied to clipboard",
        //   className: "bg-green-50 border-green-200 text-green-800",
        // });
      })
      .catch((err) => {
        console.error("Failed to copy link:", err);
        toast({
          title: "Copy failed",
          description: "Could not copy link to clipboard",
          variant: "destructive",
        });
      });
  };
  
  const generateEmbedCode = (token: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `<iframe
  src="${origin}/embed?token=${token}"
  width="600"
  height="400"
  style="border: none;"
></iframe>`;
  };
  
  const copyEmbedCode = () => {
    if (!shareState.token) {
      toast({
        title: "Error",
        description: "No share token available. Please enable sharing first.",
        variant: "destructive",
      });
      return;
    }
    
    const embedCode = generateEmbedCode(shareState.token);
    navigator.clipboard.writeText(embedCode)
      .then(() => {
        setEmbedState(prev => ({ ...prev, copied: true }));
        toast({
          title: "Embed code copied!",
          description: "The embed code has been copied to your clipboard.",
          variant: "default",
        });
        
        setTimeout(() => {
          setEmbedState(prev => ({ ...prev, copied: false }));
        }, 3000);
      })
      .catch((err) => {
        console.error("Failed to copy embed code:", err);
        toast({
          title: "Copy failed",
          description: "Could not copy embed code to clipboard",
          variant: "destructive",
        });
      });
  };

  const handleBackToHistory = () => {
    router.push('/history');
  };
  
  const handleDuplicate = () => {
    if (!scan) return;
    router.push(buildDuplicateUrl(scan));
  };
  
  const handleExport = async () => {
    const targetId = isV2Mode && execution ? execution.id : scanId;
    const endpoint = isV2Mode && execution 
      ? `/api/executions/${targetId}/export/` 
      : `/api/scans/${scanId}/export/`;
    const filename = isV2Mode && execution 
      ? `execution_results_${targetId}.csv`
      : `scan_results_${scanId}.csv`;
      
    await exportCsv(
      endpoint,
      filename,
      toast,
      setIsDownloading
    );
  };

  if (isLoading) {
    return (
      <div className="container py-6 space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-5 w-32" />
          </div>
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40 col-span-1" />
          <Skeleton className="h-40 col-span-1" />
          <Skeleton className="h-40 col-span-1" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="container py-6">
        <Alert variant={error ? "destructive" : "default"}>
          <AlertCircle className="size-4" />
          <AlertTitle>{error ? "Error" : "Scan not found"}</AlertTitle>
          <AlertDescription>
            {error ? "Failed to load scan details. Please try again later." : "The scan you're looking for could not be found."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container py-4 space-y-4 overflow-hidden h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleBackToHistory}>
              <ArrowLeft className="size-4" />
            </Button>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Scan Details
              <Badge variant={scan?.status === 'completed' ? 'default' : 'outline'}>
                {scan?.status ? (scan.status.charAt(0).toUpperCase() + scan.status.slice(1)) : 'Loading'}
              </Badge>
              {scan?.test_mode && (
                <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs px-2 py-0.5">
                  Test Mode
                </Badge>
              )}
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {scan?.scanType === 'repeating' && (
            <PreviousScansDropdown
              scanId={baseScanId || scanId}
              currentCompletedAt={scan?.completed_at}
              onScanSelect={handleScanSelect}
            />
          )}
          
          <Button variant="outline" size="icon" onClick={handleDuplicate} className="relative group">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-refresh-cw"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
            <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50">
              Duplicate
            </span>
          </Button>
          
          {isDownloading ? (
            <Button disabled variant="outline">
              <div className="size-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin mr-2" />
              Exporting...
            </Button>
          ) : (
            <Button variant="outline" onClick={handleExport} className="relative group">
              <span className="flex items-center gap-1">
                <Download className="h-4 w-4" />
                Export CSV
              </span>
            </Button>
          )}
          
          {shareState.loading ? (
            <Button disabled variant="outline">
              <span className="animate-spin mr-2">⟳</span>
              Share
            </Button>
          ) : (
            <Button variant="outline" onClick={getShareableLink} className="relative group">
              <Copy className="h-4 w-4 mr-2" />
              Share
            </Button>
          )}
          
          <Button 
            variant="outline" 
            onClick={() => {
              if (!shareState.token) {
                getShareableLink().then(() => {
                  setEmbedState(prev => ({ ...prev, showDialog: true }));
                });
              } else {
                setEmbedState(prev => ({ ...prev, showDialog: true }));
              }
            }} 
            className="relative group"
          >
            <Code className="h-4 w-4 mr-2" />
            Embed
          </Button>
          
          {/* Business Info Box - CSS-only Hover Implementation */}
          <div className="relative inline-block group">
            <div className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3">
              <Building className="mr-2 h-4 w-4" /> Business Info
            </div>
            <div className="absolute right-0 top-full mt-1 w-80 z-50 shadow-lg rounded-md border border-gray-200 bg-white hidden group-hover:block">
              <BusinessInfoBox businessId={scan.uuid} className="rounded-md shadow-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Share Notification */}
      {ShareNotification}
      
      {/* Embed Dialog */}
      <Dialog open={embedState.showDialog} onOpenChange={(open) => setEmbedState(prev => ({ ...prev, showDialog: open }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Embed this scan on your website</DialogTitle>
            <DialogDescription>
              Copy the code below to embed this scan on your website.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2 mb-4">
            <div className="grid flex-1 gap-2">
              <Input
                id="embed-code"
                readOnly
                className="font-mono text-xs"
                value={shareState.token ? generateEmbedCode(shareState.token) : "No share token available"}
              />
            </div>
            <Button 
              type="button" 
              size="sm" 
              className="px-3"
              onClick={copyEmbedCode}
            >
              <span className="sr-only">Copy</span>
              {embedState.copied ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
          
          {/* Preview of how the embed will look */}
          <div className="border rounded-md overflow-hidden mb-4">
            <div className="bg-gradient-to-r from-white/90 via-white to-white/90 border-b py-2 px-4 flex items-center justify-center">
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                <span className="text-xs font-medium text-gray-800">
                  Verified by <a href="http://localrank.so/" target="_blank" rel="dofollow noreferrer" className="text-blue-600 hover:underline font-semibold">localrank.so</a>
                </span>
              </div>
            </div>
            <div className="bg-gray-100 h-48 flex items-center justify-center p-4">
              <div className="text-center">
                <p className="text-sm text-gray-500">Map preview with scan results will appear here</p>
                <p className="text-xs text-gray-400 mt-1">Actual content will vary based on scan data</p>
              </div>
            </div>
          </div>
          
          <DialogFooter className="sm:justify-start">
            <DialogDescription>
              This will display your scan results with a verification badge and dofollow link to localrank.so.
            </DialogDescription>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="map">
        <TabsContent value="map">
          <div className="flex gap-4 h-[calc(100vh-8rem)]">
            <Card className="flex-1 border-0 shadow-none overflow-hidden">
              <CardContent className="h-full p-0 relative">
                {memoizedMapResults}
                <div className="absolute inset-0 pointer-events-none rounded-2xl ring-1 ring-gray-200 shadow-inner"></div>
                {/* Date selector overlay */}
                <div className="absolute top-4 left-4 z-20">
                  {/* {isRecurringScan ? (
                    <ScanDateSelector
                      baseScanId={baseScanId}
                      currentScanId={currentScanId}
                      onScanSelect={handleScanSelect}
                      isRecurringScan={isRecurringScan}
                      currentScanDate={scan.completed_at || scan.created_at}
                      isV2Mode={isV2Mode}
                      executionDate={executionDate}
                    />
                  ) : ( */}
                    <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2 border border-gray-200">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">
                          {formatDateTime(scan.completed_at || scan.created_at)}
                        </span>
                      </div>
                    </div>
                  {/* )} */}
                </div>
                
                {scan.keyword_results && scan.keyword_results.length > 0 && (
                  <KeywordDisplay 
                    keywordResults={scan.keyword_results} 
                    className="top-16"
                  />
                )}
                {/* Add Boost Button */}
                <BoostButton businessName={decodeBusinessName(scan.business_location?.name) || scan.url || 'Business Location'} />
              </CardContent>
            </Card>
            
            {/* Add the SearchResultsSidebar */}
            {scan.keyword_results && scan.keyword_results.length > 0 && (
              <SearchResultsSidebar keywordResults={scan.keyword_results} />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
