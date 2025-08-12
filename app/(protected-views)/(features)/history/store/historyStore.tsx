import { create } from 'zustand';
import type { ScanList } from '@/lib/api/generated/models/ScanList';
import type { SmartGroup } from '../types';

// Define the scan type with additional fields
export interface ScanWithAvgRank extends Omit<ScanList, 'avg_rank'> {
  avg_rank?: number;  // Override to be number instead of string
}

interface PaginationState {
  currentPage: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  itemsPerPage: number;
}

interface FilterState {
  keyword: string;
  tab: 'all' | 'one-time' | 'repeating' | 'archive';
  sortBy: string;
  archived: string;
  scan_type: string;
  locationCluster: string;
  smartGroup: string; // Smart group filter - stores group_id or 'all'
}

interface HistoryState {
  // Data
  scans: ScanWithAvgRank[];
  pageCache: Map<number, ScanWithAvgRank[]>;
  smartGroups: SmartGroup[];
  
  // Pagination
  pagination: PaginationState;
  
  // Filters
  filters: FilterState;
  
  // UI State
  isLoading: boolean;
  isPageLoading: boolean;
  isSmartGroupsLoading: boolean;
  error: string | null;
  
  // Actions
  setScans: (scans: ScanWithAvgRank[]) => void;
  updatePageCache: (page: number, scans: ScanWithAvgRank[]) => void;
  clearPageCache: () => void;
  
  setSmartGroups: (groups: SmartGroup[]) => void;
  
  setPagination: (pagination: Partial<PaginationState>) => void;
  setCurrentPage: (page: number) => void;
  
  setFilters: (filters: Partial<FilterState>) => void;
  resetFilters: () => void;
  
  setLoading: (loading: boolean) => void;
  setPageLoading: (loading: boolean) => void;
  setSmartGroupsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Computed
  getCachedPage: (page: number) => ScanWithAvgRank[] | undefined;
}

const defaultFilters: FilterState = {
  keyword: '',
  tab: 'all',
  sortBy: 'date',
  archived: 'false',
  scan_type: 'one-time',
  locationCluster: 'all',
  smartGroup: 'all'
};

const defaultPagination: PaginationState = {
  currentPage: 1,
  totalCount: 0,
  totalPages: 1,
  hasNext: false,
  hasPrevious: false,
  itemsPerPage: 20
};

export const useHistoryStore = create<HistoryState>()((set, get) => ({
    // Initial state
    scans: [],
    pageCache: new Map(),
    smartGroups: [],
    pagination: defaultPagination,
    filters: defaultFilters,
    isLoading: false,
    isPageLoading: false,
    isSmartGroupsLoading: false,
    error: null,
    
    // Actions
    setScans: (scans) => set({ scans }),
    
    updatePageCache: (page, scans) => set((state) => {
      const newCache = new Map(state.pageCache);
      newCache.set(page, scans);
      return { pageCache: newCache };
    }),
    
    clearPageCache: () => set({ pageCache: new Map() }),
    
    setSmartGroups: (groups) => set({ smartGroups: groups }),
    
    setPagination: (pagination) => set((state) => ({
      pagination: { ...state.pagination, ...pagination }
    })),
    
    setCurrentPage: (page) => set((state) => ({
      pagination: { ...state.pagination, currentPage: page }
    })),
    
    setFilters: (filters) => set((state) => ({
      filters: { ...state.filters, ...filters }
    })),
    
    resetFilters: () => set({ filters: defaultFilters }),
    
    setLoading: (loading) => set({ isLoading: loading }),
    
    setPageLoading: (loading) => set({ isPageLoading: loading }),
    
    setSmartGroupsLoading: (loading) => set({ isSmartGroupsLoading: loading }),
    
    setError: (error) => set({ error }),
    
    // Computed
    getCachedPage: (page) => {
      return get().pageCache.get(page);
    }
  })
);