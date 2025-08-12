import { create } from 'zustand';
import { GMBAccountWithLocations } from '@/lib/api/generated';

interface GbpStoreState {
  connectedAccounts: GMBAccountWithLocations[];
  setConnectedAccounts: (accounts: GMBAccountWithLocations[]) => void;
  loadingAccounts: boolean;
  setLoadingAccounts: (loading: boolean) => void;
  selectedAccountId: string | null;
  setSelectedAccountId: (id: string | null) => void;
  selectedLocationId: string | null;
  setSelectedLocationId: (id: string | null) => void;
}

export const useGbpStore = create<GbpStoreState>((set) => ({
  connectedAccounts: [],
  setConnectedAccounts: (accounts) => set({ connectedAccounts: accounts }),
  loadingAccounts: false,
  setLoadingAccounts: (loading) => set({ loadingAccounts: loading }),
  selectedAccountId: null,
  setSelectedAccountId: (id) => set({ selectedAccountId: id }),
  selectedLocationId: null,
  setSelectedLocationId: (id) => set({ selectedLocationId: id }),
}));
