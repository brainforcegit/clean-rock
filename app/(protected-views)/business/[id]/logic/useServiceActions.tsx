import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from "@/components/hooks/use-toast";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { stripPhoneNumber } from '@/lib/utils/phoneUtils';

export function useServiceActions() {
  const router = useRouter();
  
  const [isCreatingRankTracker, setIsCreatingRankTracker] = useState(false);
  const [isCreatingCitations, setIsCreatingCitations] = useState(false);
  const [isCreatingGMB, setIsCreatingGMB] = useState(false);
  const [isAnalyzingCompetitors, setIsAnalyzingCompetitors] = useState(false);
  
  const [hasRankTracker, setHasRankTracker] = useState(false);
  const [hasGMB, setHasGMB] = useState(false);
  const [hasCompetitorAnalysis, setHasCompetitorAnalysis] = useState(false);

  const handleCreateRankTracker = async (business: UnifiedBusiness | null) => {
    if (!business) return;
    
    setIsCreatingRankTracker(true);
    try {
      // Create URL parameters for business data
      const params = new URLSearchParams();
      
      // Add basic business info as URL parameters
      if (business.url || getGoogleMapsUrl(business)) {
        params.set('url', business.url || getGoogleMapsUrl(business));
      }
      
      if (business.name) {
        params.set('businessName', business.name);
      }
      
      if (business.uuid) {
        params.set('businessId', business.uuid);
      }
      
      // Add location data if available
      if (business.latitude && business.longitude) {
        params.set('lat', business.latitude.toString());
        params.set('lng', business.longitude.toString());
      }
      
      // Add default keywords from business tags if available
      if (business.tags && business.tags.length > 0) {
        // Handle both string and array types for business.tags
        const tagsArray: string[] = Array.isArray(business.tags) 
          ? business.tags 
          : business.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        const defaultKeywords = tagsArray.slice(0, 3).join(',');
        params.set('keywords', defaultKeywords);
      }
      
      toast({
        title: "Redirecting to Rank Tracker",
        description: "Setting up your rank tracker with business details...",
      });
      
      // Navigate to rank tracker with URL parameters
      router.push(`/scan?${params.toString()}`);
    } catch (error) {
      console.error("Error setting up rank tracker:", error);
      toast({
        title: "Error",
        description: "Failed to setup rank tracker. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingRankTracker(false);
    }
  };

  const handleCreateCitations = async (business: UnifiedBusiness | null) => {
    if (!business) return;
    
    setIsCreatingCitations(true);
    try {
      // Create URL parameters for business data
      const params = new URLSearchParams();
      
      // Add business info as URL parameters
      if (business.name) {
        params.set('businessName', business.name);
      }
      
      if (business.uuid) {
        params.set('businessId', business.uuid);
      }
      
      if (business.address) {
        params.set('address', business.address);
      }
      
      if (business.url || getGoogleMapsUrl(business)) {
        params.set('url', business.url || getGoogleMapsUrl(business));
      }
      
      if (business.latitude && business.longitude) {
        params.set('lat', business.latitude.toString());
        params.set('lng', business.longitude.toString());
      }
      
      if (business.tags && business.tags.length > 0) {
        // Handle both string and array types for business.tags
        const tagsString = Array.isArray(business.tags) 
          ? business.tags.join(',') 
          : business.tags;
        params.set('tags', tagsString);
      }
      
      toast({
        title: "Redirecting to Citations",
        description: "Setting up your citations with business details...",
      });
      
      // Navigate to citations page with URL parameters
      router.push(`/citations?${params.toString()}`);
    } catch (error) {
      console.error("Error setting up citations:", error);
      toast({
        title: "Error",
        description: "Failed to setup citations. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingCitations(false);
    }
  };

  const handleCreateGMB = async () => {
    // Navigate directly to the GMB page
    router.push(`/gmb`);
  };

  const handleAnalyzeCompetitors = async (business: UnifiedBusiness | null) => {
    if (!business) return;
    
    setIsAnalyzingCompetitors(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2500));
      
      setHasCompetitorAnalysis(true);
      toast({
        title: "Success",
        description: "Competitor analysis completed successfully.",
      });
    } catch (error) {
      console.error("Error analyzing competitors:", error);
      toast({
        title: "Error",
        description: "Failed to analyze competitors. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzingCompetitors(false);
    }
  };

  // Generate Google Maps URL for the business
  const getGoogleMapsUrl = (business: UnifiedBusiness) => {
    if (business.latitude && business.longitude) {
      return `https://www.google.com/maps/place/${business.latitude},${business.longitude}`;
    } else if (business.address) {
      return `https://www.google.com/maps/search/${encodeURIComponent(business.address)}`;
    }
    return business.url || '';
  };

  return {
    isCreatingRankTracker,
    isCreatingCitations,
    isCreatingGMB,
    isAnalyzingCompetitors,
    hasRankTracker,
    hasGMB,
    hasCompetitorAnalysis,
    handleCreateRankTracker,
    handleCreateCitations,
    handleCreateGMB,
    handleAnalyzeCompetitors
  };
} 