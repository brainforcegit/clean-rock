import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Calendar, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import axios from '@/lib/axios';
import type { TimelineData, TimelineAvailableDate, TimelineBusiness } from '@/types/scan-timeline';
import { formatDateTime } from '@/lib/utils/date-helpers';

interface PreviousScansDropdownProps {
  scanId: string;
  currentCompletedAt?: string | null;
  onScanSelect?: (scanId: string, scanDate: string) => void; // Callback for in-place scan switching
  publicShareToken?: string; // For public access using share token instead of scan ID
}

export function PreviousScansDropdown({ 
  scanId, 
  currentCompletedAt,
  onScanSelect,
  publicShareToken
}: PreviousScansDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch timeline data when dropdown is opened
  const fetchTimelineData = async () => {
    if (isLoading) return; // Don't fetch if already loading
    
    setIsLoading(true);
    setError(null);
    
    try {
      let timelineResponse;
      let usingFallback = false;
      
      if (publicShareToken) {
        // Public mode - try new unified-history endpoint first
        console.log('🔥 [NEW API] Fetching public unified history for token:', publicShareToken);
        try {
          timelineResponse = await axios.get(`/api/scans/public/${publicShareToken}/unified-history/`);
        } catch (error) {
          console.log('🔥 [FALLBACK] New unified-history endpoint failed, trying legacy timeline endpoint');
          timelineResponse = await axios.get(`/api/scans/public/${publicShareToken}/timeline/`);
          usingFallback = true;
        }
      } else {
        // Authenticated mode - try new scan_history endpoint first
        console.log('🔥 [NEW API] Fetching scan history for scanId:', scanId);
        try {
          timelineResponse = await axios.get(`/api/scans/${scanId}/scan_history/`);
          
          // Check if we got empty executions for a repeating scan
          const runs = timelineResponse.data?.executions || timelineResponse.data?.runs;
          const isRepeating = timelineResponse.data?.current_scan?.scan_type === 'repeating';
          
          if (isRepeating && (!runs || runs.length === 0)) {
            console.log('🔥 [FALLBACK] Repeating scan has empty executions, trying legacy timeline endpoint');
            timelineResponse = await axios.get(`/api/scans/${scanId}/timeline/`);
            usingFallback = true;
          }
        } catch (error) {
          console.log('🔥 [FALLBACK] New scan_history endpoint failed, trying legacy timeline endpoint');
          timelineResponse = await axios.get(`/api/scans/${scanId}/timeline/`);
          usingFallback = true;
        }
      }
      
      console.log(`🔥 [${usingFallback ? 'FALLBACK' : 'NEW STRUCTURE'}] Timeline API response:`, timelineResponse.data);
      console.log(`🔥 [${usingFallback ? 'FALLBACK' : 'UNIFIED TIMELINE'}] Full response data:`, JSON.stringify(timelineResponse.data, null, 2));
      console.log(`🔥 [${usingFallback ? 'FALLBACK' : 'UNIFIED TIMELINE'}] Using endpoint:`, usingFallback ? 'legacy timeline' : 'new scan_history');
      
      // Check if response has the expected structure (direct timeline data)
      if (timelineResponse.data && typeof timelineResponse.data === 'object') {
        // Handle both 'runs' (new) and 'available_dates' (legacy) field names
        const runs = timelineResponse.data.runs || timelineResponse.data.available_dates || timelineResponse.data.executions;
        
        const logPrefix = usingFallback ? 'FALLBACK' : 'UNIFIED TIMELINE';
        
        console.log(`🔥 [${logPrefix}] Timeline data structure:`, {
          hasRuns: !!runs,
          runsLength: runs?.length || 0,
          hasBusiness: !!timelineResponse.data.business,
          hasCurrentScan: !!timelineResponse.data.current_scan,
          totalScans: timelineResponse.data.total_scans || timelineResponse.data.total_executions,
          scanType: timelineResponse.data.scan_type || timelineResponse.data.current_scan?.scan_type,
          groupId: timelineResponse.data.group_id,
          similarityScore: timelineResponse.data.similarity_score
        });
        console.log(`🔥 [${logPrefix}] Timeline runs/executions array:`, runs);
        console.log(`🔥 [${logPrefix}] Number of executions/runs:`, runs?.length);
        console.log(`🔥 [${logPrefix}] First execution detail:`, JSON.stringify(runs?.[0], null, 2));
        console.log(`🔥 [${logPrefix}] Pin data in first run:`, runs?.[0]?.pins || runs?.[0]?.keyword_results?.[0]?.pins);
        console.log(`🔥 [${logPrefix}] Backend is using field name:`, 
          timelineResponse.data.runs ? 'runs' : 
          timelineResponse.data.executions ? 'executions' :
          'available_dates');
        console.log(`🔥 [${logPrefix}] Current scan completed_at for comparison:`, currentCompletedAt);
        console.log(`🔥 [${logPrefix}] Business data:`, JSON.stringify(timelineResponse.data.business, null, 2));
        console.log(`🔥 [${logPrefix}] Group info:`, {
          group_id: timelineResponse.data.group_id,
          similarity_score: timelineResponse.data.similarity_score,
          total_executions: timelineResponse.data.total_executions || timelineResponse.data.total_scans
        });
        
        // Normalize the data to always use 'runs' internally
        // Handle the new scan_history endpoint structure
        const normalizedRuns = runs?.map((run: any) => ({
          date: run.date || run.executed_at?.split('T')[0],
          scan_uuid: run.scan_uuid || run.uuid || run.id,
          completed_at: run.completed_at || run.executed_at || run.created_at,
          keywords: run.keywords || [],
          pin_count: run.pin_count || run.total_pins || 0,
          total_results: run.total_results || run.total_pins || 0,
          found_results: run.found_results || run.pins_found || 0,
          average_rank: run.average_rank || run.avg_rank || 0,
          // Include pin data if available
          pins: run.pins || run.keyword_results?.flatMap((kr: any) => kr.pins || []) || []
        }));
        
        const normalizedData = {
          ...timelineResponse.data,
          runs: normalizedRuns,
          available_dates: normalizedRuns // Keep for backward compatibility
        };
        
        console.log(`🔥 [${logPrefix}] Normalized runs data:`, JSON.stringify(normalizedRuns, null, 2));
        console.log(`🔥 [${logPrefix}] Final normalized data structure:`, {
          business: normalizedData.business,
          runsCount: normalizedRuns?.length,
          firstRun: normalizedRuns?.[0],
          scan_type: normalizedData.scan_type || normalizedData.current_scan?.scan_type
        });
        
        setTimelineData(normalizedData as TimelineData);
      } else {
        console.error('🔥 [NEW STRUCTURE] Unexpected response structure:', timelineResponse.data);
        console.error('🔥 [NEW STRUCTURE] Expected format: { business: {...}, runs: [...], scan_type: "...", total_scans: N }');
        setError('Invalid timeline data structure');
        return;
      }
      
    } catch (err) {
      console.error('🔥 Error fetching timeline data:', err);
      setError('Failed to load previous scans');
    } finally {
      setIsLoading(false);
    }
  };

  // Clear timeline data when scanId changes
  useEffect(() => {
    setTimelineData(null);
    setError(null);
  }, [scanId, publicShareToken]);

  // Fetch data when dropdown opens
  useEffect(() => {
    if (isOpen && !timelineData) {
      fetchTimelineData();
    }
  }, [isOpen, timelineData]);

  // Get timeline runs - backend should provide all runs with complete data
  const allRuns = timelineData?.runs || [];
  
  // Filter out the current scan from previous scans for display
  const previousScans = allRuns.filter(run => {
    // Filter out current scan by comparing completed_at
    if (currentCompletedAt && run.completed_at === currentCompletedAt) {
      return false;
    }
    return true;
  });
  
  const totalScans = previousScans.length;
  const business = timelineData?.business;

  // Use consistent date formatting across the app

  const formatRank = (rank: number) => {
    return rank > 0 ? `#${Math.round(rank)}` : '-';
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <Calendar className="w-3 h-3 mr-1" />
          Previous Scans
          {totalScans > 0 && (
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-xs">
              {totalScans}
            </Badge>
          )}
          {isOpen ? (
            <ChevronUp className="w-3 h-3 ml-1" />
          ) : (
            <ChevronDown className="w-3 h-3 ml-1" />
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="start" className="w-80">
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            <span className="text-sm text-muted-foreground">Loading previous scans...</span>
          </div>
        ) : error ? (
          <div className="p-3 text-sm text-red-600">
            {error}
          </div>
        ) : !timelineData ? (
          <div className="p-3 text-sm text-muted-foreground">
            Timeline data not available
          </div>
        ) : previousScans.length === 0 ? (
          <div className="p-3 text-sm text-muted-foreground">
            No previous scans found
          </div>
        ) : (
          <>
            <div className="px-3 py-2 border-b">
              <div className="font-medium text-sm">Previous Scans</div>
              {business && (
                <div className="text-xs text-muted-foreground truncate">
                  {business.name}
                </div>
              )}
            </div>
            
            <div className="max-h-64 overflow-y-auto">
              {previousScans.map((scan, index) => {
                // Reusable scan content
                const scanContent = (
                  <>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="text-sm font-medium">
                          {formatDateTime(scan.completed_at)}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {formatRank(scan.average_rank)}
                        </Badge>
                      </div>
                      
                      <div className="text-xs text-muted-foreground space-y-1">
                        <div className="flex items-center gap-4">
                          <span>
                            Keywords: {scan.keywords.join(', ')}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span>
                            Pins: {scan.pin_count}
                          </span>
                          <span>
                            Results: {scan.found_results}/{scan.total_results}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {!onScanSelect && <ExternalLink className="w-3 h-3 text-muted-foreground flex-shrink-0 ml-2" />}
                  </>
                );

                return onScanSelect ? (
                  // In-place scan switching mode
                  <DropdownMenuItem 
                    key={`${scan.scan_uuid}-${index}-${scan.completed_at}`}
                    className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer"
                    onClick={() => {
                      // Always use scan UUID for selection since each execution has a unique UUID
                      console.log('🔥 Scan selected:', {
                        scanUuid: scan.scan_uuid,
                        publicShareToken: scan.public_share_token,
                        publicMode: !!publicShareToken
                      });
                      
                      // Pass the scan UUID for accurate selection
                      onScanSelect(scan.scan_uuid, scan.completed_at);
                      setIsOpen(false);
                    }}
                  >
                    {scanContent}
                  </DropdownMenuItem>
                ) : (
                  // Navigation mode - pass base scan ID with execution UUID and date as query parameters
                  <DropdownMenuItem key={`${scan.scan_uuid}-${index}-${scan.completed_at}`} asChild>
                    <Link 
                      href={`/history/${scanId}?execution_id=${scan.scan_uuid}&date=${encodeURIComponent(scan.completed_at.split('T')[0])}`}
                      className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer"
                    >
                      {scanContent}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </div>
            
            {previousScans.length > 0 && (
              <div className="px-3 py-2 border-t text-xs text-muted-foreground">
                Showing {previousScans.length} previous scan{previousScans.length !== 1 ? 's' : ''}
              </div>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
