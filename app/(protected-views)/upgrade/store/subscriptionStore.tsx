import { create } from 'zustand'
import { CurrentSubscriptionResponse, LeadCredit } from '@/lib/api/generated'

interface SubscriptionState {
  plansData: CurrentSubscriptionResponse | null
  setPlansData: (data: CurrentSubscriptionResponse) => void
  setIsLoadingPlans: (loading: boolean) => void
  isLoadingPlans: boolean
  interval: 'monthly' | 'annual'
  setInterval: (interval: 'monthly' | 'annual') => void
  typeToggle: 'ranktracker' | 'growth' | 'leads' | 'one-time-purchase'
  setTypeToggle: (type: 'ranktracker' | 'growth' | 'leads' | 'one-time-purchase') => void
  leadCredits: LeadCredit | null
  setLeadCredits: (credits: LeadCredit | null) => void
  isLoadingLeadCredits: boolean
  setIsLoadingLeadCredits: (loading: boolean) => void
}

export const useSubscriptionStore = create<SubscriptionState>((set) => ({
  plansData: null,
  isLoadingPlans: false,
  setPlansData: (data: CurrentSubscriptionResponse) => set({ plansData: data }),
  setIsLoadingPlans: (loading: boolean) => set({ isLoadingPlans: loading }),
  interval: 'annual',
  setInterval: (interval: 'monthly' | 'annual') => set({ interval }),
  typeToggle: 'growth',
  setTypeToggle: (type: 'ranktracker' | 'growth' | 'leads' | 'one-time-purchase') => set({ typeToggle: type }),
  leadCredits: null,
  setLeadCredits: (credits: LeadCredit | null) => set({ leadCredits: credits }),
  isLoadingLeadCredits: false,
  setIsLoadingLeadCredits: (loading: boolean) => set({ isLoadingLeadCredits: loading }),
}))
