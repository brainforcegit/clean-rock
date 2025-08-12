import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useHistoryStore } from '../store/historyStore';
import { ApiService } from '@/lib/api/generated/services/ApiService';
import type { ScanList } from '@/lib/api/generated/models/ScanList';
import type { ScanWithAvgRank } from '../store/historyStore';
import { Status60bEnum } from '@/lib/api/generated/models/Status60bEnum';
import axios from '@/lib/axios';
import type { PaginatedScanListList } from '@/lib/api/generated/models/PaginatedScanListList';
import type { SmartGroupsResponse } from '../types';
import { listExecutions } from '@/lib/api/executions';
import type { ExecutionSummary } from '@/lib/api/normaliseExecutions';

const ITEMS_PER_PAGE = 20;

export const useHistoryLogic = () => {
  // Check for v2 parameter
  const searchParams = useSearchParams();
  const isV2Mode = searchParams.has('v2');
  
  // Zustand store
  const {
    scans,
    pageCache,
    smartGroups,
    pagination,
    filters,
    isLoading,
    isPageLoading,
    isSmartGroupsLoading,
    error,
    setScans,
    updatePageCache,
    clearPageCache,
    setSmartGroups,
    setPagination,
    setCurrentPage,
    setFilters,
    setLoading,
    setPageLoading,
    setSmartGroupsLoading,
    setError,
    getCachedPage
  } = useHistoryStore();

  // Refs for request management
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasInitializedRef = useRef(false);
  const prefetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Transform execution data to scan format for UI compatibility
  const transformExecutionToScan = (execution: ExecutionSummary & { business?: any }, fallbackBusiness?: any): ScanWithAvgRank | null => {
    // In v2 mode, we only show scans that have valid execution data with business info
    if (!execution.business && !fallbackBusiness) {
      console.warn(`Skipping execution ${execution.id} - no business data available`);
      return null;
    }
    
    return {
      uuid: execution.scan_uuid,
      business: execution.business || fallbackBusiness,
      keywords: execution.keywords,
      created_at: execution.executed_at,
      completed_at: execution.executed_at,
      status: execution.status as Status60bEnum,
      scanType: execution.scan_type || 'repeating',
      pinCount: execution.pin_count,
      radius: execution.radius || 5,
      test_mode: execution.test_mode || false,
      avg_rank: execution.avg_rank !== null ? execution.avg_rank : undefined,
      nextScanDate: '', // Not applicable for executions
      share_url: execution.share_url || '',
      public_share_enabled: execution.public_share_enabled || false,
      archived: execution.archived || false,
      is_paused: execution.is_paused || 'false',
      frequency: undefined // Will be set based on scanType
    };
  };

  // Transform backend data to frontend format
  // Fetch smart groups from backend
  const fetchSmartGroups = useCallback(async (): Promise<void> => {
    try {
      setSmartGroupsLoading(true);
      const response = await axios.get<SmartGroupsResponse>('/api/scans/smart_groups/');
      setSmartGroups(response.data.groups);
    } catch (err) {
      console.error('Error fetching smart groups:', err);
      // Don't set main error state for smart groups failure
    } finally {
      setSmartGroupsLoading(false);
    }
  }, [setSmartGroups, setSmartGroupsLoading]);

  const transformScanData = (item: ScanList): ScanWithAvgRank => {
    const scanType = item.scanType || 'one-time';

    // Normalize status display
    let displayStatus = item.status || Status60bEnum.PENDING;
    if (item.scanType === 'repeating' && item.completed_at && ![Status60bEnum.FAILED, Status60bEnum.PAUSED].includes(displayStatus)) {
      displayStatus = Status60bEnum.COMPLETED;
    } else if (![Status60bEnum.COMPLETED, Status60bEnum.FAILED, Status60bEnum.PAUSED].includes(displayStatus)) {
      displayStatus = Status60bEnum.IN_PROGRESS;
    }

    const keywords = typeof item.keywords === 'string' ? item.keywords.split(',') : 
                     Array.isArray(item.keywords) ? item.keywords : [];

    // Handle avg_rank conversion first
    const avgRank = item.avg_rank !== undefined 
      ? (typeof item.avg_rank === 'string' ? parseFloat(item.avg_rank) : Number(item.avg_rank))
      : undefined;

    const formattedScan: ScanWithAvgRank = {
      ...item,
      status: displayStatus,
      scanType: scanType,
      keywords: keywords,
      avg_rank: avgRank,
    };

    return formattedScan;
  };

  // Fetch page data
  const fetchPage = useCallback(async (page: number, showLoading: boolean = true) => {
    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      // Set loading states
      if (showLoading) {
        setLoading(true);
      } else {
        setPageLoading(true);
      }
      setError(null);

      // Update current page immediately for UI responsiveness
      setCurrentPage(page);

      // Get current filters from store to ensure we use the latest values
      const currentFilters = useHistoryStore.getState().filters;

      // Check cache first (but not for search queries to ensure fresh results)
      const cachedData = getCachedPage(page);
      if (cachedData && !currentFilters.keyword) {
        setScans(cachedData);
        if (showLoading) {
          setLoading(false);
        }
      }

      if (isV2Mode) {
        // V2 Mode: Shows latest execution for recurring scans, regular data for one-time scans
        // This is a simplified approach that maintains performance
        
        const params: any = {
          ordering: '-created_at',
          page: page,
          page_size: ITEMS_PER_PAGE
        };

        // Apply filters (same as non-v2 mode)
        if (currentFilters.keyword) {
          params.keyword = currentFilters.keyword;
        }
        if (currentFilters.tab !== 'all') {
          if (currentFilters.tab === 'archive') {
            params.archived = 'true';
          } else if (currentFilters.tab === 'one-time' || currentFilters.tab === 'repeating') {
            params.scan_type = currentFilters.tab;
          }
        }
        if (currentFilters.smartGroup && currentFilters.smartGroup !== 'all') {
          const selectedGroup = smartGroups.find(group => group.group_id === currentFilters.smartGroup);
          if (selectedGroup) {
            params.smart_group = selectedGroup.scan_ids.join(',');
          }
        }

        const response = await axios.get<PaginatedScanListList>('/api/scans/', { 
          params,
          signal: abortControllerRef.current.signal 
        });

        // For v2 mode, we'll fetch the latest execution for each recurring scan
        const transformedData: ScanWithAvgRank[] = [];
        
        // Process scans in parallel for better performance, with error handling
        const executionPromises = response.data.results.map(async (scan) => {
          if (scan.scanType === 'repeating') {
            try {
              // Fetch just the latest execution for this scan
              const executionsResponse = await listExecutions(scan.uuid, {
                page: 1,
                page_size: 1,
                ordering: '-executed_at'
              });
              
              if (executionsResponse.results.length > 0) {
                // Use the execution data which now includes business info
                const transformed = transformExecutionToScan(executionsResponse.results[0], scan.business);
                if (transformed) {
                  return transformed;
                }
              }
              // If no executions found or no business data, skip this scan in v2 mode
              console.log(`No valid execution data for scan ${scan.uuid}, skipping in v2 mode`);
              return null;
            } catch (error) {
              console.error(`Failed to fetch execution for scan ${scan.uuid}:`, error);
              // Skip this scan in v2 mode if execution fetch fails
              return null;
            }
          }
          // Fall back to regular scan data for one-time scans
          return transformScanData(scan);
        });

        try {
          const results = await Promise.allSettled(executionPromises);
          
          // Process results, handling both fulfilled and rejected promises
          results.forEach((result) => {
            if (result.status === 'fulfilled' && result.value !== null) {
              transformedData.push(result.value);
            }
          });

          // In v2 mode, it's okay if some scans are filtered out due to missing execution data
          console.log(`V2 mode: Showing ${transformedData.length} out of ${response.data.results.length} scans with valid execution data`);

          updatePageCache(page, transformedData);
          setScans(transformedData);
        } catch (batchError) {
          console.error('Error processing scan data in batch:', batchError);
          // In v2 mode, we don't fall back to scan data without executions
          setScans([]);
          setError('Failed to load execution data');
        }

        // Update pagination - in v2 mode, the count might be different due to filtering
        if (response.data) {
          // Note: In v2 mode, the actual displayed count may be less than the total count
          // because we filter out scans without valid execution data
          const totalPages = Math.max(1, Math.ceil((response.data.count || 0) / ITEMS_PER_PAGE));
          setPagination({
            totalCount: response.data.count || 0,
            totalPages: totalPages,
            hasNext: !!response.data.next,
            hasPrevious: !!response.data.previous,
            currentPage: page
          });
        }
      } else {
        // Original scan fetching logic for non-v2 mode
        // Fetch fresh data with filters
        const params: any = {
          ordering: '-created_at',
          page: page,
          page_size: ITEMS_PER_PAGE
        };

        // Add keyword filter if present
        if (currentFilters.keyword) {
          params.keyword = currentFilters.keyword;
        }

        // Add scan type filter
        if (currentFilters.tab !== 'all') {
          if (currentFilters.tab === 'archive') {
            params.archived = 'true';
          } else if (currentFilters.tab === 'one-time' || currentFilters.tab === 'repeating') {
            params.scan_type = currentFilters.tab;
          }
        }

        // Add smart group filter if selected and not 'all'
        if (currentFilters.smartGroup && currentFilters.smartGroup !== 'all') {
          const selectedGroup = smartGroups.find(group => group.group_id === currentFilters.smartGroup);
          if (selectedGroup) {
            params.smart_group = selectedGroup.scan_ids.join(',');
          }
        }

        // Make API call using axios directly since generated API doesn't include all params
        const response = await axios.get<PaginatedScanListList>('/api/scans/', { params });
        const responseData = response.data;

        // Transform and cache the data
        const transformedData = responseData.results.map(transformScanData);
        updatePageCache(page, transformedData);
        setScans(transformedData);

        // Update pagination
        const totalPages = Math.ceil(responseData.count / ITEMS_PER_PAGE);
        setPagination({
          totalCount: responseData.count,
          totalPages: totalPages,
          hasNext: !!responseData.next,
          hasPrevious: !!responseData.previous,
          currentPage: page
        });

        // Prefetch next page after a delay
        if (responseData.next && prefetchTimeoutRef.current === null) {
          prefetchTimeoutRef.current = setTimeout(() => {
            prefetchNextPage(page + 1);
            prefetchTimeoutRef.current = null;
          }, 500);
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error fetching scan history:', err);
        setError(err.message || 'Failed to fetch scan history');
        // Clear scans on error to avoid showing stale data
        setScans([]);
      }
    } finally {
      setLoading(false);
      setPageLoading(false);
    }
  }, [getCachedPage, setScans, updatePageCache, setPagination, setCurrentPage, setLoading, setPageLoading, setError, smartGroups, isV2Mode]);

  // Prefetch next page
  const prefetchNextPage = async (nextPage: number) => {
    try {
      // Get current filters from store
      const currentFilters = useHistoryStore.getState().filters;
      
      const params: any = {
        ordering: '-created_at',
        page: nextPage,
        page_size: ITEMS_PER_PAGE
      };

      // Add keyword filter if present
      if (currentFilters.keyword) {
        params.keyword = currentFilters.keyword;
      }

      // Add scan type filter
      if (currentFilters.tab !== 'all') {
        if (currentFilters.tab === 'archive') {
          params.archived = 'true';
        } else if (currentFilters.tab === 'one-time' || currentFilters.tab === 'repeating') {
          params.scan_type = currentFilters.tab;
        }
      }

      // Add smart group filter if selected and not 'all'
      if (currentFilters.smartGroup && currentFilters.smartGroup !== 'all') {
        const selectedGroup = smartGroups.find(group => group.group_id === currentFilters.smartGroup);
        if (selectedGroup) {
          params.smart_group = selectedGroup.scan_ids.join(',');
        }
      }

      const response = await axios.get<PaginatedScanListList>('/api/scans/', { params });
      const transformedData = response.data.results.map(transformScanData);
      updatePageCache(nextPage, transformedData);
    } catch (err) {
      console.error('Error prefetching next page:', err);
    }
  };

  // Handle filter changes
  const updateFilters = useCallback((newFilters: Partial<typeof filters>) => {
    // Update filters immediately for UI responsiveness
    setFilters(newFilters);
    
    // Clear any existing debounce timer
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    
    // If updating keyword, debounce the API call
    if ('keyword' in newFilters) {
      // Clear cache immediately for new search
      clearPageCache();
      // Clear current results to show loading state
      setScans([]);
      
      searchDebounceRef.current = setTimeout(() => {
        fetchPage(1, true);
        searchDebounceRef.current = null;
      }, 300); // 300ms debounce
    } else {
      // For non-keyword filters, fetch immediately
      clearPageCache();
      // Clear error state when changing filters
      setError(null);
      fetchPage(1, true);
    }
  }, [setFilters, clearPageCache, fetchPage, setScans, setError]);

  // Handle page navigation
  const goToPage = useCallback((page: number) => {
    fetchPage(page, false);
    
    // Scroll to top after data loads and page re-renders
    setTimeout(() => {
      // Target the specific features layout scrollable container
      const scrollContainer = document.getElementById('features-scroll-container');
      if (scrollContainer) {
        scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        // Fallback to window scroll
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 200); // Wait for data to load and DOM to update
  }, [fetchPage]);

  // Initial data fetch
  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      // Fetch smart groups first, then scans
      fetchSmartGroups();
      fetchPage(1, true);
    }

    // Cleanup
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (prefetchTimeoutRef.current) {
        clearTimeout(prefetchTimeoutRef.current);
      }
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []); // Empty dependency array - only run once

  // Get filtered scans (for location clustering)
  const getFilteredScans = useCallback(() => {
    if (filters.locationCluster === 'all') {
      return scans;
    }
    // Location cluster filtering would be implemented here
    // For now, return all scans
    return scans;
  }, [scans, filters.locationCluster]);

  return {
    // State
    scans: getFilteredScans(),
    smartGroups,
    pagination,
    filters,
    isLoading,
    isPageLoading,
    isSmartGroupsLoading,
    error,
    
    // Actions
    updateFilters,
    goToPage,
    refreshCurrentPage: () => fetchPage(pagination.currentPage, true),
    
    // Computed
    totalPages: pagination.totalPages,
    currentPage: pagination.currentPage,
    showingFrom: ((pagination.currentPage - 1) * ITEMS_PER_PAGE) + 1,
    showingTo: Math.min(pagination.currentPage * ITEMS_PER_PAGE, pagination.totalCount),
    hasScans: scans.length > 0
  };
};