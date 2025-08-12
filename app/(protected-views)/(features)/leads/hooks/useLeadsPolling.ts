import { useState, useEffect, useCallback, useRef } from 'react';
import { LeadsService } from '@/lib/api/generated';
import type { 
  LeadSearch, 
  LeadSearchStatus,
  PaginatedLeadSearchList,
  LeadCredit
} from '@/lib/api/generated';

export interface SearchWithStatus extends LeadSearch {
  statusInfo?: LeadSearchStatus;
  balanceAfter?: number;
}

interface UseLeadsPollingOptions {
  /** Polling interval in milliseconds (default: 5000 - 5 seconds) */
  pollingInterval?: number;
  /** Whether to enable polling (default: true) */
  enablePolling?: boolean;
  /** Whether to fetch status for each search (default: true) */
  fetchStatus?: boolean;
}

interface UseLeadsPollingReturn {
  searches: SearchWithStatus[];
  loading: boolean;
  error: string | null;
  refreshSearches: () => Promise<void>;
  setSearches: React.Dispatch<React.SetStateAction<SearchWithStatus[]>>;
  creditBalance: LeadCredit | null;
}

/**
 * Custom hook for polling lead searches with background updates
 * Similar to the gbp-reviews polling mechanism but for leads
 */
export function useLeadsPolling(options: UseLeadsPollingOptions = {}): UseLeadsPollingReturn {
  const {
    pollingInterval = 5000, // 5 seconds
    enablePolling = true,
    fetchStatus = true
  } = options;

  const [searches, setSearches] = useState<SearchWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creditBalance, setCreditBalance] = useState<LeadCredit | null>(null);
  
  // Use ref to track the current searches for polling
  const searchesRef = useRef<SearchWithStatus[]>([]);
  searchesRef.current = searches;

  // Function to calculate running credit balances for searches
  const calculateCreditBalances = useCallback((searches: SearchWithStatus[], currentBalance: LeadCredit): SearchWithStatus[] => {
    const sortedSearches = [...searches].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    let runningBalance = currentBalance.balance;
    
    return sortedSearches.map(search => {
      const balanceAfter = runningBalance;
      runningBalance += search.credits_cost;
      return { ...search, balanceAfter };
    });
  }, []);

  // Function to merge new searches with existing ones
  const mergeSearches = useCallback((existingSearches: SearchWithStatus[], newSearches: SearchWithStatus[]): SearchWithStatus[] => {
    const mergedSearches = [...existingSearches];
    
    newSearches.forEach(newSearch => {
      const existingIndex = mergedSearches.findIndex(s => s.id === newSearch.id);
      if (existingIndex !== -1) {
        // Update existing search if it has changed
        if (JSON.stringify(mergedSearches[existingIndex]) !== JSON.stringify(newSearch)) {
          mergedSearches[existingIndex] = newSearch;
        }
      } else {
        // Add new search if it doesn't exist
        mergedSearches.push(newSearch);
      }
    });
    
    return mergedSearches;
  }, []);

  // Function to fetch searches with optional status info
  const fetchSearches = useCallback(async (isPolling = false) => {
    try {
      if (!isPolling) {
        setLoading(true);
        setError(null);
      }
      
      console.log(`[useLeadsPolling] ${isPolling ? 'Polling for' : 'Fetching'} searches from API...`);
      
      // Fetch the list of searches and credit balance in parallel
      const [searchList, currentCreditBalance] = await Promise.all([
        LeadsService.listLeadSearches(),
        LeadsService.getUserLeadCreditBalance()
      ]);
      
      setCreditBalance(currentCreditBalance);
      
      let searchesWithStatus: SearchWithStatus[] = searchList.results;
      
      // If we need to fetch status, get it for each search
      if (fetchStatus && searchList.results.length > 0) {
        searchesWithStatus = await Promise.all(
          searchList.results.map(async (search) => {
            try {
              const status = await LeadsService.getSearchStatus(search.id);
              return { ...search, statusInfo: status };
            } catch (statusError) {
              console.error(`[useLeadsPolling] Error getting status for search ${search.id}:`, statusError);
              return search;
            }
          })
        );
      }
      
      const searchesWithBalances = calculateCreditBalances(searchesWithStatus, currentCreditBalance);
      
      // Merge new data with existing data when polling
      if (isPolling) {
        const mergedSearches = mergeSearches(searchesRef.current, searchesWithBalances);
        setSearches(mergedSearches);
      } else {
        setSearches(searchesWithBalances);
      }
      
      console.log(`[useLeadsPolling] Searches ${isPolling ? 'updated' : 'fetched'} successfully:`, searchesWithBalances);
      
      if (!isPolling) {
        setLoading(false);
      }
    } catch (fetchError: any) {
      console.error(`[useLeadsPolling] Error while ${isPolling ? 'polling' : 'fetching'} searches:`, fetchError);
      
      if (!isPolling) {
        setError(`Failed to ${isPolling ? 'update' : 'fetch'} searches: ${fetchError.message || fetchError}`);
        setSearches([]);
        setLoading(false);
      }
    }
  }, [fetchStatus, mergeSearches, calculateCreditBalances]);

  // Function to manually refresh searches
  const refreshSearches = useCallback(async () => {
    await fetchSearches(false);
  }, [fetchSearches]);

  // Initial fetch on mount
  useEffect(() => {
    fetchSearches(false);
  }, [fetchSearches]);

  // Set up polling when enabled
  useEffect(() => {
    if (!enablePolling) {
      return;
    }

    const pollInterval = setInterval(() => {
      // Only poll if we're not currently loading
      if (!loading) {
        fetchSearches(true);
      }
    }, pollingInterval);

    console.log(`[useLeadsPolling] Polling started with interval: ${pollingInterval}ms`);

    // Cleanup on unmount or when polling is disabled
    return () => {
      console.log(`[useLeadsPolling] Polling stopped`);
      clearInterval(pollInterval);
    };
  }, [enablePolling, pollingInterval, loading, fetchSearches]);

  return {
    searches,
    loading,
    error,
    refreshSearches,
    setSearches,
    creditBalance
  };
}  