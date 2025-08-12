import React, { useState, useEffect } from 'react';
import { ChevronDown, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import axios from '@/lib/axios';
import type { TimelineData, TimelineAvailableDate } from '@/types/scan-timeline';
import { formatDateTime } from '@/lib/utils/date-helpers';
import { listExecutions } from '@/lib/api/executions';
import type { ExecutionSummary } from '@/lib/api/normaliseExecutions';

interface ScanDateSelectorProps {
  baseScanId: string;
  currentScanId: string;
  onScanSelect: (scanId: string, scanDate: string) => void;
  isRecurringScan: boolean;
  currentScanDate?: string; // Pass current scan date for display
  isV2Mode?: boolean;
  executionDate?: string | null;
}

// Extended interface for internal use that includes execution ID
interface ExtendedTimelineDate extends TimelineAvailableDate {
  execution_id?: string; // Store execution ID separately in v2 mode
}

export function ScanDateSelector({ 
  baseScanId,
  currentScanId, 
  onScanSelect,
  isRecurringScan,
  currentScanDate,
  isV2Mode = false,
  executionDate
}: ScanDateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [baseScanData, setBaseScanData] = useState<any>(null);
  const [executions, setExecutions] = useState<ExecutionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch timeline data and base scan data when dropdown is opened
  const fetchTimelineData = async () => {
    if ((timelineData || executions.length > 0) || isLoading) return; // Don't fetch if already loaded or loading
    
    setIsLoading(true);
    setError(null);
    
    try {
      if (isV2Mode) {
        // In v2 mode, fetch executions instead of timeline
        console.log('🔥 [v2] Fetching executions for scan:', baseScanId);
        const executionsResponse = await listExecutions(baseScanId, {
          ordering: '-executed_at',
          page_size: 50
        });
        
        console.log('🔥 [v2] Executions response:', executionsResponse);
        setExecutions(executionsResponse.results || []);
        
        // Fetch base scan data for business info
        const baseScanResponse = await axios.get(`/api/scans/${baseScanId}/`);
        if (baseScanResponse.data) {
          setBaseScanData(baseScanResponse.data);
        }
      } else {
        // Fetch both timeline data and base scan data
        const [timelineResponse, baseScanResponse] = await Promise.all([
          axios.get(`/api/scans/${baseScanId}/timeline/`),
          axios.get(`/api/scans/${baseScanId}/`)
        ]);
        
        console.log('🔥 ScanDateSelector Timeline API response:', timelineResponse.data);
        console.log('🔥 ScanDateSelector Base scan API response:', baseScanResponse.data);
        
        if (timelineResponse.data && typeof timelineResponse.data === 'object') {
          console.log('🔥 Available scan dates:', timelineResponse.data.available_dates);
          setTimelineData(timelineResponse.data as TimelineData);
        } else {
          console.error('🔥 Unexpected timeline response structure:', timelineResponse.data);
          setError('Invalid timeline data structure');
          return;
        }
        
        if (baseScanResponse.data) {
          setBaseScanData(baseScanResponse.data);
        }
      }
    } catch (err) {
      console.error('🔥 Error fetching timeline data:', err);
      setError('Failed to load scan dates');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch data when dropdown opens
  useEffect(() => {
    if (isOpen && isRecurringScan) {
      fetchTimelineData();
    }
  }, [isOpen, baseScanId, isRecurringScan]);

  // Find current scan in timeline data
  const currentScanFromTimeline = timelineData?.available_dates?.find(
    scan => scan.scan_uuid === currentScanId
  );

  // Get current scan date to display
  const getCurrentScanDate = () => {
    if (currentScanFromTimeline) {
      return formatDateTime(currentScanFromTimeline.completed_at);
    }
    if (currentScanDate) {
      return formatDateTime(currentScanDate);
    }
    return 'Loading scan date...';
  };

  // Get all scan dates - either from executions (v2) or timeline
  let allScanDates: ExtendedTimelineDate[] = [];
  
  if (isV2Mode) {
    // Convert executions to timeline format
    allScanDates = executions.map(exec => ({
      date: exec.executed_at.split('T')[0],
      scan_uuid: baseScanId, // Use the actual scan UUID, not execution ID
      execution_id: exec.id, // Store execution ID separately
      completed_at: exec.executed_at,
      keywords: exec.keywords || [],
      pin_count: exec.pin_count || 0,
      total_results: exec.total_results || 0, // Use actual execution data
      found_results: exec.found_results || 0, // Use actual execution data
      average_rank: exec.avg_rank || 0
    }));
  } else {
    const timelineScans = timelineData?.available_dates || [];
    allScanDates = [...timelineScans];
    
    // Add current scan if it's not already in the timeline data and we have base scan data
    if (baseScanData && !timelineScans.find(scan => scan.scan_uuid === baseScanData.uuid)) {
      console.log('🔥 Adding current scan to dropdown from base scan data:', baseScanData);
      
      // Calculate average rank from keyword results
      const avgRank = baseScanData.keyword_results?.length ? 
        baseScanData.keyword_results.reduce((total: number, kr: any) => total + (kr.avg_rank || 0), 0) / baseScanData.keyword_results.length : 0;
      
      allScanDates.push({
        date: baseScanData.completed_at?.split('T')[0] || baseScanData.created_at?.split('T')[0], // Extract date part
        scan_uuid: baseScanData.uuid,
        completed_at: baseScanData.completed_at || baseScanData.created_at,
        keywords: baseScanData.keywords || [],
        pin_count: baseScanData.pinCount || 0,
        total_results: baseScanData.keyword_results?.reduce((total: number, kr: any) => total + (kr.pins?.length || 0), 0) || 0,
        found_results: baseScanData.keyword_results?.reduce((total: number, kr: any) => total + (kr.pins?.filter((p: any) => p.found).length || 0), 0) || 0,
        average_rank: avgRank
      });
    }
  }
  
  // Sort by completion date (newest first)
  const sortedScanDates = [...allScanDates].sort((a, b) => 
    new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
  );

  const formatRank = (rank: number) => {
    return rank > 0 ? `#${Math.round(rank)}` : '-';
  };

  // For non-recurring scans, just show static date
  if (!isRecurringScan) {
    return (
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">
          {currentScanDate ? formatDateTime(currentScanDate) : 'Loading scan date...'}
        </span>
      </div>
    );
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="h-auto p-0 text-left bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2 border border-gray-200 hover:bg-white/95"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">
              {getCurrentScanDate()}
            </span>
            <ChevronDown className="h-3 w-3 text-gray-500 ml-1" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="start" className="w-80">
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            <span className="text-sm text-muted-foreground">Loading scan dates...</span>
          </div>
        ) : error ? (
          <div className="p-3 text-sm text-red-600">
            {error}
          </div>
        ) : (!timelineData?.available_dates && !isV2Mode) || (isV2Mode && executions.length === 0) ? (
          <div className="p-3 text-sm text-muted-foreground">
            No scan dates available
          </div>
        ) : sortedScanDates.length === 0 ? (
          <div className="p-3 text-sm text-muted-foreground">
            No scan runs found
          </div>
        ) : (
          <>
            <div className="px-3 py-2 border-b">
              <div className="font-medium text-sm">Select Scan Date</div>
              {timelineData?.business && (
                <div className="text-xs text-muted-foreground truncate">
                  {timelineData?.business.name}
                </div>
              )}
            </div>
            
            <div className="max-h-64 overflow-y-auto">
              {sortedScanDates.map((scan) => (
                <DropdownMenuItem 
                  key={isV2Mode && scan.execution_id ? scan.execution_id : scan.scan_uuid} 
                  className={`flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer ${
                    (isV2Mode && executionDate === scan.date) || (!isV2Mode && scan.scan_uuid === currentScanId) ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''
                  }`}
                  onClick={() => {
                    if (isV2Mode) {
                      // In v2 mode, pass the scan UUID (not execution ID) and date
                      // handleScanSelect uses the scan UUID to construct the URL
                      onScanSelect(scan.scan_uuid, scan.date);
                    } else {
                      onScanSelect(scan.scan_uuid, scan.completed_at);
                    }
                    setIsOpen(false);
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="text-sm font-medium">
                        {formatDateTime(scan.completed_at)}
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {formatRank(scan.average_rank)}
                      </Badge>
                      {((isV2Mode && executionDate === scan.date) || (!isV2Mode && scan.scan_uuid === currentScanId)) && (
                        <Badge variant="default" className="text-xs bg-blue-600">
                          Current
                        </Badge>
                      )}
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
                </DropdownMenuItem>
              ))}
            </div>
            
            {sortedScanDates.length > 0 && (
              <div className="px-3 py-2 border-t text-xs text-muted-foreground">
                Showing {sortedScanDates.length} scan run{sortedScanDates.length !== 1 ? 's' : ''}
              </div>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}