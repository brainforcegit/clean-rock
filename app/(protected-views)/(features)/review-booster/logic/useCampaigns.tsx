"use client";

import { useState, useEffect, useCallback } from 'react';
import { ReviewBoosterService } from '@/lib/api/generated';
import type { 
  ReviewCampaign, 
  ReviewCampaignRequest, 
  PaginatedReviewCampaignList 
} from '@/lib/api/generated';

interface CampaignStats {
  totalRequests: number;
  sentCount: number;
  viewedCount: number;
  submittedCount: number;
  responseRate: number;
  averageRating?: number;
}

export function useCampaigns() {
  const [campaigns, setCampaigns] = useState<ReviewCampaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, CampaignStats>>({});

  // Fetch all campaigns
  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response: PaginatedReviewCampaignList = await ReviewBoosterService.reviewBoosterCampaignsList();
      setCampaigns(response.results || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch campaigns');
      console.error('Error fetching campaigns:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Create new campaign
  const createCampaign = useCallback(async (campaignData: ReviewCampaignRequest): Promise<ReviewCampaign | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const newCampaign = await ReviewBoosterService.reviewBoosterCampaignsCreate(campaignData);
      setCampaigns(prev => [newCampaign, ...prev]);
      return newCampaign;
    } catch (err: any) {
      setError(err?.message || 'Failed to create campaign');
      console.error('Error creating campaign:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update campaign
  const updateCampaign = useCallback(async (id: string, campaignData: Partial<ReviewCampaignRequest>): Promise<ReviewCampaign | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const updatedCampaign = await ReviewBoosterService.reviewBoosterCampaignsPartialUpdate(id, campaignData);
      setCampaigns(prev => prev.map(c => c.id === id ? updatedCampaign : c));
      return updatedCampaign;
    } catch (err: any) {
      setError(err?.message || 'Failed to update campaign');
      console.error('Error updating campaign:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Delete campaign
  const deleteCampaign = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    
    try {
      await ReviewBoosterService.reviewBoosterCampaignsDestroy(id);
      setCampaigns(prev => prev.filter(c => c.id !== id));
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to delete campaign');
      console.error('Error deleting campaign:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // Toggle campaign status (activate/pause)
  const toggleCampaignStatus = useCallback(async (id: string, currentStatus: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    
    try {
      const campaign = campaigns.find(c => c.id === id);
      if (!campaign) throw new Error('Campaign not found');

      if (currentStatus === 'active') {
        await ReviewBoosterService.reviewBoosterCampaignsPauseCreate(id, campaign);
        setCampaigns(prev => prev.map(c => 
          c.id === id ? { ...c, status: 'paused' as any } : c
        ));
      } else {
        await ReviewBoosterService.reviewBoosterCampaignsActivateCreate(id, campaign);
        setCampaigns(prev => prev.map(c => 
          c.id === id ? { ...c, status: 'active' as any } : c
        ));
      }
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to toggle campaign status');
      console.error('Error toggling campaign status:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [campaigns]);

  // Get campaign statistics
  const getCampaignStats = useCallback(async (id: string): Promise<CampaignStats | null> => {
    try {
      const statsResponse: any = await ReviewBoosterService.reviewBoosterCampaignsStatsRetrieve(id);
      
      const campaignStats: CampaignStats = {
        totalRequests: statsResponse.total_requests || 0,
        sentCount: statsResponse.sent || 0,
        viewedCount: statsResponse.viewed || 0,
        submittedCount: statsResponse.submitted || 0,
        responseRate: statsResponse.total_requests > 0 
          ? Math.round((statsResponse.submitted / statsResponse.total_requests) * 100)
          : 0,
        averageRating: statsResponse.average_rating || undefined
      };
      
      setStats(prev => ({ ...prev, [id]: campaignStats }));
      return campaignStats;
    } catch (err: any) {
      // Don't log errors for subscription/permission issues - these are expected
      if (err.status === 403 || err.message?.includes('subscription') || err.message?.includes('Forbidden')) {
        // Silent fail for subscription errors - this is expected behavior
        return null;
      }
      console.error('Error fetching campaign stats:', err);
      return null;
    }
  }, []);

  // Load campaigns on mount
  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return {
    campaigns,
    loading,
    error,
    stats,
    fetchCampaigns,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    toggleCampaignStatus,
    getCampaignStats,
    clearError: () => setError(null)
  };
}