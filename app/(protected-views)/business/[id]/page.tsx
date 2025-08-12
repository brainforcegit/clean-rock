"use client";

import React, { useState, useEffect } from 'react';
import { Loader2, BarChart, Globe2, Store, Search, Megaphone, UserPlus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { BusinessInfoBox } from '../components/business/BusinessInfoBox';
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import 'mapbox-gl/dist/mapbox-gl.css';
import { BusinessService } from '@/lib/api/generated/services/BusinessService';
import { toast } from "@/components/hooks/use-toast";

// Import custom hooks
import { useBusinessDetails } from './logic/useBusinessDetails';
import { useServiceActions } from './logic/useServiceActions';

// Import components
import {
  SubscriptionBanner,
  BusinessHeader,
  RankTrackerTab,
  CitationsTab,
  GMBTab,
  // GoogleAdsTab,
  LeadsTab
} from './components';
import { SEOAuditContainer } from './seo-audit';

// Import MapGrid dynamically to avoid SSR issues with mapbox-gl
const MapGrid = dynamic(() => import("../../(features)/scan/components/MapGrid"), {
  ssr: false,
  loading: () => <div className="w-full h-[350px] bg-gray-100 rounded-lg flex items-center justify-center">Loading map...</div>
});

export default function BusinessDetailsPage() {
  // Hooks
  const router = useRouter();
  
  // Custom hooks for business logic
  const { business, businessId, isLoading, handleBusinessUpdate } = useBusinessDetails();
  const serviceActions = useServiceActions();
  
  // Local state
  const [activeTab, setActiveTab] = useState("rank-tracker"); // Default to rank-tracker
  const [showLegacyWarning, setShowLegacyWarning] = useState(false);
  
  const { user } = useAuth();

  // Check if user is subscribed
  const isSubscribed = Boolean(user?.is_premium || 
                      (user?.subscription?.plan && user.subscription.plan.toLowerCase() !== 'free'));

  // Check if user has access to Leads tab
  const hasAccessToLeads = user?.email === 'aspdofiapoisdfpio@gmail.com' || user?.email === 'wpeter+devin@vt.edu' || user?.email === 'hassanhamza930@gmail.com' || user?.email === 'jacky@indexsy.com';

  // Set default tab to audit
  useEffect(() => {
    setActiveTab("seo-audit");
  }, []);

  // Check if business was created without CID
  useEffect(() => {
    if (business && !business.cid && !business.fid) {
      setShowLegacyWarning(true);
    }
  }, [business]);

  const handleDeleteBusiness = async () => {
    if (!businessId) return;
    
    try {
      await BusinessService.businessApiBusinessesDestroy(businessId);
      toast({
        title: "Business deleted successfully",
        description: "You can now add it again using the search box.",
      });
      router.push('/business');
    } catch (error) {
      console.error("Error deleting business:", error);
      toast({
        title: "Error",
        description: "Failed to delete business. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <SubscriptionBanner isSubscribed={isSubscribed} />
        <div className="container max-w-7xl mx-auto py-6 px-4">
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <SubscriptionBanner isSubscribed={isSubscribed} />
        <div className="container max-w-7xl mx-auto py-6 px-4">
          <div className="bg-white rounded-lg border p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Business not found</h3>
            <p className="text-gray-500 mb-6">
              The business you're looking for could not be found.
            </p>
            <Button 
              onClick={() => router.push('/business')}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Back to Businesses
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Subscription Banner */}
      <SubscriptionBanner isSubscribed={isSubscribed} />
      
      {/* Business Header */}
      <BusinessHeader business={business} />
      
      <div className="container max-w-7xl mx-auto px-4">
        {/* Main Layout: Business Info (Left) + Tabs (Right) */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Sidebar - Business Information */}
          <div className="w-full md:w-1/4 md:min-w-[300px] flex-shrink-0">
            <BusinessInfoBox 
              businessId={businessId} 
              businessData={business}
              onUpdate={handleBusinessUpdate}
            />
          </div>
          
          {/* Right Content - Tabs */}
          <div className="flex-1 min-w-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className={`grid w-full max-w-4xl ${hasAccessToLeads ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <TabsTrigger value="seo-audit" className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  <span className="hidden sm:inline">Audit</span>
                </TabsTrigger>
                {/* <TabsTrigger value="rank-tracker" className="flex items-center gap-2">
                  <BarChart className="h-4 w-4" />
                  <span className="hidden sm:inline">Rank Tracker</span>
                </TabsTrigger>
                <TabsTrigger value="citations" className="flex items-center gap-2">
                  <Globe2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Citations</span>
                </TabsTrigger> */}
                {/* <TabsTrigger value="gmb" className="flex items-center gap-2">
                  <Store className="h-4 w-4" />
                  <span className="hidden sm:inline">GMB</span>
                </TabsTrigger> */}
                {/* <TabsTrigger value="google-ads" className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4" />
                  <span className="hidden sm:inline">Google Ads</span>
                </TabsTrigger> */}
                {hasAccessToLeads && (
                  <TabsTrigger value="leads" className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4" />
                    <span className="hidden sm:inline">Leads</span>
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Tab Contents */}
              <TabsContent value="seo-audit" className="space-y-4">
                <SEOAuditContainer 
                  business={business}
                  businessId={businessId}
                />
              </TabsContent>

              {/* <TabsContent value="rank-tracker" className="space-y-4">
                <RankTrackerTab 
                  business={business}
                  hasRankTracker={serviceActions.hasRankTracker}
                  isCreatingRankTracker={serviceActions.isCreatingRankTracker}
                  handleCreateRankTracker={serviceActions.handleCreateRankTracker}
                />
              </TabsContent>

              <TabsContent value="citations" className="space-y-4">
                <CitationsTab 
                  business={business}
                  isCreatingCitations={serviceActions.isCreatingCitations}
                  handleCreateCitations={serviceActions.handleCreateCitations}
                />
              </TabsContent> */}

              {/* <TabsContent value="gmb" className="space-y-4">
                <GMBTab handleCreateGMB={serviceActions.handleCreateGMB} />
              </TabsContent> */}

              {/* <TabsContent value="google-ads" className="space-y-4">
                <GoogleAdsTab />
              </TabsContent> */}

              {hasAccessToLeads && (
                <TabsContent value="leads" className="space-y-4">
                  <LeadsTab />
                </TabsContent>
              )}
            </Tabs>
          </div>
        </div>
      </div>

      {/* Legacy Business Warning Dialog - Non-dismissable */}
      {/* <Dialog open={true} onOpenChange={() => {}}> */}
      <Dialog open={showLegacyWarning} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <AlertCircle className="h-5 w-5" />
              Business Update Required
            </DialogTitle>
            <DialogDescription className="space-y-3 pt-3">
              <p className="text-base">
                Great news! We've made major improvements to how we track your business rankings.
              </p>
              <p>
                This business was added before our update and needs to be recreated to work with the new features:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                <li>Compare your rankings over time</li>
                <li>Track your progress with beautiful charts</li>
                <li>Get accurate historical data</li>
                <li>See how you rank for different keywords</li>
              </ul>
              <p className="font-medium text-gray-900">
                It only takes 30 seconds! Just delete this business and add it again by searching for it in our autocomplete search box.
              </p>
              <p className="text-sm text-gray-600 italic">
                Don't worry - your scan history will be preserved and linked to the new business automatically.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => router.push('/business')}
            >
              Go Back
            </Button>
            <Button
              onClick={handleDeleteBusiness}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete & Recreate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 