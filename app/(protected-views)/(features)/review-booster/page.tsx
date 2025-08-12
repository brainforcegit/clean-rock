"use client";

import React, { useState, useEffect } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import CampaignList from './components/CampaignList';
import CampaignForm from './components/CampaignForm';
import { CampaignDetails } from './components/CampaignDetails';
import PaywallAlert from './components/PaywallAlert';
import { useAnalytics } from '@/hooks/use-analytics';
import { useAuth } from '@/contexts/auth-context';

// Utility function to check if user has access to Review Booster
function hasReviewBoosterAccess(user: any): boolean {
  if (!user) return false;
  
  // Check subscription plan - Review Booster is ONLY available for Enterprise and Pro plans
  const plan = user.subscription?.plan?.toLowerCase();
  if (!plan) return false;
  
  // Only allow Enterprise and Pro plans
  const allowedPlans = ['enterprise', 'pro'];
  return allowedPlans.includes(plan);
}

export default function ReviewBoosterPage() {
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null);
  const [showCampaignDetails, setShowCampaignDetails] = useState(false);
  const analytics = useAnalytics();
  const { user } = useAuth();

  useEffect(() => {
    analytics.track('review_booster_page_viewed', {
      view: showCampaignForm ? 'campaign_form' : showCampaignDetails ? 'campaign_details' : 'main'
    });
  }, [analytics, showCampaignForm, showCampaignDetails]);

  const handleNewCampaign = () => {
    analytics.track('review_booster_new_campaign_clicked');
    setSelectedCampaign(null);
    setShowCampaignForm(true);
  };

  const handleEditCampaign = (campaign: any) => {
    analytics.track('review_booster_edit_campaign_clicked', {
      campaign_id: campaign.id,
      campaign_name: campaign.name
    });
    setSelectedCampaign(campaign);
    setShowCampaignForm(true);
  };

  const handleViewCampaign = (campaign: any) => {
    analytics.track('review_booster_view_campaign_clicked', {
      campaign_id: campaign.id,
      campaign_name: campaign.name
    });
    setSelectedCampaign(campaign);
    setShowCampaignDetails(true);
  };

  const handleCloseCampaignForm = () => {
    setShowCampaignForm(false);
    setSelectedCampaign(null);
  };

  const handleCampaignCreated = (campaign: any) => {
    analytics.track('review_booster_campaign_created', {
      campaign_id: campaign.id,
      campaign_name: campaign.name,
      test_mode: campaign.test_mode
    });
    
    // Show the newly created campaign details
    setSelectedCampaign(campaign);
    setShowCampaignForm(false);
    setShowCampaignDetails(true);
  };

  const handleCloseCampaignDetails = () => {
    setShowCampaignDetails(false);
    setSelectedCampaign(null);
  };

  if (showCampaignForm) {
    return (
      <TooltipProvider>
        <div className="min-h-screen bg-slate-50">
          <div className="max-w-6xl mx-auto px-6 py-8">
            <CampaignForm
              campaign={selectedCampaign}
              onClose={handleCloseCampaignForm}
              onCampaignCreated={handleCampaignCreated}
            />
          </div>
        </div>
      </TooltipProvider>
    );
  }

  if (showCampaignDetails && selectedCampaign) {
    return (
      <TooltipProvider>
        <div className="min-h-screen bg-slate-50">
          <div className="max-w-6xl mx-auto px-6 py-8">
            <CampaignDetails
              campaignId={selectedCampaign.id}
              campaignName={selectedCampaign.name}
              businessName={selectedCampaign.business_name || "Your Business Name"}
              testMode={selectedCampaign.test_mode}
              onBack={handleCloseCampaignDetails}
            />
          </div>
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Review Booster</h1>
              <p className="text-slate-600 mt-2">
                Send automated email campaigns to boost your Google reviews
              </p>
            </div>
            <Button
              onClick={handleNewCampaign}
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
          </div>

          {/* Enterprise/Pro Plan Banner - Only show if user doesn't have access */}
          {!hasReviewBoosterAccess(user) && (
            <div className="mb-8">
              <PaywallAlert 
                title="Review Booster - Enterprise & Pro Only"
                subtitle="Automate your review collection with professional-grade tools"
                features={[
                  "Automated email campaigns",
                  "SMS review reminders",
                  "Advanced analytics & reporting",
                  "QR code generation & management"
                ]}
              />
            </div>
          )}

          {/* Main Content */}
          <div className="w-full">
            {/* Only show Campaigns for now - other tabs commented out */}
            <CampaignList
              onEditCampaign={handleEditCampaign}
              onViewCampaign={handleViewCampaign}
            />
            
            {/* <Tabs defaultValue="campaigns" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
                <TabsTrigger value="email-queue">Email Queue</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="campaigns" className="space-y-6">
                <CampaignList
                  onEditCampaign={handleEditCampaign}
                  onViewCampaign={handleViewCampaign}
                />
              </TabsContent>

              <TabsContent value="email-queue" className="space-y-6">
                <EmailQueueMonitor />
              </TabsContent>

              <TabsContent value="analytics" className="space-y-6">
                <AdvancedAnalytics />
              </TabsContent>

              <TabsContent value="settings" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <Card>
                      <CardHeader>
                        <CardTitle>Review Booster Settings</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground">
                          Additional settings and configuration options will be available here.
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                  <div className="lg:col-span-1">
                    <PlanRestrictionsCard />
                  </div>
                </div>
              </TabsContent>
            </Tabs> */}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
} 