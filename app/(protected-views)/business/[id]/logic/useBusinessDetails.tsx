import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { BusinessService } from '@/lib/api/generated/services/BusinessService';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { toast } from "@/components/hooks/use-toast";

// Demo business data for when API calls fail
const DEMO_BUSINESS: UnifiedBusiness = {
  uuid: "demo-business-123",
  name: "Local Coffee Shop",
  description: "A cozy local coffee shop serving the best coffee in town",
  display_name: "Local Coffee Shop",
  url: "https://localcoffeeshop.example.com",
  address: "123 Main Street, San Francisco, CA 94103",
  latitude: 37.7749,
  longitude: -122.4194,
  place_id: "ChIJd8BlQ2BZwokRAFUEcm_qrcA",
  business_id: "local-coffee-shop-sf",
  cid: "123456789",
  fid: "demo-fid-123",
  phoneNumber: "+1 (415) 555-0123",
  status: "active" as any,
  variations: null,
  tags: "coffee,local-business,cafe",
  locations: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

export function useBusinessDetails() {
  const params = useParams() as { id?: string };
  const businessId = params?.id;
  
  const [business, setBusiness] = useState<UnifiedBusiness | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBusinessDetails = async () => {
    setIsLoading(true);
    try {
      if (businessId === "demo-business-123") {
        // Use demo data for the demo business
        setBusiness(DEMO_BUSINESS);
      } else {
        const response = await BusinessService.businessApiBusinessesRetrieve(businessId!);
        console.log('Business data from API:', response);
        setBusiness(response);
      }
    } catch (error) {
      console.error("Error fetching business details:", error);
      toast({
        title: "Error",
        description: "Failed to load business details. Using demo data.",
        variant: "destructive",
      });
      setBusiness(DEMO_BUSINESS);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch business details directly - OpenAPI is now configured immediately
  const initializeFetchBusinessDetails = () => {
    fetchBusinessDetails();
  };

  const handleBusinessUpdate = (updatedBusiness: UnifiedBusiness) => {
    setBusiness(updatedBusiness);
    toast({
      title: "Success",
      description: "Business information has been updated successfully.",
    });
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

  useEffect(() => {
    if (!businessId) return;
    initializeFetchBusinessDetails();
  }, [businessId]);

  return {
    business,
    businessId,
    isLoading,
    handleBusinessUpdate,
    getGoogleMapsUrl
  };
} 