"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import axios from "@/lib/axios";
import { useToast } from "@/components/hooks/use-toast";
import { ScanHistoryItem } from "@/lib/api/scan-history";
import { ArrowUp, ArrowDown, Lock, Unlock, PieChart, Construction, CheckCircle } from "lucide-react";
import dynamic from "next/dynamic";
import { buildSuccessUrl } from "@/lib/utils/url-helpers";
import { formatDate, formatTime } from "@/lib/utils/date-helpers";
import { VerificationBadge } from "@/app/(public)/components/VerificationBadge";
import { Business } from "@/lib/api/generated/models/Business";

interface MapKeywordResult {
  term: string;
  avg_rank: number;
  pins: PinResult[];
}

interface PinResult {
  lat: number;
  lng: number;
  rank: number;
  found: boolean;
  error?: string;
  is_center: boolean;
}

const MapResults = dynamic(
  () => import("@/app/(protected-views)/(features)/scan/components/MapResults"),
  { ssr: false }
);

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface Scan {
  uuid: string;
  business: Business;
  status: string;
  created_at: string;
  completed_at?: string | null;
  scan_type?: string;
  radius?: number;
  pin_count?: number;
  keyword_results?: any[];
  keywords?: string[] | string;
  avg_rank?: number;
}

interface BusinessGroup {
  place_id: string | null;
  business_count: number;
  representative_business: Business;
  scans: Scan[];
}

interface KeywordResult {
  term: string;
  avg_rank: number;
  pins: {
    lat: number;
    lng: number;
    rank: number | null;
    found: boolean;
    error: string | null;
    is_center?: boolean;
  }[];
}

interface ScanWithAvgRank extends ScanHistoryItem {
  avg_rank?: number;
}

export default function SuccessPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [businessGroups, setBusinessGroups] = useState<BusinessGroup[]>([]);
  const [selectedBusinessGroup, setSelectedBusinessGroup] = useState<BusinessGroup | null>(null);
  const [scans, setScans] = useState<ScanWithAvgRank[]>([]);
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);
  const [keywordProgress, setKeywordProgress] = useState<{[scanId: string]: KeywordResult[]}>({});
  const [isLoadingBusinesses, setIsLoadingBusinesses] = useState(true);
  const [isLoadingScans, setIsLoadingScans] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedScan1, setSelectedScan1] = useState<string | null>(null);
  const [selectedScan2, setSelectedScan2] = useState<string | null>(null);
  const [isMap1Locked, setIsMap1Locked] = useState(true);
  const [isMap2Locked, setIsMap2Locked] = useState(true);
  const [stats, setStats] = useState({
    totalScans: 0,
    avgRanking: 0,
    scanChange: 0,
    rankingChange: 0
  });
  
  const searchParams = useSearchParams();
  const isV2 = searchParams.has('v2');
  
  useEffect(() => {
    const scanId = searchParams.get('scanId');
    if (scanId && !isLoadingBusinesses) {
      console.log('Found scanId in URL:', scanId);
      if (businessGroups.length > 0) {
        handlePasteScanLink(scanId);
      } else {
        console.log('Waiting for businesses to load before fetching scan');
      }
    }
  }, [searchParams, isLoadingBusinesses, businessGroups]);
  
  const adaptKeywordResults = (keywordResults: any[]): MapKeywordResult[] => {
    if (!keywordResults || !Array.isArray(keywordResults)) {
      console.log('Invalid keyword results:', keywordResults);
      return [];
    }
    
    return keywordResults.map(kr => {
      if (!kr.pins || !Array.isArray(kr.pins)) {
        console.log('Invalid pins for keyword:', kr.term);
        return {
          term: kr.term,
          avg_rank: kr.avg_rank || 0,
          pins: []
        };
      }
      
      return {
        term: kr.term,
        avg_rank: kr.avg_rank || 0,
        pins: kr.pins.map((pin: any) => ({
          lat: pin.lat,
          lng: pin.lng,
          rank: typeof pin.rank === 'number' ? pin.rank : 99, // Ensure rank is always a number
          found: pin.found === false ? false : true, // Ensure found is always a boolean
          error: pin.error, // Keep as string | undefined
          is_center: pin.is_center === true // Ensure is_center is always a boolean
        }))
      };
    });
  };

  const useScanDetails = (scanId: string | null, isV2Mode: boolean = false) => {
    const [detailedKeywordResults, setDetailedKeywordResults] = useState<MapKeywordResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    useEffect(() => {
      const fetchScanDetails = async () => {
        if (!scanId) {
          setDetailedKeywordResults([]);
          return;
        }
        
        try {
          setIsLoading(true);
          setError(null);
          
          if (isV2Mode) {
            // In v2 mode, scanId is actually an execution ID
            console.log(`[v2] Fetching execution details for executionId: ${scanId}`);
            const response = await axios.get(`${BACKEND_API_URL}/api/executions/${scanId}/`);
            const executionData = response.data;
            console.log('[v2] Execution details response:', executionData);
            
            // Check if keyword_results is already in the response, or build it from results_snapshot
            if (executionData.keyword_results && executionData.keyword_results.length > 0) {
              console.log('[v2] Found keyword_results in response:', executionData.keyword_results);
              const adaptedResults: MapKeywordResult[] = executionData.keyword_results.map((kr: any) => ({
                term: kr.keyword,
                avg_rank: kr.avg_rank || 0,
                pins: kr.pins.map((pin: any) => {
                  console.log('[v2] Processing pin:', pin);
                  return {
                    lat: ('lat' in pin ? pin.lat : pin.latitude),
                    lng: ('lng' in pin ? pin.lng : pin.longitude),
                    rank: typeof pin.rank === 'number' ? pin.rank : 99,
                    found: pin.found,
                    error: pin.error || undefined,
                    is_center: pin.is_center || false
                  };
                })
              }));
              console.log('[v2] Adapted execution results:', adaptedResults);
              console.log('[v2] Total pins across all keywords:', adaptedResults.reduce((sum, kr) => sum + kr.pins.length, 0));
              setDetailedKeywordResults(adaptedResults);
            } else if (executionData.results_snapshot) {
              console.log('[v2] Building from results_snapshot:', executionData.results_snapshot);
              // Build keyword_results from results_snapshot
              const adaptedResults: MapKeywordResult[] = [];
              for (const [keyword, resultData] of Object.entries(executionData.results_snapshot)) {
                const data = resultData as any;
                console.log(`[v2] Processing keyword "${keyword}" with ${data.pins ? data.pins.length : 0} pins`);
                adaptedResults.push({
                  term: keyword,
                  avg_rank: data.avg_rank || 0,
                  pins: (data.pins || []).map((pin: any) => ({
                    lat: pin.lat || pin.latitude,
                    lng: pin.lng || pin.longitude,
                    rank: typeof pin.rank === 'number' ? pin.rank : 99,
                    found: pin.found !== false,
                    error: pin.error || undefined,
                    is_center: pin.is_center || false
                  }))
                });
              }
              console.log('[v2] Adapted execution results from snapshot:', adaptedResults);
              console.log('[v2] Total pins from snapshot:', adaptedResults.reduce((sum, kr) => sum + kr.pins.length, 0));
              setDetailedKeywordResults(adaptedResults);
            } else {
              console.error('[v2] No keyword_results or results_snapshot in execution response');
              setDetailedKeywordResults([]);
              setError('No keyword results found');
            }
          } else {
            // Original scan fetching logic
            console.log(`Fetching scan details for scanId: ${scanId}`);
            const response = await axios.get(`${BACKEND_API_URL}/api/scans/${scanId}/`);
            console.log('Scan details response:', response.data);
            
            if (response.data && response.data.keyword_results) {
              const adaptedResults = adaptKeywordResults(response.data.keyword_results);
              console.log('Adapted keyword results:', adaptedResults);
              setDetailedKeywordResults(adaptedResults);
            } else {
              console.error('No keyword_results in scan details response');
              setDetailedKeywordResults([]);
              setError('No keyword results found');
            }
          }
        } catch (err) {
          console.error('Error fetching scan details:', err);
          setDetailedKeywordResults([]);
          setError('Failed to fetch scan details');
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchScanDetails();
    }, [scanId, isV2Mode]);
    
    return { detailedKeywordResults, isLoading, error };
  };
  
  const normalizePinCounts = (scan1Data: MapKeywordResult[], scan2Data: MapKeywordResult[]) => {
    if (!scan1Data || !scan2Data || scan1Data.length === 0 || scan2Data.length === 0) {
      return { normalizedScan1: scan1Data, normalizedScan2: scan2Data };
    }
    
    const normalizedScan1 = JSON.parse(JSON.stringify(scan1Data));
    const normalizedScan2 = JSON.parse(JSON.stringify(scan2Data));
    
    for (let i = 0; i < normalizedScan1.length; i++) {
      const keyword1 = normalizedScan1[i];
      const matchingKeyword2 = normalizedScan2.find((k: MapKeywordResult) => k.term === keyword1.term);
      
      if (matchingKeyword2) {
        const pins1 = keyword1.pins.filter((p: PinResult) => !p.is_center);
        const pins2 = matchingKeyword2.pins.filter((p: PinResult) => !p.is_center);
        
        if (pins1.length > pins2.length) {
          console.log(`Normalizing pins for keyword ${keyword1.term}: scan1 (${pins1.length} pins) > scan2 (${pins2.length} pins)`);
          
          const centerPin1 = keyword1.pins.find((p: PinResult) => p.is_center);
          
          const newPins: PinResult[] = [];
          
          if (centerPin1) {
            newPins.push(centerPin1);
          }
          
          pins2.forEach((pin2: PinResult) => {
            newPins.push(pin2);
          });
          
          keyword1.pins = newPins;
        } 
        else if (pins2.length > pins1.length) {
          console.log(`Normalizing pins for keyword ${matchingKeyword2.term}: scan2 (${pins2.length} pins) > scan1 (${pins1.length} pins)`);
          
          const centerPin2 = matchingKeyword2.pins.find((p: PinResult) => p.is_center);
          
          const newPins: PinResult[] = [];
          
          if (centerPin2) {
            newPins.push(centerPin2);
          }
          
          pins1.forEach((pin1: PinResult) => {
            newPins.push(pin1);
          });
          
          matchingKeyword2.pins = newPins;
        }
      }
    }
    
    return { normalizedScan1, normalizedScan2 };
  };
  
  // Log the selected scan IDs for debugging
  useEffect(() => {
    if (isV2) {
      console.log('[v2] Selected execution IDs:', {
        selectedScan1,
        selectedScan2,
        scan1Data: scans.find(s => s.uuid === selectedScan1),
        scan2Data: scans.find(s => s.uuid === selectedScan2)
      });
    }
  }, [selectedScan1, selectedScan2, isV2, scans]);

  const { 
    detailedKeywordResults: scan1KeywordResults, 
    isLoading: isLoadingScan1 
  } = useScanDetails(selectedScan1, isV2);
  
  const { 
    detailedKeywordResults: scan2KeywordResults, 
    isLoading: isLoadingScan2 
  } = useScanDetails(selectedScan2, isV2);
  
  const { normalizedScan1, normalizedScan2 } = useMemo(() => {
    return normalizePinCounts(scan1KeywordResults, scan2KeywordResults);
  }, [scan1KeywordResults, scan2KeywordResults]);
  
  const memoizedMapResults1 = useMemo(() => {
    if (!selectedScan1) return null;
    const scan = scans.find((s: ScanWithAvgRank) => s.uuid === selectedScan1);
    if (!scan) return null;
    
    if (isLoadingScan1) {
      return <div>Loading map data...</div>;
    }
    
    // Filter keyword results if a specific keyword is selected
    const filteredResults = selectedKeyword 
      ? normalizedScan1.filter((kr: MapKeywordResult) => kr.term.toLowerCase() === selectedKeyword.toLowerCase())
      : normalizedScan1;
    
    // Use execution date in v2 mode, creation date otherwise
    const displayDate = isV2 && (scan as any).executed_at 
      ? (scan as any).executed_at 
      : scan.created_at;
    
    return (
      <MapResults
        selectedKeyword={selectedKeyword || scan.keywords[0]}
        scanDate={`${formatDate(displayDate)} - ${formatTime(displayDate)}`}
        businessLocation={scan.business_location}
        keywordResults={filteredResults}
        hideKeywordFilters={true}
      />
    );
  }, [selectedScan1, scans, normalizedScan1, isLoadingScan1, selectedKeyword, isV2]);
  
  const memoizedMapResults2 = useMemo(() => {
    if (!selectedScan2) return null;
    const scan = scans.find((s: ScanWithAvgRank) => s.uuid === selectedScan2);
    if (!scan) return null;
    
    if (isLoadingScan2) {
      return <div>Loading map data...</div>;
    }
    
    // Filter keyword results if a specific keyword is selected
    const filteredResults = selectedKeyword 
      ? normalizedScan2.filter((kr: MapKeywordResult) => kr.term.toLowerCase() === selectedKeyword.toLowerCase())
      : normalizedScan2;
    
    // Use execution date in v2 mode, creation date otherwise
    const displayDate = isV2 && (scan as any).executed_at 
      ? (scan as any).executed_at 
      : scan.created_at;
    
    return (
      <MapResults
        selectedKeyword={selectedKeyword || scan.keywords[0]}
        scanDate={`${formatDate(displayDate)} - ${formatTime(displayDate)}`}
        businessLocation={scan.business_location}
        keywordResults={filteredResults}
        hideKeywordFilters={true}
      />
    );
  }, [selectedScan2, scans, normalizedScan2, isLoadingScan2, selectedKeyword, isV2]);

  useEffect(() => {
    fetchBusinesses();
  }, []);

  const processScans = (apiScans: Scan[]) => {
    console.log('Starting processScans with scans:', apiScans);
    if (!apiScans || !Array.isArray(apiScans)) {
      console.error('Invalid apiScans:', apiScans);
      return;
    }
    
    try {
      console.log('Mapping scans to formatted scans');
      const formattedScans = apiScans.map((item: Scan) => {
        console.log('Processing scan item:', item);
        const keywords = typeof item.keywords === 'string' 
          ? item.keywords.split(',') 
          : item.keywords || [];
        
        console.log('Keywords for scan:', keywords);
        
        let status = item.status as 'completed' | 'in-progress' | 'failed';
        if (status !== 'completed' && status !== 'in-progress' && status !== 'failed') {
          status = 'completed'; // Default to failed for any unrecognized status
        }
        
        console.log('Business location data:', item.business);
        
        console.log('Original keyword_results:', item.keyword_results);
        
        const formattedScan: ScanWithAvgRank = {
          uuid: item.uuid,
          url: item.business?.url || '',
          status: status,
          created_at: item.created_at,
          completed_at: item.completed_at || null,
          executed_at: (item as any).executed_at, // Preserve executed_at for v2 mode
          scanType: item.scan_type || '',
          frequency: null,
          nextScanDate: null,
          radius: item.radius || 0,
          keywords: Array.isArray(keywords) ? keywords : [],
          pinCount: item.pin_count || 0,
          keyword_results: item.keyword_results || [],
          business_location: item.business && item.business.latitude !== null && item.business.longitude !== null && item.business.latitude !== undefined && item.business.longitude !== undefined ? {
            lat: item.business.latitude,
            lng: item.business.longitude,
            name: item.business.name || item.business.url || 'Business Location',
            url: item.business.url || ''
          } : undefined,
          avg_rank: item.avg_rank
        };
        
        console.log('Formatted scan:', formattedScan);
        return formattedScan;
      });
      
      console.log('Sorting scans by date');
      const sortedScans = formattedScans.sort((a: ScanWithAvgRank, b: ScanWithAvgRank) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      
      console.log('Setting scans state with sorted scans:', sortedScans);
      setScans(sortedScans);
      
      console.log('Filtering for completed scans');
      const completedScans = sortedScans.filter((scan: ScanWithAvgRank) => scan.status === 'completed');
      console.log('Completed scans count:', completedScans.length);
      
      if (completedScans.length >= 2) {
        console.log('Setting selected scans to first two completed scans');
        setSelectedScan1(completedScans[1].uuid);
        setSelectedScan2(completedScans[0].uuid);
      } else if (completedScans.length === 1) {
        console.log('Setting selected scan1 to only completed scan');
        setSelectedScan1(completedScans[0].uuid);
        setSelectedScan2(null);
      } else {
        console.log('No completed scans found');
        setSelectedScan1(null);
        setSelectedScan2(null);
      }
      
      console.log('Calculating stats from scans');
      calculateStats(sortedScans);
    } catch (err) {
      console.error('Error processing scans:', err);
      setError('Failed to process scans. Please try again.');
      setScans([]);
    }
  };

  const fetchBusinesses = async (): Promise<void> => {
    console.log('Starting fetchBusinesses');
    setIsLoadingBusinesses(true);
    setError(null);

    try {
      console.log('Fetching from:', `${BACKEND_API_URL}/api/businesses/`);
      const response = await axios.get(`${BACKEND_API_URL}/api/businesses/`);
      console.log('Businesses response:', response);
      console.log('Businesses response data:', response.data);
      console.log('Businesses response type:', Array.isArray(response.data) ? 'array' : typeof response.data);
      
      if (response.data && Array.isArray(response.data)) {
        console.log('Setting business groups, count:', response.data.length);
        
        // First, create a map to group businesses by CID
        const cidMap = new Map<string, any[]>();
        const nonCidBusinesses: any[] = [];
        
        response.data.forEach((group: any) => {
          const business = group.representative_business || group;
          const cid = business.cid || business.fid;
          
          if (cid) {
            if (!cidMap.has(cid)) {
              cidMap.set(cid, []);
            }
            cidMap.get(cid)!.push(group);
          } else {
            nonCidBusinesses.push(group);
          }
        });
        
        // Convert CID groups back to business groups format
        const cidBasedGroups = Array.from(cidMap.entries()).map(([cid, groups]) => {
          // Merge all scans from businesses with the same CID
          const allScans = groups.flatMap(g => g.scans || []);
          const representativeBusiness = groups[0].representative_business || groups[0];
          
          console.log(`CID Group ${cid}: ${groups.length} businesses, ${allScans.length} total scans`);
          
          return {
            place_id: cid, // Use CID as the identifier
            business_count: groups.length,
            representative_business: {
              ...representativeBusiness,
              cid: cid // Ensure CID is preserved
            },
            scans: allScans
          };
        });
        
        // Combine CID-based groups with non-CID businesses
        const allBusinessGroups = [...cidBasedGroups, ...nonCidBusinesses];
        
        // In v2 mode we need to filter for businesses with recurring scans that have 2+ executions
        // In legacy mode, we filter for businesses with 2+ completed scans
        let filteredBusinessGroups: any[] = [];

        if (isV2) {
          // Filter businesses that have recurring scans with 2+ executions
          const qualificationChecks = allBusinessGroups.map(async (group: any) => {
            const recurringScans = (group.scans || []).filter(
              (scan: any) => (scan.scan_type || scan.scanType) === 'repeating'
            );

            if (recurringScans.length === 0) {
              // No recurring scans in this business, disqualify
              return null;
            }

            // For each recurring scan, check if it has executions
            // We'll use the new executions API endpoint
            for (const scan of recurringScans) {
              try {
                const execResponse = await axios.get(
                  `${BACKEND_API_URL}/api/executions/?scan=${scan.uuid}&page_size=1`
                );
                
                // Check the count from the response
                if (execResponse.data && execResponse.data.count >= 2) {
                  // This business qualifies – at least one scan has ≥2 executions
                  return group;
                }
              } catch (err) {
                console.error('Failed to fetch executions for scan', scan.uuid, err);
              }
            }

            // No recurring scan with ≥2 executions found
            return null;
          });

          const qualifiedGroups = await Promise.all(qualificationChecks);
          filteredBusinessGroups = qualifiedGroups.filter(Boolean) as any[];
        } else {
          // Original behaviour – require at least two completed scans
          filteredBusinessGroups = allBusinessGroups.filter((group: any) => {
            const completedScans = group.scans?.filter((scan: any) => scan.status === 'completed') || [];
            return completedScans.length >= 2;
          });
        }
        
        setBusinessGroups(filteredBusinessGroups);
        
        if (filteredBusinessGroups.length > 0) {
          const firstGroup = filteredBusinessGroups[0];
          console.log('First group:', firstGroup);
          setSelectedBusinessGroup(firstGroup);
          
          // In v2 mode, always fetch executions instead of using scan configs
          if (isV2) {
            console.log('[v2] Fetching executions for first business:', firstGroup.representative_business.uuid);
            fetchScansForBusiness(firstGroup.representative_business.uuid);
          } else if (firstGroup.scans && Array.isArray(firstGroup.scans)) {
            console.log('Processing scans from first group, count:', firstGroup.scans.length);
            processScans(firstGroup.scans);
          } else {
            console.log('No scans in first group, fetching scans for business:', firstGroup.representative_business.uuid);
            fetchScansForBusiness(firstGroup.representative_business.uuid);
          }
        } else {
          console.log('No business groups found');
          setError(isV2 ? 'No businesses found with recurring scans having 2+ executions.' : 'No businesses found with at least two completed scans.');
        }
      } else if (response.data && response.data.results && Array.isArray(response.data.results)) {
        console.log('Legacy API format detected, handling results array');
        const legacyBusinesses = response.data.results.map((business: Business) => ({
          place_id: null,
          business_count: 1,
          representative_business: business,
          scans: []
        }));
        setBusinessGroups(legacyBusinesses);
        
        if (legacyBusinesses.length > 0) {
          setSelectedBusinessGroup(legacyBusinesses[0]);
          fetchScansForBusiness(legacyBusinesses[0].representative_business.uuid);
        }
      } else {
        console.error('Unexpected API response format for businesses:', response.data);
        setError('Failed to load businesses. Unexpected data format.');
      }
    } catch (err) {
      console.error('Error fetching businesses:', err);
      setError('Failed to load businesses. Please try again.');
    } finally {
      setIsLoadingBusinesses(false);
    }
  };

  const fetchScansForBusiness = async (businessId: string) => {
    if (!businessId) return;
    
    setIsLoadingScans(true);
    setError(null);
    
    try {
      if (isV2) {
        // In v2 mode, fetch executions directly from the executions API
        console.log('[v2] Fetching executions for business:', businessId);
        const executionsResponse = await axios.get(
          `${BACKEND_API_URL}/api/executions/?business=${businessId}&ordering=-executed_at&page_size=100`
        );
        
        console.log('[v2] Executions API response:', executionsResponse.data);
        
        if (executionsResponse.data && executionsResponse.data.results && Array.isArray(executionsResponse.data.results)) {
          // Filter out executions without meaningful data
          const validExecutions = executionsResponse.data.results.filter((exec: any) => {
            // Only include executions that have results
            return exec.total_results > 0 || exec.pin_count > 0;
          });
          
          console.log(`[v2] Found ${validExecutions.length} valid executions out of ${executionsResponse.data.results.length} total`);
          
          // Transform executions to scan-like format for compatibility
          const executions = validExecutions.map((exec: any) => {
            console.log('[v2] Processing execution:', {
              id: exec.id,
              executed_at: exec.executed_at,
              avg_rank: exec.avg_rank,
              total_results: exec.total_results,
              found_results: exec.found_results,
              keywords: exec.keywords
            });
            
            return {
              uuid: exec.id, // Use execution ID as uuid for v2
              business: exec.business,
              status: 'completed',
              created_at: exec.scan_created_at || exec.created_at, // Use scan creation date if available
              completed_at: exec.executed_at,
              executed_at: exec.executed_at, // Execution date for display
              scan_type: exec.scan_type || 'repeating',
              radius: exec.radius || (exec.pin_count > 20 ? 50 : 10),
              pin_count: exec.pin_count,
              keyword_results: [], // Will be populated when fetching details
              keywords: exec.keywords,
              avg_rank: exec.avg_rank,
              business_location: exec.business ? {
                lat: exec.business.latitude,
                lng: exec.business.longitude,
                name: exec.business.name || exec.business.url || 'Business Location',
                url: exec.business.url || ''
              } : undefined,
              _scanUuid: exec.scan_uuid,
              _executionId: exec.id
            };
          });
          
          console.log('[v2] Executions fetched:', executions.length);
          
          if (executions.length > 0) {
            processScans(executions);
          } else {
            console.log('[v2] No executions found for business');
            setScans([]);
          }
        } else {
          console.log('[v2] No executions found for business');
          setScans([]);
        }
      } else {
        // Original scan fetching logic
        const response = await axios.get(`${BACKEND_API_URL}/api/scans/?business=${businessId}`);
        console.log('Scans response for business:', response.data);
        
        if (response.data && response.data.results && Array.isArray(response.data.results)) {
          const scanDetailsPromises = response.data.results.map(async (scan: any) => {
            try {
              console.log(`Fetching detailed data for scan: ${scan.uuid}`);
              const detailResponse = await axios.get(`${BACKEND_API_URL}/api/scans/${scan.uuid}/`);
              console.log('Scan detail response:', detailResponse.data);
              return detailResponse.data;
            } catch (detailError) {
              console.error(`Error fetching details for scan ${scan.uuid}:`, detailError);
              return scan; // Return original scan if detail fetch fails
            }
          });
          
          const detailedScans = await Promise.all(scanDetailsPromises);
          console.log('All detailed scans:', detailedScans);
          
          const formattedScans = detailedScans.map((item: any) => {
          const keywords = typeof item.keywords === 'string' ? item.keywords.split(',') : item.keywords;
          
          let status = item.status as 'completed' | 'in-progress' | 'failed';
          if (status !== 'completed' && status !== 'in-progress' && status !== 'failed') {
            status = 'completed'; // Default to failed for any unrecognized status
          }
          
          console.log('Processing detailed scan with keyword_results:', item.keyword_results);
          
          const formattedScan: ScanWithAvgRank = {
            uuid: item.uuid,
            url: item.business?.url || '',
            status: status,
            created_at: item.created_at,
            completed_at: item.completed_at || null,
            scanType: item.scan_type || '',
            frequency: null,
            nextScanDate: null,
            radius: item.radius || 0,
            keywords: Array.isArray(keywords) ? keywords : [],
            pinCount: item.pin_count || 0,
            keyword_results: item.keyword_results || [],
            business_location: item.business ? {
              lat: item.business.latitude,
              lng: item.business.longitude,
              name: item.business.name || item.business.url || 'Business Location',
              url: item.business.url || ''
            } : undefined,
            avg_rank: item.avg_rank
          };
          
          return formattedScan;
        });
        
        const sortedScans = formattedScans.sort((a: ScanWithAvgRank, b: ScanWithAvgRank) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        
        setScans(sortedScans);
        
        const completedScans = sortedScans.filter((scan: ScanWithAvgRank) => scan.status === 'completed');
        if (completedScans.length >= 2) {
          setSelectedScan1(completedScans[1].uuid);
          setSelectedScan2(completedScans[0].uuid);
        } else if (completedScans.length === 1) {
          setSelectedScan1(completedScans[0].uuid);
          setSelectedScan2(null);
        } else {
          setSelectedScan1(null);
          setSelectedScan2(null);
        }
        
        calculateStats(sortedScans);
        
        } else {
          console.error('Unexpected API response format for scans');
          setError('Failed to load scans. Unexpected data format.');
          setScans([]);
        }
      }
    } catch (err) {
      console.error('Error fetching scans:', err);
      setError('Failed to load scans. Please try again.');
      setScans([]);
    } finally {
      setIsLoadingScans(false);
    }
  };
  
  const calculateStats = (scans: ScanWithAvgRank[]) => {
    console.log('[Stats] Calculating stats for', scans.length, 'items, isV2:', isV2);
    console.log('[Stats] Raw scans data:', scans);
    
    // In v2 mode, all items are already completed executions
    // In v1 mode, filter by status
    const completedScans = isV2 ? scans : scans.filter(scan => scan.status === 'completed');
    console.log('[Stats] Completed items:', completedScans.length);
    
    // Log the data structure for debugging
    if (completedScans.length > 0) {
      console.log('[Stats] Sample item:', {
        uuid: completedScans[0].uuid,
        executed_at: (completedScans[0] as any).executed_at,
        created_at: completedScans[0].created_at,
        avg_rank: completedScans[0].avg_rank,
        status: completedScans[0].status,
        keyword_results: completedScans[0].keyword_results
      });
      
      // Log all items' dates and avg_rank values
      completedScans.forEach((scan, index) => {
        console.log(`[Stats] Item ${index}:`, {
          executed_at: (scan as any).executed_at,
          created_at: scan.created_at,
          avg_rank: scan.avg_rank
        });
      });
    }
    
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    console.log('[Stats] Current month/year:', currentMonth + 1, '/', currentYear);
    
    // In v2 mode, use executed_at; otherwise use created_at
    const currentMonthScans = completedScans.filter((scan: ScanWithAvgRank) => {
      const dateToUse = isV2 && (scan as any).executed_at ? (scan as any).executed_at : scan.created_at;
      const scanDate = new Date(dateToUse);
      const isCurrentMonth = scanDate.getMonth() === currentMonth && scanDate.getFullYear() === currentYear;
      if (isCurrentMonth) {
        console.log('[Stats] Found current month item:', {
          date: dateToUse,
          avg_rank: scan.avg_rank
        });
      }
      return isCurrentMonth;
    });
    console.log('[Stats] Current month items:', currentMonthScans.length);
    
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    const prevMonthScans = completedScans.filter((scan: ScanWithAvgRank) => {
      const dateToUse = isV2 && (scan as any).executed_at ? (scan as any).executed_at : scan.created_at;
      const scanDate = new Date(dateToUse);
      return scanDate.getMonth() === prevMonth && scanDate.getFullYear() === prevYear;
    });
    
    const totalScans = currentMonthScans.length;
    const prevTotalScans = prevMonthScans.length;
    const scanChange = prevTotalScans > 0 ? totalScans - prevTotalScans : 0;
    
    let totalRanking = 0;
    let rankCount = 0;
    
    currentMonthScans.forEach((scan: ScanWithAvgRank) => {
      // Use the scan's overall avg_rank if available
      if (typeof scan.avg_rank === 'number' && scan.avg_rank > 0) {
        totalRanking += scan.avg_rank;
        rankCount++;
      } else if (scan.keyword_results && scan.keyword_results.length > 0) {
        // Fall back to calculating from keyword results
        let scanTotal = 0;
        let scanKeywordCount = 0;
        
        scan.keyword_results.forEach((result: KeywordResult) => {
          if (typeof result.avg_rank === 'number' && result.avg_rank > 0) {
            scanTotal += result.avg_rank;
            scanKeywordCount++;
          }
        });
        
        if (scanKeywordCount > 0) {
          const scanAvg = scanTotal / scanKeywordCount;
          totalRanking += scanAvg;
          rankCount++;
        }
      }
    });
    
    const avgRanking = rankCount > 0 ? parseFloat((totalRanking / rankCount).toFixed(1)) : 0;
    console.log('[Stats] Average ranking:', avgRanking, 'from', rankCount, 'items with total:', totalRanking);
    
    let prevTotalRanking = 0;
    let prevRankCount = 0;
    
    prevMonthScans.forEach((scan: ScanWithAvgRank) => {
      // Use the scan's overall avg_rank if available
      if (typeof scan.avg_rank === 'number' && scan.avg_rank > 0) {
        prevTotalRanking += scan.avg_rank;
        prevRankCount++;
      } else if (scan.keyword_results && scan.keyword_results.length > 0) {
        // Fall back to calculating from keyword results
        let scanTotal = 0;
        let scanKeywordCount = 0;
        
        scan.keyword_results.forEach((result: KeywordResult) => {
          if (typeof result.avg_rank === 'number' && result.avg_rank > 0) {
            scanTotal += result.avg_rank;
            scanKeywordCount++;
          }
        });
        
        if (scanKeywordCount > 0) {
          const scanAvg = scanTotal / scanKeywordCount;
          prevTotalRanking += scanAvg;
          prevRankCount++;
        }
      }
    });
    
    const prevAvgRanking = prevRankCount > 0 ? prevTotalRanking / prevRankCount : 0;
    const rankingChange = prevAvgRanking > 0 ? parseFloat((prevAvgRanking - avgRanking).toFixed(1)) : 0;
    
    
    const newStats = {
      totalScans,
      avgRanking,
      scanChange,
      rankingChange
    };
    console.log('[Stats] Setting stats:', newStats);
    setStats(newStats);
  };

  const updateKeywordProgress = (scans: ScanWithAvgRank[], keyword: string) => {
    const progress: {[scanId: string]: KeywordResult[]} = {};
    
    const completedScans = scans
      .filter((scan: ScanWithAvgRank) => scan.status === 'completed')
      .sort((a: ScanWithAvgRank, b: ScanWithAvgRank) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    
    completedScans.forEach((scan: ScanWithAvgRank) => {
      const keywordResult = scan.keyword_results?.find((result: KeywordResult) => result.term.toLowerCase() === keyword.toLowerCase());
      if (keywordResult) {
        progress[scan.uuid] = [keywordResult];
      }
    });
    
    setKeywordProgress(progress);
  };

  const handleBusinessChange = (businessGroupId: string) => {
    const group = businessGroups.find(group => group.place_id === businessGroupId || 
      (businessGroupId === 'null' && group.place_id === null));
    
    if (group && group !== selectedBusinessGroup) {
      setSelectedBusinessGroup(group);
      
      // In v2 mode, always fetch executions
      // In regular mode, use scans from group if available
      if (isV2) {
        fetchScansForBusiness(group.representative_business.uuid);
      } else if (group.scans && Array.isArray(group.scans)) {
        processScans(group.scans);
      } else {
        fetchScansForBusiness(group.representative_business.uuid);
      }
    }
  };
  
  const handleScan1Change = (scanId: string) => {
    setSelectedScan1(scanId);
  };

  const handleScan2Change = (scanId: string) => {
    setSelectedScan2(scanId);
  };
  
  const formatScanName = (scan: ScanWithAvgRank) => {
    if (isV2) {
      // In v2 mode, show execution date (when it ran)
      const dateToShow = (scan as any).executed_at || scan.completed_at || scan.created_at;
      return `Run - ${formatDate(dateToShow)} - ${formatTime(dateToShow)}`;
    }
    // In regular mode, show scan creation date
    return `Scan - ${formatDate(scan.created_at)} - ${formatTime(scan.created_at)}`;
  };

  const handleKeywordSelect = (keyword: string | null) => {
    setSelectedKeyword(keyword);
    
    // Get filtered scans based on the new keyword
    const filteredScans = scans.filter((scan: ScanWithAvgRank) => {
      if (scan.status !== 'completed') return false;
      if (keyword) {
        return scan.keywords.some((k: string) => k.toLowerCase() === keyword.toLowerCase());
      }
      return true;
    });
    
    // Sort by date (newest first)
    const sortedFilteredScans = filteredScans.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    if (sortedFilteredScans.length >= 2) {
      // Automatically select the two most recent scans
      // Newer scan as "After" (scan2), older scan as "Before" (scan1)
      setSelectedScan2(sortedFilteredScans[0].uuid); // Most recent
      setSelectedScan1(sortedFilteredScans[1].uuid); // Second most recent
    } else if (sortedFilteredScans.length === 1) {
      // Only one scan available
      setSelectedScan1(sortedFilteredScans[0].uuid);
      setSelectedScan2(null);
    } else {
      // No scans match the keyword
      setSelectedScan1(null);
      setSelectedScan2(null);
    }
    
    if (keyword) {
      updateKeywordProgress(scans, keyword);
    }
  };

  const getAllKeywords = () => {
    const keywordSet = new Set<string>();
    scans.forEach((scan: ScanWithAvgRank) => {
      scan.keywords.forEach((keyword: string) => keywordSet.add(keyword));
    });
    return Array.from(keywordSet);
  };

  const getFilteredScans = (excludeScanId?: string) => {
    return scans.filter((scan: ScanWithAvgRank) => {
      // Filter by status
      if (scan.status !== 'completed') return false;
      
      // Filter by excluded scan ID
      if (excludeScanId && scan.uuid === excludeScanId) return false;
      
      // Filter by keyword if one is selected
      if (selectedKeyword) {
        return scan.keywords.some((k: string) => k.toLowerCase() === selectedKeyword.toLowerCase());
      }
      
      return true;
    });
  };

  const calculateTopImprovements = () => {
    if (!scan1KeywordResults || !scan2KeywordResults || 
        scan1KeywordResults.length === 0 || scan2KeywordResults.length === 0) {
      return [];
    }
    
    const newerResults = normalizedScan1;
    const olderResults = normalizedScan2;
    
    const improvements = [];
    
    for (const newResult of newerResults) {
      const oldResult = olderResults.find((r: MapKeywordResult) => r.term === newResult.term);
      
      if (oldResult && newResult.avg_rank < oldResult.avg_rank) {
        improvements.push({
          keyword: newResult.term,
          newRank: newResult.avg_rank,
          oldRank: oldResult.avg_rank,
          improvement: oldResult.avg_rank - newResult.avg_rank
        });
      }
    }
    
    return improvements
      .sort((a, b) => b.improvement - a.improvement)
      .slice(0, 3);
  };
  
  const handlePasteScanLink = (input: string) => {
    let scanId = input;
    
    if (input.includes('/history/')) {
      const parts = input.split('/history/');
      scanId = parts[parts.length - 1];
    }
    
    scanId = scanId.split('?')[0].split('#')[0];
    
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(scanId)) {
      toast({
        title: "Invalid scan ID",
        description: "Please enter a valid scan ID or link from the history page",
        variant: "destructive"
      });
      return;
    }
    
    fetchScanById(scanId);
  };
  
  const fetchScanById = async (scanId: string) => {
    try {
      setIsLoadingScans(true);
      setError(null);
      
      console.log('Fetching scan by ID:', scanId);
      const response = await axios.get(`${BACKEND_API_URL}/api/scans/${scanId}/`);
      if (!response.data) {
        throw new Error("No scan data returned");
      }
      
      console.log('Scan data:', response.data);
      const businessId = response.data.business?.uuid;
      if (businessId) {
        if (businessGroups.length === 0) {
          console.log('No business groups loaded yet, fetching businesses first');
          await fetchBusinesses();
        }
        
        // First try to match by CID
        const scanBusinessCid = response.data.business?.cid || response.data.business?.fid;
        let matchingGroup = null;
        
        if (scanBusinessCid) {
          matchingGroup = businessGroups.find(group => {
            const groupCid = group.representative_business.cid || group.representative_business.fid;
            return groupCid === scanBusinessCid || group.place_id === scanBusinessCid;
          });
        }
        
        // If no CID match, try UUID matching
        if (!matchingGroup) {
          matchingGroup = businessGroups.find(group => 
            group.representative_business.uuid === businessId ||
            (group.scans?.some(scan => scan.business?.uuid === businessId))
          );
        }
        
        // Finally, try name matching
        if (!matchingGroup && response.data.business?.name) {
          console.log('Trying to find business by name:', response.data.business.name);
          matchingGroup = businessGroups.find(group => 
            group.representative_business.name === response.data.business.name ||
            (group.scans?.some(scan => scan.business?.name === response.data.business.name))
          );
        }
        
        if (matchingGroup) {
          console.log('Found matching business group:', matchingGroup);
          setSelectedBusinessGroup(matchingGroup);
          
          await fetchScansForBusiness(businessId);
          
          setSelectedScan1(scanId);
          
          toast({
            title: "Scan loaded",
            description: "Scan has been loaded successfully"
          });
        } else {
          console.error('No matching business group found for business ID:', businessId);
          throw new Error("This scan is for a business that's not in your list");
        }
      } else {
        console.error('No business ID found in scan data');
        throw new Error("Invalid scan data: no business information found");
      }
    } catch (err) {
      console.error("Error fetching scan by ID:", err);
      toast({
        title: "Error loading scan",
        description: "Failed to load the scan. Please check the ID and try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingScans(false);
    }
  };

  try {
    console.log('Rendering success page with businessGroups:', businessGroups);
    console.log('Selected business group:', selectedBusinessGroup);
    console.log('Scans:', scans);
    
    return (
      <>
        <VerificationBadge />
        <div className="space-y-4">
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4 mx-4 mb-6 mt-4">
          <div className="flex items-center">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-1">
                <PieChart className="h-5 w-5 text-blue-600" />
                <h1 className="text-xl font-semibold text-blue-900"> (BETA) Before / After Scans</h1>
              </div>
              <p className="text-blue-700 text-sm ml-8">
                Use this to close more deals. (Free to use while in beta - feedback appreciated!)
              </p>
            </div>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 mx-4 rounded relative">
            {error}
          </div>
        )}

        {/* Business and Scan Selectors */}
        <div className="space-y-4 px-4">
          {/* Business Selector */}
          {isLoadingBusinesses ? (
            <div className="h-10 w-64 bg-gray-200 rounded animate-pulse"></div>
          ) : businessGroups.length > 0 ? (
            <div className="w-full max-w-md">
              <label className="text-sm font-medium text-gray-700 mb-1 block">Select Business</label>
              <Select 
                value={selectedBusinessGroup ? (selectedBusinessGroup.place_id || 'null') : undefined} 
                onValueChange={handleBusinessChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a business" />
                </SelectTrigger>
                <SelectContent position="popper" sideOffset={5}>
                  {businessGroups.map((group: BusinessGroup) => (
                    <SelectItem key={group.place_id || 'null'} value={group.place_id || 'null'}>
                      {group.representative_business.name || group.representative_business.url}
                      {group.business_count > 1 && ` (${group.business_count} businesses)`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          
          {/* Scan Selectors */}
          {!isLoadingScans && (
            <div className="flex flex-col md:flex-row gap-4 mt-2">
              {/* Left Side - Scan 1 (Before) */}
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700 mb-1 block">Before</label>
                <Select 
                  value={selectedScan1 || undefined} 
                  onValueChange={handleScan1Change}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={isV2 ? "Select a run" : "Select a scan"} />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={5}>
                    {getFilteredScans().map((scan: ScanWithAvgRank) => {
                      const isSelected = scan.uuid === selectedScan1;
                      const displayKeywords = scan.keywords.slice(0, 2).join(', ');
                      const hasMoreKeywords = scan.keywords.length > 2;
                      
                      return (
                        <SelectItem key={scan.uuid} value={scan.uuid} textValue={formatScanName(scan)}>
                          <div className="flex flex-col">
                            <span>{formatScanName(scan)}</span>
                            {!isSelected && scan.keywords.length > 0 && (
                              <span className="text-xs text-gray-500 mt-0.5">
                                Keywords: {displayKeywords}{hasMoreKeywords && '...'}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      );
                    })}
                    {getFilteredScans().length === 0 && (
                      <div className="px-2 py-3 text-sm text-gray-500 text-center">
                        {isV2 ? 'No runs found' : 'No scans found'} {selectedKeyword ? `with keyword "${selectedKeyword}"` : ''}
                      </div>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-1">
                  {isV2 ? "At least two runs are needed to compare results over time." : "At least two scans are needed to compare results over time."}
                </p>
                {selectedScan1 && (
                  <button 
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200 flex items-center mt-2"
                    onClick={() => {
                      const url = buildSuccessUrl(selectedScan1);
                      navigator.clipboard.writeText(`${window.location.origin}${url}`);
                      toast({
                        title: "URL copied to clipboard",
                        description: isV2 ? "Share this link to view this run" : "Share this link to view this scan",
                      });
                    }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="mr-1" viewBox="0 0 16 16">
                      <path d="M4.715 6.542 3.343 7.914a3 3 0 1 0 4.243 4.243l1.828-1.829A3 3 0 0 0 8.586 5.5L8 6.086a1.002 1.002 0 0 0-.154.199 2 2 0 0 1 .861 3.337L6.88 11.45a2 2 0 1 1-2.83-2.83l.793-.792a4.018 4.018 0 0 1-.128-1.287z"/>
                      <path d="M6.586 4.672A3 3 0 0 0 7.414 9.5l.775-.776a2 2 0 0 1-.896-3.346L9.12 3.55a2 2 0 1 1 2.83 2.83l-.793.792c.112.42.155.855.128 1.287l1.372-1.372a3 3 0 1 0-4.243-4.243L6.586 4.672z"/>
                    </svg>
                    Share
                  </button>
                )}
              </div>
              
              {/* Right Side - Scan 2 (After) */}
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700 mb-1 block">After</label>
                <Select 
                  value={selectedScan2 || undefined} 
                  onValueChange={handleScan2Change}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={isV2 ? "Select a run" : "Select a scan"} />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={5}>
                    {getFilteredScans(selectedScan1 || undefined).map((scan: ScanWithAvgRank) => {
                      const isSelected = scan.uuid === selectedScan2;
                      const displayKeywords = scan.keywords.slice(0, 2).join(', ');
                      const hasMoreKeywords = scan.keywords.length > 2;
                      
                      return (
                        <SelectItem key={scan.uuid} value={scan.uuid} textValue={formatScanName(scan)}>
                          <div className="flex flex-col">
                            <span>{formatScanName(scan)}</span>
                            {!isSelected && scan.keywords.length > 0 && (
                              <span className="text-xs text-gray-500 mt-0.5">
                                Keywords: {displayKeywords}{hasMoreKeywords && '...'}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      );
                    })}
                    {getFilteredScans(selectedScan1 || undefined).length === 0 && (
                      <div className="px-2 py-3 text-sm text-gray-500 text-center">
                        {isV2 ? 'No other runs found' : 'No other scans found'} {selectedKeyword ? `with keyword "${selectedKeyword}"` : ''}
                      </div>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-1">
                  {isV2 ? "At least two runs are needed to compare results over time." : "At least two scans are needed to compare results over time."}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Stats Cards - Commented out until calculations are fixed */}
        {/* {!isLoadingScans && scans.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-6">
                <h3 className="text-sm font-medium text-gray-500">{isV2 ? 'Total Executions' : 'Total Scans'}</h3>
                <div className="mt-2 flex items-baseline">
                  <p className="text-4xl font-semibold">{stats.totalScans}</p>
                  <p className="ml-2 text-sm text-gray-500">
                    {stats.scanChange > 0 ? (
                      <span className="text-green-500 flex items-center">
                        <ArrowUp className="h-3 w-3 mr-1" />
                        {stats.scanChange}
                      </span>
                    ) : stats.scanChange < 0 ? (
                      <span className="text-red-500 flex items-center">
                        <ArrowDown className="h-3 w-3 mr-1" />
                        {Math.abs(stats.scanChange)}
                      </span>
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </p>
                </div>
                <p className="text-xs text-gray-500 mt-1">vs. last month</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <h3 className="text-sm font-medium text-gray-500">Average Ranking</h3>
                <div className="mt-2 flex items-baseline">
                  <p className="text-4xl font-semibold">{stats.avgRanking}</p>
                  <p className="ml-2 text-sm text-gray-500">
                    {stats.rankingChange > 0 ? (
                      <span className="text-green-500 flex items-center">
                        <ArrowUp className="h-3 w-3 mr-1" />
                        {stats.rankingChange}
                      </span>
                    ) : stats.rankingChange < 0 ? (
                      <span className="text-red-500 flex items-center">
                        <ArrowDown className="h-3 w-3 mr-1" />
                        {Math.abs(stats.rankingChange)}
                      </span>
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </p>
                </div>
                <p className="text-xs text-gray-500 mt-1">vs. last month</p>
              </CardContent>
            </Card>
          </div>
        )} */}
      
        {/* Maps */}
        {!isLoadingScans && scans.length > 0 && (
          <div className="space-y-6">
            {/* Keyword Selector */}
            {getAllKeywords().length > 0 && (
              <div className="p-4 mx-4 bg-gray-50 rounded-lg shadow-sm mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-gray-700">Filter by keyword:</span>
                  <span className="text-xs text-gray-500">(Only shows scans containing selected keyword)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleKeywordSelect(null)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      selectedKeyword === null
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    All Keywords
                  </button>
                  {getAllKeywords().map((keyword) => (
                    <button
                      key={keyword}
                      onClick={() => handleKeywordSelect(keyword)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        selectedKeyword === keyword
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {keyword}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 px-4">
              {/* Left Side - Map 1 */}
              <div>
                {selectedScan1 ? (
                  <Card className="overflow-hidden">
                    <CardContent className="p-0">
                      <div className="h-[700px] relative">
                        {/* Scan date display in top left */}
                        {selectedScan1 && (
                          <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2">
                            <span className="text-sm font-medium text-gray-700">
                              {(() => {
                                const scan = scans.find(s => s.uuid === selectedScan1);
                                const displayDate = isV2 && scan && (scan as any).executed_at 
                                  ? (scan as any).executed_at 
                                  : scan?.created_at || '';
                                return `${formatDate(displayDate)} - ${formatTime(displayDate)}`;
                              })()}
                            </span>
                          </div>
                        )}
                        
                        {/* Lock/Unlock button */}
                        <div className="absolute top-4 right-4 z-10">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="bg-white hover:bg-gray-100 text-gray-700"
                            onClick={() => setIsMap1Locked(!isMap1Locked)}
                            type="button"
                          >
                            {isMap1Locked ? (
                              <>
                                <Lock className="mr-2 h-4 w-4" />
                                Unlock Map
                              </>
                            ) : (
                              <>
                                <Unlock className="mr-2 h-4 w-4" />
                                Lock Map
                              </>
                            )}
                          </Button>
                        </div>
                        
                        {/* Map interaction blocker */}
                        {isMap1Locked && (
                          <div 
                            className="absolute inset-0 z-[5]" 
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            onWheel={(e) => e.stopPropagation()}
                          />
                        )}
                        
                        {memoizedMapResults1}
                        
                        {/* Verified by LocalRank overlay */}
                        <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2">
                            <span className="text-[12px] font-medium text-gray-600 flex items-center justify-center gap-1">
                                <CheckCircle className="h-3 w-3 text-green-600" />
                                <span>
                                Verified by{' '}
                                <a href="http://localrank.so/" target="_blank" rel="dofollow noreferrer" className="text-blue-600 hover:underline font-semibold">localrank.so</a>
                                </span>
                            </span>
                        </div>
                      </div>
                      <div className="p-3 border-t">
                        <div className="flex flex-col space-y-2">
                          <div className="flex items-center justify-center">
                            <input
                              type="text"
                              placeholder="Paste scan link or ID"
                              className="px-3 py-1.5 text-sm border rounded-l-md w-full max-w-xs"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handlePasteScanLink(e.currentTarget.value);
                                  e.currentTarget.value = '';
                                }
                              }}
                            />
                            <button
                              className="px-3 py-1.5 bg-blue-600 text-white rounded-r-md text-sm hover:bg-blue-700"
                              onClick={(e) => {
                                const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                handlePasteScanLink(input.value);
                                input.value = '';
                              }}
                            >
                              Load
                            </button>
                          </div>
                          <a 
                            href={`/history/${selectedScan1}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:text-blue-800 inline-flex items-center justify-center transition-colors"
                          >
                            {isV2 ? 'View Full Run History' : 'View Full Scan History'}
                            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="p-6 text-center">
                      <p className="text-gray-500">Select a scan to view map</p>
                    </CardContent>
                  </Card>
                )}
              </div>
              
              {/* Right Side - Map 2 */}
              <div>
                {selectedScan2 ? (
                  <Card className="overflow-hidden">
                    <CardContent className="p-0">
                      <div className="h-[700px] relative">
                        {/* Scan date display in top left */}
                        {selectedScan2 && (
                          <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2">
                            <span className="text-sm font-medium text-gray-700">
                              {(() => {
                                const scan = scans.find(s => s.uuid === selectedScan2);
                                const displayDate = isV2 && scan && (scan as any).executed_at 
                                  ? (scan as any).executed_at 
                                  : scan?.created_at || '';
                                return `${formatDate(displayDate)} - ${formatTime(displayDate)}`;
                              })()}
                            </span>
                          </div>
                        )}
                        
                        {/* Lock/Unlock button */}
                        <div className="absolute top-4 right-4 z-10">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="bg-white hover:bg-gray-100 text-gray-700"
                            onClick={() => setIsMap2Locked(!isMap2Locked)}
                            type="button"
                          >
                            {isMap2Locked ? (
                              <>
                                <Lock className="mr-2 h-4 w-4" />
                                Unlock Map
                              </>
                            ) : (
                              <>
                                <Unlock className="mr-2 h-4 w-4" />
                                Lock Map
                              </>
                            )}
                          </Button>
                        </div>
                        
                        {/* Map interaction blocker */}
                        {isMap2Locked && (
                          <div 
                            className="absolute inset-0 z-[5]" 
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            onWheel={(e) => e.stopPropagation()}
                          />
                        )}
                        
                        {memoizedMapResults2}
                        
                        {/* Verified by LocalRank overlay */}
                        <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2">
                            <span className="text-[12px] font-medium text-gray-600 flex items-center justify-center gap-1">
                                <CheckCircle className="h-3 w-3 text-green-600" />
                                <span>
                                Verified by{' '}
                                <a href="http://localrank.so/" target="_blank" rel="dofollow noreferrer" className="text-blue-600 hover:underline font-semibold">localrank.so</a>
                                </span>
                            </span>
                        </div>
                      </div>
                      <div className="p-3 border-t">
                        <div className="flex flex-col space-y-2">
                          <div className="flex items-center justify-center">
                            <input
                              type="text"
                              placeholder="Paste scan link or ID"
                              className="px-3 py-1.5 text-sm border rounded-l-md w-full max-w-xs"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handlePasteScanLink(e.currentTarget.value);
                                  e.currentTarget.value = '';
                                }
                              }}
                            />
                            <button
                              className="px-3 py-1.5 bg-blue-600 text-white rounded-r-md text-sm hover:bg-blue-700"
                              onClick={(e) => {
                                const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                handlePasteScanLink(input.value);
                                input.value = '';
                              }}
                            >
                              Load
                            </button>
                          </div>
                          <a 
                            href={`/history/${selectedScan2}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:text-blue-800 inline-flex items-center justify-center transition-colors"
                          >
                            {isV2 ? 'View Full Run History' : 'View Full Scan History'}
                            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="p-6 text-center">
                      <p className="text-gray-500">Select a scan to compare</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        )}

        {/* No Scans Message */}
        {!isLoadingScans && scans.length === 0 && (
          <div className="text-center p-8 mx-4 bg-gray-50 rounded-lg">
            <p className="text-gray-500">No scans found for this business. Create a scan first to track keyword progress.</p>
          </div>
        )}

        {/* Loading State */}
        {isLoadingScans && (
          <div className="space-y-4 px-4">
            <div className="h-20 bg-gray-200 rounded animate-pulse"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              <div className="h-[600px] bg-gray-200 rounded animate-pulse"></div>
              <div className="h-[600px] bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        )}
        </div>
      </>
    );
  } catch (error) {
    console.error('Error rendering success page:', error);
    return (
      <>
        <VerificationBadge />
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-4">Scan Results</h1>
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
            <p className="font-bold">Error loading scan results</p>
            <p>We encountered an issue while loading your scan results. Please try refreshing the page or contact support if the problem persists.</p>
          </div>
        </div>
      </>
    );
  }
}
