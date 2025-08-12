"use client";

import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, Calendar, Users, MessageSquare, Play, Pause, Edit, AlertCircle, ChevronRight, Eye, Mail, UserPlus, Clock } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCampaigns } from '../logic/useCampaigns';
import PaywallAlert from './PaywallAlert';
import { isSubscriptionError } from '../utils/errorUtils';
import type { ReviewCampaign } from '@/lib/api/generated';

interface CampaignListProps {
  onEditCampaign: (campaign: ReviewCampaign) => void;
  onViewCampaign?: (campaign: ReviewCampaign) => void;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'paused': return 'bg-slate-100 text-slate-800 border-slate-200';
    default: return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export default function CampaignList({ onEditCampaign, onViewCampaign }: CampaignListProps) {
  const {
    campaigns,
    loading,
    error,
    stats,
    toggleCampaignStatus,
    deleteCampaign,
    getCampaignStats,
    clearError
  } = useCampaigns();

  // Load stats for all campaigns and set up polling
  useEffect(() => {
    campaigns.forEach(campaign => {
      if (!stats[campaign.id]) {
        getCampaignStats(campaign.id);
      }
    });

    // Set up polling for live updates every 30 seconds
    const pollInterval = setInterval(() => {
      campaigns.forEach(campaign => {
        getCampaignStats(campaign.id);
      });
    }, 30000);

    return () => clearInterval(pollInterval);
  }, [campaigns, stats, getCampaignStats]);

  const handleToggleStatus = async (campaign: ReviewCampaign) => {
    const success = await toggleCampaignStatus(campaign.id, campaign.status || 'paused');
    if (!success) {
      // Error is handled in the hook
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    const isTestMode = campaign?.test_mode;
    
    const message = isTestMode 
      ? 'Are you sure you want to delete this test campaign? This action cannot be undone.'
      : 'Are you sure you want to delete this campaign? This action cannot be undone.';
      
    if (confirm(message)) {
      await deleteCampaign(campaignId);
    }
  };

  if (loading) {
    return (
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <div className="text-slate-600">Loading campaigns...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 shadow-sm w-full">
      <CardContent className="pt-6">
        {error && (
          <div className="mb-4">
            {isSubscriptionError(error) ? (
              <PaywallAlert 
                title="Upgrade to Use Review Booster"
                subtitle="Access your review booster campaigns and analytics"
                className="mb-4"
              />
            ) : (
              <div className="flex items-center space-x-2 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearError}
                  className="text-red-600 hover:text-red-700"
                >
                  Dismiss
                </Button>
              </div>
            )}
          </div>
        )}
        <div className="space-y-4">
          {campaigns.map((campaign) => {
            const campaignStats = stats[campaign.id];

            return (
              <div
                key={campaign.id}
                className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer relative group"
                onClick={() => onViewCampaign && onViewCampaign(campaign)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onViewCampaign && onViewCampaign(campaign);
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    {/* Status badge at the top */}
                    <div className="mb-2 flex items-center gap-2">
                      <Badge variant="outline" className={getStatusColor(campaign.status || 'paused')}>
                        {(campaign.status || 'paused').charAt(0).toUpperCase() + (campaign.status || 'paused').slice(1)}
                      </Badge>
                      {campaign.test_mode && (
                        <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200">
                          ✨ Test Mode
                        </Badge>
                      )}
                    </div>

                    {/* Campaign name */}
                    <h3 className="font-semibold text-slate-900 mb-3">{campaign.name}</h3>

                    {/* Analytics badges */}
                    {campaignStats && (
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200">
                          <Mail className="w-3 h-3 mr-1" />
                          {campaignStats.sentCount} emails
                        </Badge>
                        <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                          <UserPlus className="w-3 h-3 mr-1" />
                          {campaignStats.submittedCount} contacts
                        </Badge>
                        <Badge variant="secondary" className="bg-purple-50 text-purple-700 border-purple-200">
                          <Eye className="w-3 h-3 mr-1" />
                          {campaignStats.viewedCount} visits
                        </Badge>
                        {campaignStats.totalRequests > campaignStats.sentCount && (
                          <Badge variant="secondary" className="bg-orange-50 text-orange-700 border-orange-200">
                            <Clock className="w-3 h-3 mr-1" />
                            {campaignStats.totalRequests - campaignStats.sentCount} pending
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Date and business info */}
                    <div className="space-y-1">
                      <div className="flex items-center text-sm text-slate-600">
                        <Calendar className="w-4 h-4 mr-1" />
                        {formatDate(campaign.created_at)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {campaign.business_name} • {campaign.business_address}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                    {campaign.status === 'active' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleStatus(campaign);
                        }}
                        className="border-slate-200 text-slate-600 hover:bg-slate-50"
                        disabled={loading}
                      >
                        <Pause className="w-4 h-4" />
                      </Button>
                    )}

                    {campaign.status === 'paused' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleStatus(campaign);
                        }}
                        className="border-blue-200 text-blue-600 hover:bg-blue-50"
                        disabled={loading}
                      >
                        <Play className="w-4 h-4" />
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditCampaign(campaign);
                      }}
                      className="border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-slate-200 text-slate-600 hover:bg-slate-50"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48" onClick={(e) => e.stopPropagation()}>
                        {onViewCampaign && (
                          <DropdownMenuItem onClick={() => onViewCampaign(campaign)}>
                            View Details & QR Code
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => handleDeleteCampaign(campaign.id)}
                          className="text-red-600 focus:text-red-600"
                        >
                          Delete Campaign
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            );
          })}

          {campaigns.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="text-slate-400 mb-4">
                <MessageSquare className="w-12 h-12 mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">No campaigns yet</h3>
              <p className="text-slate-600 mb-4">
                Create your first review booster campaign to start collecting more reviews.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}  