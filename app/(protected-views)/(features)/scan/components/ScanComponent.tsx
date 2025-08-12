"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from "@/contexts/auth-context";
import { useAnalytics } from "@/hooks/use-analytics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { InfoCircledIcon } from "@radix-ui/react-icons";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { InfoIcon, X, Loader2, CheckCircle2, Copy, Code } from "lucide-react";
import dynamic from 'next/dynamic';
import SuccessMessage from "./SuccessMessage";
import { BusinessInfoBox } from "./business/BusinessInfoBox";
import useSWR, { mutate } from 'swr';
import axios from '@/lib/axios'; // Import the configured axios instance with auth interceptors
import { AxiosError } from 'axios'; // Import AxiosError directly from axios
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from "@/components/hooks/use-toast";
import { getStoredItems, addStoredItem, STORAGE_KEYS, cleanupStoredItems } from '@/lib/utils/local-storage';
import { RecentUrl } from '@/app/(protected-views)/types/recent-url';
import { truncateUrl } from '@/lib/utils/url-helpers';
import { usePlaces } from '../hooks/usePlaces';
import { BusinessCidApIsService } from '@/lib/api/generated/services/BusinessCidApIsService';
import { FindBusinessDataByCIDResponse } from '@/lib/api/generated/models/FindBusinessDataByCIDResponse';
import { ApiError } from '@/lib/api/generated/core/ApiError';
import { BusinessValidationRequest, BusinessValidation } from '@/lib/api';
import { ApiService } from '@/lib/api/generated/services/ApiService';

// Import MapGrid dynamically to avoid SSR issues with mapbox-gl
const MapGrid = dynamic(() => import("./MapGrid"), {
  ssr: false,
  loading: () => <div className="w-full h-[350px] bg-gray-100 rounded-lg flex items-center justify-center">Loading map...</div>
});

// For compatibility with existing code
interface GeocodingSuggestion {
  id: string;
  place_name: string;
  center: [number, number];
}

const fetcher = async (url: string) => {
  const result = await axios.get(url);
  return result.data.data || result.data; // Handle both { data: [...] } and direct array
};

// Common types
export interface ScanLocation {
  lat: number;
  lng: number;
}

export interface Keyword {
  id: string;
  term: string;
  avgRank: number;
}

export interface ScanData {
  id: string;
  businessId: string;
  business: string;
  address: string;
  searchTerm: string;
  location: ScanLocation;
  radius: number;
  status: "pending" | "processing" | "paused" | "completed" | "cancelled" | "failed";
  progress: number;
  createdAt: string;
  schedule: string | null;
  nextScan: string | null;
}

export interface ScanTimelineItem {
  id: string;
  date: string;
  formattedDate: string;
}

export interface KeywordRankings {
  [scanId: string]: Keyword[];
}

// Hook for active scan
export function useScan() {
  const { data: activeScan, error, isValidating } = useSWR<ScanData>('/api/scans/active/', fetcher, {
    refreshInterval: (data) =>
      data?.status === 'pending' || data?.status === 'processing' ? 5000 : 0,
    revalidateOnFocus: true
  });

  const createScan = async (scanData: Omit<ScanData, 'id' | 'status' | 'createdAt' | 'progress'>) => {
    try {
      const response = await axios.post('/api/scans/', scanData);
      // Update the cache with the new scan
      mutate('/api/scans/active/', response.data, false);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const startScan = async (scanId: string) => {
    try {
      const response = await axios.post(`/api/scans/${scanId}/start/`);
      // Update the cache with the started scan
      mutate('/api/scans/active/', response.data, false);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const pauseScan = async (scanId: string) => {
    try {
      const response = await axios.post(`/api/scans/${scanId}/pause/`);
      // Update the cache with the paused scan
      mutate('/api/scans/active/', response.data, false);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const cancelScan = async (scanId: string) => {
    try {
      await axios.post(`/api/scans/${scanId}/cancel/`);
      // Update the cache to reflect cancellation
      mutate('/api/scans/active/', null, false);
    } catch (error) {
      throw error;
    }
  };

  return {
    activeScan,
    isLoading: !error && !activeScan,
    error,
    createScan,
    startScan,
    pauseScan,
    cancelScan,
    isValidating
  };
}

// Hook for scan details
export function useScanDetail(scanId: string) {
  const { data: scan, error, isValidating } = useSWR<ScanData>(
    scanId ? `/api/scans/${scanId}/` : null,
    fetcher
  );

  return {
    scan,
    isLoading: !error && !scan,
    error,
    isValidating
  };
}

// Hook for scan timeline
export function useScanTimeline(scanId: string) {
  const { data, error, isValidating } = useSWR<{
    timeline: ScanTimelineItem[],
    keywordRankings: KeywordRankings
  }>(
    scanId ? `/api/scans/${scanId}/timeline/` : null,
    fetcher
  );

  return {
    timeline: data?.timeline || [],
    keywordRankings: data?.keywordRankings || {},
    isLoading: !error && !data,
    error,
    isValidating
  };
}

// Hook for scan history (list of all scans)
export function useScanHistory() {
  const { data: scans, error, isValidating } = useSWR<{count: number, results: ScanData[]}>('/api/scans/', fetcher);

  return {
    scans: scans?.results || [],
    isLoading: !error && !scans,
    error,
    isValidating
  };
}

export default function ScanComponent() {
  const { user } = useAuth();
  const analytics = useAnalytics();
  const [step, setStep] = useState(1);
  const [businessInput, setBusinessInput] = useState("");
  const [keywords, setKeywords] = useState("");
  const [keywordInput, setKeywordInput] = useState("");
  const [keywordBubbles, setKeywordBubbles] = useState<string[]>([]);
  const [pinCount, setPinCount] = useState(40);
  const [radius, setRadius] = useState(2.5);
  const [unit, setUnit] = useState("km");
  const [scanType, setScanType] = useState("one-time");
  const [frequency, setFrequency] = useState("weekly");
  const [testMode, setTestMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCreditAlert, setShowCreditAlert] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [hasModifiedAfterTestMode, setHasModifiedAfterTestMode] = useState(false);
  const [creditsRequired, setCreditsRequired] = useState(0);
  // Get user's real credit balance from auth context
  const { user: authUser } = useAuth();
  const availableCredits = authUser?.subscription?.credit_balance || 0;
  const [isClient, setIsClient] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState<GeocodingSuggestion[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{
    name: string;
    coordinates: [number, number] | null;
  }>({ name: "", coordinates: null });
  const [businessUuid, setBusinessUuid] = useState<string | null>(null);
  const [businessData, setBusinessData] = useState<any>(null);
  const [isValidatingBusiness, setIsValidatingBusiness] = useState(false);
  const [recentUrls, setRecentUrls] = useState<RecentUrl[]>([]);
  const [recentKeywords, setRecentKeywords] = useState<string[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [autocompleteBusinessDetails, setAutocompleteBusinessDetails] = useState<any>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Add formatNumber utility function
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  useEffect(() => {
    // Only set client-side state after component mounts to prevent hydration mismatch
    setIsClient(true);
    
    // Track scan page view
    analytics.events.scanPageViewed({
      has_url_params: !!searchParams.get('url'),
      scan_credits: availableCredits,
      is_premium: user?.is_premium || false,
    });
    
    // Process URL parameters for business data
    if (searchParams) {
      // Get business URL
      const urlParam = searchParams.get('url');
      if (urlParam) {
        setBusinessInput(urlParam);
      }
      
      // Get business name for location display
      const businessNameParam = searchParams.get('businessName');
      
      // Get business ID for direct business data fetching
      const businessIdParam = searchParams.get('businessId');
      if (businessIdParam) {
        setBusinessUuid(businessIdParam);
      }
      
      // Get location coordinates if available
      const latParam = searchParams.get('lat');
      const lngParam = searchParams.get('lng');
      if (latParam && lngParam && !isNaN(Number(latParam)) && !isNaN(Number(lngParam))) {
        setSelectedLocation({
          name: businessNameParam || '',
          coordinates: [Number(lngParam), Number(latParam)]
        });
        
        // Set business data for validation if we have location data
        setBusinessData({
          name: businessNameParam,
          latitude: Number(latParam),
          longitude: Number(lngParam),
          url: urlParam
        });
      }
      
      // Get keywords
      const keywordsParam = searchParams.get('keywords');
      if (keywordsParam) {
        const keywordsList = keywordsParam.split(',').map(k => k.trim()).filter(k => k.length > 0);
        setKeywords(keywordsList.join('\n'));
        setKeywordBubbles(keywordsList);
      }
      
      // Get pin count
      const pinCountParam = searchParams.get('pinCount');
      if (pinCountParam !== null && !isNaN(Number(pinCountParam))) {
        setPinCount(Number(pinCountParam));
      } else {
        setPinCount(40);
      }
      
      // Get radius
      const radiusParam = searchParams.get('radius');
      if (radiusParam !== null && !isNaN(Number(radiusParam))) {
        setRadius(Number(radiusParam));
      } else {
        setRadius(2.5);
      }
      
      // Get scan type
      const scanTypeParam = searchParams.get('scanType');
      if (scanTypeParam && (scanTypeParam === 'one-time' || scanTypeParam === 'recurring')) {
        setScanType(scanTypeParam === 'one-time' ? "one-time" : "repeating");
        
        // Get frequency if it's a recurring scan
        if (scanTypeParam === 'recurring') {
          const frequencyParam = searchParams.get('frequency');
          if (frequencyParam && ['daily', 'weekly', 'monthly'].includes(frequencyParam)) {
            setFrequency(frequencyParam);
          }
        }
      }
      
      // Show success message if business data was loaded from URL
      if (businessNameParam && urlParam) {
        toast({
          title: "Business Information Loaded",
          description: `Prepopulated with details for ${businessNameParam}`,
        });
      }
    }
    
    // Load recent URLs and keywords from localStorage
    if (typeof window !== 'undefined') {
      try {
        // Clean up any corrupted data first
        cleanupStoredItems(STORAGE_KEYS.RECENT_URLS);
        
        const storedUrls = getStoredItems<RecentUrl>(STORAGE_KEYS.RECENT_URLS);
        const storedKeywords = getStoredItems<string>(STORAGE_KEYS.RECENT_KEYWORDS);
        
        console.log('Loaded recent URLs:', storedUrls);
        console.log('Loaded recent keywords:', storedKeywords);
        
        setRecentUrls(storedUrls);
        setRecentKeywords(storedKeywords);
      } catch (error) {
        console.error('Error loading stored data:', error);
        // Don't block other functionality if there's an error
      }
    }
    
    // Initialize keyword bubbles from keywords string if any
    if (keywords && keywordBubbles.length === 0) {
      const initialKeywords = keywords
        .split(/\n|,/)
        .map(k => k.trim())
        .filter(k => k.length > 0);
      setKeywordBubbles(initialKeywords);
    }
  }, []);

  useEffect(() => {
    if (isClient) {
      calculateCredits();
    }
  }, [isClient, pinCount, radius, unit, scanType, frequency, keywordBubbles, testMode]);

  // Check if user has enough credits and show alert if needed
  useEffect(() => {
    if (isClient && creditsRequired > availableCredits && !testMode) {
      setShowCreditAlert(true);
    } else {
      setShowCreditAlert(false);
    }
  }, [isClient, creditsRequired, availableCredits, testMode]);

  // Add a function to detect if input is likely a URL
  const isLikelyUrl = (input: string): boolean => {
    // Simple check for URL-like patterns, including CID URLs
    return input.includes('maps.google.com') || 
           input.includes('goo.gl') ||
           input.includes('google.com/maps') ||
           input.includes('http://') || 
           input.includes('https://') ||
           isCidUrl(input);
  };

  // Add a function to detect CID patterns in Google Maps URLs
  const isCidUrl = (input: string): boolean => {
    // Check for various CID patterns in Google Maps URLs:
    // - https://maps.google.com/?cid=12345678901234567890
    // - https://maps.google.com/maps?cid=12345678901234567890
    // - https://www.google.com/maps?cid=12345678901234567890
    // Also handle URLs with additional parameters
    const cidPatterns = [
      /https:\/\/maps\.google\.com\/\?cid=\d+/,
      /https:\/\/maps\.google\.com\/maps\?cid=\d+/,
      /https:\/\/www\.google\.com\/maps\?cid=\d+/,
      /https:\/\/maps\.google\.com\/\?.*[&?]cid=\d+/,
      /https:\/\/maps\.google\.com\/maps\?.*[&?]cid=\d+/,
      /https:\/\/www\.google\.com\/maps\?.*[&?]cid=\d+/
    ];
    
    return cidPatterns.some(pattern => pattern.test(input));
  };

  // Add a function to extract CID from URL for validation
  const extractCidFromUrl = (url: string): string | null => {
    const cidMatch = url.match(/[&?]cid=(\d+)/);
    return cidMatch ? cidMatch[1] : null;
  };

  // Use a derived state to determine when to show suggestions
  // Hide suggestions initially when test mode is enabled, but show them if user modifies the input
  const shouldShowSuggestions = businessInput.trim().length > 2 && !isLikelyUrl(businessInput) && (!testMode || hasModifiedAfterTestMode);
  
  // Use the usePlaces hook with a debounce of 500ms and only when needed
  const { suggestions: placeSuggestions, loading: placesLoading, getDetails } = usePlaces(
    shouldShowSuggestions ? businessInput : ""
  );

  const handleBusinessInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBusinessInput(e.target.value);
    // Clear stored place ID and business details when user types manually
    if (selectedPlaceId) {
      setSelectedPlaceId(null);
    }
    if (autocompleteBusinessDetails) {
      setAutocompleteBusinessDetails(null);
    }
    // Mark that user has modified the input after test mode was enabled
    if (testMode && !hasModifiedAfterTestMode) {
      setHasModifiedAfterTestMode(true);
    }
    // No need for additional logic here as usePlaces will handle the debounce
  };

  const handleSuggestionSelect = async (suggestion: { placeId: string; text: string; fullData: any }) => {
    // Set UI to loading state
    setIsValidatingBusiness(true);
    
    // Store the place ID for later use in validation
    setSelectedPlaceId(suggestion.placeId);
    
    // Helper function to safely extract text from Google Places API response
    const extractText = (value: any): string => {
      if (typeof value === 'string') {
        return value;
      }
      if (value && typeof value === 'object' && value.text) {
        return value.text;
      }
      return '';
    };
    
    try {
      // Fetch full place details using the placeId
      console.log('Fetching place details for:', suggestion.text, 'with placeId:', suggestion.placeId);
      const placeDetails = await getDetails(suggestion.placeId);
      
      // Log the complete response for debugging
      console.log('Complete place details response:', placeDetails);
      
      // Use the Google Maps URI directly from the API response
      let mapUrl = placeDetails.googleMapsUri;
      
      // Safely extract text values from the API response
      const businessName = extractText(placeDetails.displayName) || suggestion.text;
      const businessAddress = extractText(placeDetails.formattedAddress) || extractText(placeDetails.shortFormattedAddress);
      
      // Prepare business details payload
      const businessDetails = {
        name: businessName,
        place_id: suggestion.placeId,
        address: businessAddress,
        latitude: placeDetails.location?.latitude,
        longitude: placeDetails.location?.longitude,
        variations: placeDetails.alternativeNames || [],
        business_id: suggestion.placeId
      };
      
      // Store the complete autocomplete business details
      setAutocompleteBusinessDetails({
        url: mapUrl || placeDetails.googleMapsUri,
        place_id: suggestion.placeId,
        business_details: businessDetails
      });
      
      // Set the business input to the URL
      if (mapUrl || placeDetails.googleMapsUri) {
        console.log('Using URL:', mapUrl || placeDetails.googleMapsUri);
        setBusinessInput(mapUrl || placeDetails.googleMapsUri);
        
        // Set business data for validation (backwards compatibility)
        setBusinessData({
          name: businessName,
          address: businessAddress,
          latitude: placeDetails.location?.latitude,
          longitude: placeDetails.location?.longitude,
          place_id: suggestion.placeId,
          business_info: placeDetails
        });
        
        // Set the location coordinates if available
        if (placeDetails.location) {
          setSelectedLocation({
            name: businessName,
            coordinates: [placeDetails.location.longitude, placeDetails.location.latitude]
          });
        }
      } else {
        console.error('No Google Maps URI in the response:', placeDetails);
        setError("We couldn't get the Google Maps link for this business. Please paste a Google Maps URL directly in the search field.");
        setBusinessInput(suggestion.text);
      }
    } catch (error) {
      console.error('Error fetching place details:', error);
      setError("We couldn't load the business details. Please try searching again or paste a Google Maps URL directly.");
      setBusinessInput(suggestion.text);
    } finally {
      setIsValidatingBusiness(false);
    }
  };

  const handleKeywordsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setKeywords(e.target.value);
  };

  const handleKeywordInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setKeywordInput(e.target.value);
  };

  // Helper function to parse keywords from text with various separators
  const parseKeywords = (text: string): string[] => {
    // First normalize all line breaks and separators to commas
    const normalizedText = text.replace(/[\n;]/g, ',');
    // Then split by commas, trim whitespace, and filter out empty strings
    return normalizedText
      .split(',')
      .map(keyword => keyword.trim().toLowerCase()) // Convert to lowercase for case-insensitive comparison
      .filter(keyword => keyword.length > 0)
      .filter((keyword, index, self) => self.indexOf(keyword) === index); // Remove duplicates within pasted text
  };

  const handleKeywordInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && keywordInput.trim()) {
      e.preventDefault();
      
      // Use parseKeywords to handle the input consistently
      const newKeywords = parseKeywords(keywordInput);
      
      // Add each keyword as a separate bubble, checking against existing bubbles
      newKeywords.forEach(keyword => {
        if (keyword && !keywordBubbles.map(k => k.toLowerCase()).includes(keyword.toLowerCase())) {
          addKeyword(keyword);
        }
      });
      
      // Clear the input field after processing
      setKeywordInput('');
    }
  };
  
  const addKeyword = (keyword: string) => {
    const normalizedKeyword = keyword.trim();
    if (normalizedKeyword && !keywordBubbles.map(k => k.toLowerCase()).includes(normalizedKeyword.toLowerCase())) {
      const newKeywords = [...keywordBubbles, normalizedKeyword];
      setKeywordBubbles(newKeywords);
      setKeywords(newKeywords.join('\n'));
      
      // Store the keyword in localStorage
      try {
        if (isClient) {
          const updatedKeywords = addStoredItem(STORAGE_KEYS.RECENT_KEYWORDS, normalizedKeyword);
          setRecentKeywords(updatedKeywords);
        }
      } catch (error) {
        console.error('Error storing keyword:', error);
      }
    }
  };

  const handleKeywordInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault(); // Prevent default paste behavior
    
    const pastedText = e.clipboardData.getData('text');
    if (!pastedText.trim()) return;

    // Use the parseKeywords helper function to process the pasted text
    const newKeywords = parseKeywords(pastedText);
    
    // Add all keywords at once to avoid state update issues
    if (newKeywords.length > 0) {
      const uniqueKeywords = newKeywords.filter(
        keyword => !keywordBubbles.map(k => k.toLowerCase()).includes(keyword.toLowerCase())
      );
      if (uniqueKeywords.length > 0) {
        const updatedKeywords = [...keywordBubbles, ...uniqueKeywords];
        setKeywordBubbles(updatedKeywords);
        setKeywords(updatedKeywords.join('\n'));
        
        // Store keywords in localStorage
        uniqueKeywords.forEach(keyword => {
          try {
            if (isClient && keyword.trim()) {
              const updatedKeywords = addStoredItem(STORAGE_KEYS.RECENT_KEYWORDS, keyword.trim());
              setRecentKeywords(updatedKeywords);
            }
          } catch (error) {
            console.error('Error storing keyword:', error);
          }
        });
      }
    }
  };

  const removeKeyword = (keyword: string) => {
    const newKeywords = keywordBubbles.filter(k => k !== keyword);
    setKeywordBubbles(newKeywords);
    setKeywords(newKeywords.join('\n'));
  };

  const validateBusiness = async (): Promise<boolean> => {
    // For testing purposes, log whether we're in test mode
    console.log('Test mode:', testMode);
    
    if (!businessInput.trim()) {
      setError("Please enter a business name or paste a Google Maps URL to get started.");
      return false;
    }

    setIsValidatingBusiness(true);
    setError(null);
    console.log('Validating business:', businessInput);

    try {
      // First check if we have autocomplete business details with location data
      if (autocompleteBusinessDetails && 
          autocompleteBusinessDetails.business_details &&
          autocompleteBusinessDetails.business_details.latitude !== undefined &&
          autocompleteBusinessDetails.business_details.longitude !== undefined) {
        
        console.log('Using autocomplete business details directly:', autocompleteBusinessDetails);
        
        // We have complete business data from autocomplete, use it directly
        const businessDetails = autocompleteBusinessDetails.business_details;
        
        // Set the business location from the autocomplete data
        setSelectedLocation({
          name: businessDetails.name || businessInput,
          coordinates: [businessDetails.longitude, businessDetails.latitude]
        });
        
        // For autocomplete, we'll generate a temporary UUID or use the place_id as identifier
        // The backend will handle creating/finding the business record
        setBusinessUuid(businessDetails.place_id);
        console.log('Using place_id as business identifier:', businessDetails.place_id);
        
        // Store the business data for the BusinessInfoBox
        setBusinessData({
          name: businessDetails.name,
          address: businessDetails.address,
          latitude: businessDetails.latitude,
          longitude: businessDetails.longitude,
          business_id: businessDetails.business_id,
          place_id: businessDetails.place_id,
          business_info: businessDetails
        });
        
        setIsValidatingBusiness(false);
        return true;
      }

      // Check if this is a CID URL
      if (isCidUrl(businessInput)) {
        console.log('Detected CID URL, using CID API:', businessInput);
        
        // Validate CID format
        const cidValue = extractCidFromUrl(businessInput);
        if (!cidValue || cidValue.length < 10) {
          setError("This doesn't look like a valid Google Maps URL. Please copy the URL directly from Google Maps and try again.");
          setIsValidatingBusiness(false);
          return false;
        }
        
        try {
          const cidResponse: FindBusinessDataByCIDResponse = await BusinessCidApIsService.businessApiBusinessesFindBusinessDataByCidRetrieve(businessInput);
          console.log('CID API response:', cidResponse);
          
          if (cidResponse.business) {
            // Extract business information from the CID response
            const business = cidResponse.business;
            
            // Check if business has location data
            if (business.latitude === undefined || business.latitude === null || 
                business.longitude === undefined || business.longitude === null) {
              console.error('Missing location data in CID response:', business);
              setError("This business doesn't have a clear location on Google Maps. Please make sure the business has a physical address and try a different Google Maps URL.");
              setIsValidatingBusiness(false);
              return false;
            }

            // Set the business location from the CID API response
            // Preserve the prefilled business name if it exists (from business route)
            const prefilledBusinessName = selectedLocation?.name || businessData?.name;
            setSelectedLocation({
              name: prefilledBusinessName || business.name || businessInput,
              coordinates: [business.longitude, business.latitude]
            });
            
            // Store the UUID from the business object
            setBusinessUuid(business.uuid);
            console.log('Setting business UUID from CID response:', business.uuid);
            
            // Store the business data for the BusinessInfoBox
            // Preserve prefilled name if available
            setBusinessData({
              name: prefilledBusinessName || business.name,
              address: business.address,
              latitude: business.latitude,
              longitude: business.longitude,
              business_id: business.business_id,
              place_id: business.place_id,
              business_info: business
            });
            
            setIsValidatingBusiness(false);
            return true;
          } else {
            setError("We couldn't find this business. Please use the search field instead - it has Google autocomplete to help you find your business easily.");
            setIsValidatingBusiness(false);
            return false;
          }
        } catch (cidError) {
          console.error('Error calling CID API:', cidError);
          
          // Provide more specific error messages based on error type
          if (cidError instanceof ApiError) {
            const status = cidError.status;
            const responseBody = cidError.body;
            
            if (status === 404) {
              setError("We couldn't find this business. Please use the search field instead - it has Google autocomplete to help you find your business easily.");
            } else if (status === 403) {
              setError("We can't access this business information from the URL. Please use the search field instead - it has Google autocomplete to help you find your business.");
            } else if (status === 401) {
              setError("Your session has expired. Please refresh the page and sign in again to continue.");
            } else if (status === 429) {
              setError("You're searching too quickly. Please wait a few seconds and try again.");
            } else if (status >= 500) {
              setError("Our servers are having trouble right now. Please wait a minute and try again.");
            } else if (responseBody && typeof responseBody === 'object' && 'message' in responseBody) {
              setError(`We couldn't load the business information: ${responseBody.message}. Please use the search field instead - it has Google autocomplete to help you find your business.`);
            } else {
              setError(`Something went wrong loading this business (Error ${status}). Please use the search field instead - it has Google autocomplete to help you find your business.`);
            }
          } else if (cidError instanceof Error) {
            if (cidError.message.includes('404') || cidError.message.includes('not found')) {
              setError("We couldn't find this business. Please use the search field instead - it has Google autocomplete to help you find your business easily.");
            } else if (cidError.message.includes('403') || cidError.message.includes('permission')) {
              setError("We can't access this business information from the URL. Please use the search field instead - it has Google autocomplete to help you find your business.");
            } else if (cidError.message.includes('500') || cidError.message.includes('server')) {
              setError("Our servers are having trouble right now. Please wait a minute and try again.");
            } else if (cidError.message.includes('Network Error') || cidError.message.includes('timeout')) {
              setError("Connection problem detected. Please check your internet connection and try again.");
            } else {
              setError(`We couldn't load this business: ${cidError.message}. Please use the search field instead - it has Google autocomplete to help you find your business.`);
            }
          } else {
            setError("We couldn't load this business from the Google Maps URL. Please use the search field instead - it has Google autocomplete to help you find your business easily.");
          }
          
          setIsValidatingBusiness(false);
          return false;
        }
      }

      // Regular validation for non-CID URLs (manually entered URLs)
      console.log("inputs are", businessInput, selectedPlaceId);

      if (autocompleteBusinessDetails) {
        // User selected from autocomplete - use structured data directly
        console.log('Using autocomplete business details:', autocompleteBusinessDetails);
        
        const businessDetails = autocompleteBusinessDetails.business_details;
        
        // Set the business location from the autocomplete data
        setSelectedLocation({
          name: businessDetails.name || businessInput,
          coordinates: [businessDetails.longitude, businessDetails.latitude]
        });
        
        // For autocomplete, we'll use the place_id as identifier
        setBusinessUuid(businessDetails.place_id);
        console.log('Using place_id as business identifier:', businessDetails.place_id);
        
        // Store the business data for the BusinessInfoBox
        setBusinessData({
          name: businessDetails.name,
          address: businessDetails.address,
          latitude: businessDetails.latitude,
          longitude: businessDetails.longitude,
          business_id: businessDetails.business_id,
          place_id: businessDetails.place_id,
          business_info: businessDetails
        });
        
        setIsValidatingBusiness(false);
        return true;
      } else {
        // Manual URL entry - call backend validation to get location data
        // but prevent business record creation
        console.log('Validating manual URL with backend to get location data:', businessInput);
        
        // Check if it looks like a valid Google Maps URL first
        const isValidGoogleMapsUrl = (url: string): boolean => {
          const googleMapsPatterns = [
            /maps\.google\.com/,
            /maps\.app\.goo\.gl/,
            /goo\.gl\/maps/,
            /google\.com\/maps/
          ];
          return googleMapsPatterns.some(pattern => pattern.test(url));
        };
        
        if (!isValidGoogleMapsUrl(businessInput)) {
          setError("This doesn't look like a valid Google Maps URL. Please copy the URL directly from Google Maps and try again.");
          setIsValidatingBusiness(false);
          return false;
        }
        
        // Call backend validation to get location data without creating business records
        // We'll use a special flag or approach to indicate this is for scanning only
        try {
          const requestPayload = { 
            url: businessInput,
            validation_only: true,
          } as BusinessValidationRequest;
          console.log('Sending validation request for location data only:', requestPayload);

          const validationResponse = await ApiService.apiBusinessesValidateCreate(requestPayload);
          
          console.log('Validation response for location data:', validationResponse);

          if ((validationResponse as any).status === 'success' && (validationResponse as any).business_info) {
            // Check if business_info contains the required location data
            if ((validationResponse as any).business_info.latitude === undefined || 
                (validationResponse as any).business_info.longitude === undefined) {
              console.error('Missing location data in validation response:', (validationResponse as any).business_info);
              setError("This business doesn't have a clear location on Google Maps. Please make sure the business has a physical address and try a different Google Maps URL.");
              setIsValidatingBusiness(false);
              return false;
            }

            // Extract business name from response or URL
            const businessName = (validationResponse as any).business_info.name || 
                               extractBusinessNameFromUrl(businessInput);
            
            // Set the business location from the API response
            setSelectedLocation({
              name: businessName,
              coordinates: [
                (validationResponse as any).business_info.longitude,
                (validationResponse as any).business_info.latitude
              ]
            });
            
            // Generate a temporary identifier for the scan (don't use backend UUID)
            const tempId = `temp_scan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            setBusinessUuid(tempId);
            console.log('Using temporary identifier for non-CID URL scan:', tempId);
            
            // Store the business data for the BusinessInfoBox and map preview
            setBusinessData({
              name: businessName,
              address: (validationResponse as any).business_info.address,
              latitude: (validationResponse as any).business_info.latitude,
              longitude: (validationResponse as any).business_info.longitude,
              business_id: (validationResponse as any).business_info.business_id,
              place_id: (validationResponse as any).business_info.place_id,
              business_info: (validationResponse as any).business_info
            });
            
            setIsValidatingBusiness(false);
            return true;
          } else {
            // If backend validation fails, fall back to client-side approach
            console.log('Backend validation failed, falling back to client-side approach');
            const businessName = extractBusinessNameFromUrl(businessInput);
            
            setSelectedLocation({
              name: businessName,
              coordinates: null // No coordinates available for map preview
            });
            
            const tempId = `temp_scan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            setBusinessUuid(tempId);
            
            setBusinessData({
              name: businessName,
              address: null,
              latitude: null,
              longitude: null,
              business_id: null,
              place_id: null,
              business_info: null
            });
            
            setIsValidatingBusiness(false);
            return true;
          }
        } catch (validationError) {
          console.error('Backend validation failed, falling back to client-side approach:', validationError);
          
          // Fall back to client-side validation if backend fails
          const businessName = extractBusinessNameFromUrl(businessInput);
          
          setSelectedLocation({
            name: businessName,
            coordinates: null // No coordinates available for map preview
          });
          
          const tempId = `temp_scan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          setBusinessUuid(tempId);
          
          setBusinessData({
            name: businessName,
            address: null,
            latitude: null,
            longitude: null,
            business_id: null,
            place_id: null,
            business_info: null
          });
          
          setIsValidatingBusiness(false);
          return true;
        }
      }
      
      // Helper function to extract business name from URL
      function extractBusinessNameFromUrl(url: string): string {
        try {
          const urlObj = new URL(url);
          const searchParams = urlObj.searchParams;
          
          // Look for common parameters that might contain business name
          const nameParams = ['q', 'query', 'place'];
          for (const param of nameParams) {
            const value = searchParams.get(param);
            if (value && value.length > 3) {
              return value.replace(/[+]/g, ' ').trim();
            }
          }
          
          // If no name found, return a generic name
          return "Business from Google Maps";
        } catch {
          return "Business from Google Maps";
        }
      }
    } catch (err) {
      console.error('Error validating business, please resubmit Google Maps URL of the business:', err);
      
      if (err instanceof ApiError) {
        const status = err.status;
        const responseBody = err.body;
        
        if (status === 404) {
          setError("We couldn't find this business. Please use the search field instead - it has Google autocomplete to help you find your business easily.");
        } else if (status === 403) {
          setError("We can't access this business information from the URL. Please use the search field instead - it has Google autocomplete to help you find your business.");
        } else if (status === 401) {
          setError("Your session has expired. Please refresh the page and sign in again to continue.");
        } else if (status === 429) {
          setError("You're searching too quickly. Please wait a few seconds and try again.");
        } else if (status >= 500) {
          setError("Our servers are having trouble right now. Please wait a minute and try again.");
        } else if (responseBody && typeof responseBody === 'object' && 'message' in responseBody) {
          setError(`We couldn't load the business information: ${responseBody.message}. Please use the search field instead - it has Google autocomplete to help you find your business.`);
        } else {
          setError(`Something went wrong loading this business (Error ${status}). Please use the search field instead - it has Google autocomplete to help you find your business.`);
        }
      } else if (err instanceof AxiosError && err.response?.data) {
        const responseData = err.response.data;
        
        // More specific error messages based on error type
        if (responseData.error_type === 'invalid_url') {
          setError("This doesn't look like a valid Google Maps URL. Please copy the URL directly from Google Maps and try again.");
        } else if (responseData.error_type === 'not_found') {
          setError("We couldn't find this business in your account. Try manually searching for the business name in the search field.");
        } else if (responseData.error_type === 'rate_limit') {
          setError("You're searching too quickly. Please wait a few seconds and try again.");
        } else if (responseData.error_code === 'permission_denied') {
          setError("We don't have access to this business information. Try searching for the business name manually instead of using the Google Maps URL.");
        } else if (responseData.error_code === 'invalid_business_type') {
          setError("This doesn't look like a business listing. Please make sure you're using a Google Maps URL that shows a business location.");
        } else {
          setError(responseData.message || "We couldn't validate this business. Please check the URL and try searching again.");
        }
      } else if (err instanceof AxiosError && err.code === 'ECONNABORTED') {
        setError("The request took too long to complete. Please check your internet connection and try again.");
      } else if (err instanceof AxiosError && !err.response) {
        setError("Connection problem detected. Please check your internet connection and try again.");
      } else {
        setError("We couldn't validate this business. Please check the URL and try searching again.");
      }
      
      setIsValidatingBusiness(false);
      return false;
    }
  };

  const calculateCredits = () => {
    // If test mode is enabled, no credits are used
    if (testMode) {
      setCreditsRequired(0);
      return;
    }
    
    // Each pin costs 5 credits
    const creditsPerPin = 5;
    
    // Use keywordBubbles.length directly for consistency with UI display
    const keywordCount = keywordBubbles.length || 1; // Ensure we don't multiply by zero

    // Apply multiplier based on scan type and frequency
    let multiplier = 1;
    if (scanType === "repeating") {
      switch (frequency) {
        case "daily":
          multiplier = 30;
          break;
        case "weekly":
          multiplier = 4;
          break;
        case "monthly":
          multiplier = 1;
          break;
        default:
          multiplier = 1;
      }
    }

    // Calculate total credits needed
    const baseCost = pinCount * creditsPerPin * keywordCount;
    const scanCredits = Math.ceil(baseCost * multiplier);
    setCreditsRequired(scanCredits);
    return scanCredits;
  };

  const handleNextStep = async (e: React.FormEvent) => {
    // When on step 2, prevent form submission and show confirmation dialog instead
    if (step === 2) {
      e.preventDefault();
      setShowConfirmation(true);
      return;
    }

    // In test mode, skip all validations and go directly to preview
    if (testMode) {
      // Set hardcoded test location for New York City Hall
      setSelectedLocation({
        name: "New York City Hall",
        coordinates: [-74.0060, 40.7128] // [lng, lat] format - NYC coordinates
      });
      setError(null);
      setStep(2);
      return;
    }

    // Basic validations
    if (!businessInput.trim()) {
      setError("Please enter a business name or paste a Google Maps URL to get started.");
      return;
    }

    // Automatically add any text in the keyword input field as a keyword
    if (keywordInput.trim()) {
      addKeyword(keywordInput.trim());
    }

    if (keywordBubbles.length === 0 && !keywordInput.trim()) {
      setError("Please add at least one keyword to track. Type a keyword and press Enter to add it.");
      return;
    }

    // Credit validation
    if (!testMode && creditsRequired > availableCredits) {
      setError("You don't have enough credits for this scan. Try enabling test mode or upgrade your plan to get more credits.");
      return;
    }

    // Business validation
    const businessValidated = await validateBusiness();
    if (!businessValidated) {
      return;
    }

    // If all validations pass
    setError(null);
    setStep(2);
  };

  const handleSubmit = async () => {
    if (typeof window === 'undefined') return;

    setIsSubmitting(true);
    setError(null);

    // Track scan started
    analytics.events.scanStarted({
      scan_type: scanType,
      test_mode: testMode,
      keyword_count: keywordBubbles.length,
      pin_count: pinCount,
      radius: radius,
      radius_unit: unit,
      credits_required: creditsRequired,
      user_credits: availableCredits,
      frequency: scanType === 'repeating' ? frequency : null,
    });

    try {
      // Credit validation before submission
      if (!testMode && creditsRequired > availableCredits) {
        setError("You don't have enough credits for this scan. Try enabling test mode or upgrade your plan to get more credits.");
        setIsSubmitting(false);
        setShowConfirmation(false);
        
        // Track insufficient credits
        analytics.events.scanFailed('insufficient_credits', {
          credits_required: creditsRequired,
          user_credits: availableCredits,
        });
        
        return;
      }

      // Prepare data for API
      // Use keywordBubbles directly since they're already an array
      const keywordsList = keywordBubbles.length > 0 ? keywordBubbles : [''];

      // Prepare request data with business details from autocomplete if available
      const baseRequestData = {
        url: testMode ? "https://maps.google.com/test-mode-city-hall" : businessInput,
        radius: radius,
        scanType: scanType === "one-time" ? "one_time" : "repeating",
        keywords: keywordsList.length > 0 ? keywordsList : [''],
        pinCount: pinCount,
        test_mode: testMode,
        ...(scanType === "repeating" && {
          frequency: frequency
        }),
        // NOTE: Pin coordinates are generated server-side based on pinCount and radius
        // To support custom pin placement, the backend API would need to accept
        // an array of pin coordinates: { pins: [{lat, lng}, ...] }
        ...(selectedLocation.coordinates && {
          business_details: {
            latitude: selectedLocation.coordinates[1],
            longitude: selectedLocation.coordinates[0],
            // Include business name from prefilled data or businessData
            ...(selectedLocation.name && { name: selectedLocation.name }),
            ...(businessData?.name && { name: businessData.name }),
            ...(businessData?.address && { address: businessData.address }),
            ...(businessData?.business_id && { business_id: businessData.business_id }),
            ...(businessData?.place_id && { place_id: businessData.place_id })
          }
        })
      };

      // If we have autocomplete business details, include them in the same format used for validation
      const requestData = autocompleteBusinessDetails 
        ? {
            ...baseRequestData,
            // Include the structured business data that the backend expects
            place_id: autocompleteBusinessDetails.place_id,
            business_details: {
              ...autocompleteBusinessDetails.business_details,
              // Ensure we override the location with our current coordinates if available
              ...(selectedLocation.coordinates && {
                latitude: selectedLocation.coordinates[1],
                longitude: selectedLocation.coordinates[0]
              })
            }
          }
        : baseRequestData;

      // Store recent URL and keywords in localStorage
      try {
        if (businessInput.trim()) {
          // Get the best business name from available sources
          const businessName = selectedLocation.name || 
                              autocompleteBusinessDetails?.business_details?.name ||
                              businessData?.name ||
                              businessData?.business_info?.name ||
                              undefined;
          
          const recentUrl: RecentUrl = {
            url: businessInput.trim(),
            businessName: businessName
          };
          const updatedUrls = addStoredItem(STORAGE_KEYS.RECENT_URLS, recentUrl);
          setRecentUrls(updatedUrls);
        }
        
        // Store each keyword individually
        const updatedKeywords = [...recentKeywords];
        for (const keyword of keywordsList) {
          if (keyword.trim()) {
            const newKeywords = addStoredItem(STORAGE_KEYS.RECENT_KEYWORDS, keyword.trim());
            updatedKeywords.push(...newKeywords.filter(k => !updatedKeywords.includes(k)));
          }
        }
        setRecentKeywords(updatedKeywords);
      } catch (error) {
        console.error('Error storing recent data:', error);
      }

      const response = await axios.post('/api/scans/', requestData);

      setIsSubmitting(false);
      setShowConfirmation(false);

      // Track successful scan completion
      analytics.events.scanCompleted(response.data.id, {
        scan_type: scanType,
        test_mode: testMode,
        keyword_count: keywordsList.length,
        pin_count: pinCount,
        radius: radius,
        radius_unit: unit,
        credits_used: creditsRequired,
        has_share_token: !!response.data.public_share_token,
        business_name: selectedLocation.name || businessData?.name,
        frequency: scanType === 'repeating' ? frequency : null,
      });

      if (response.data.public_share_token) {
        const embedCode = `<iframe src="${window.location.origin}/embed?token=${response.data.public_share_token}" width="100%" height="500" frameborder="0"></iframe>`;
        navigator.clipboard.writeText(embedCode);
        
        // Track embed code copied
        analytics.track('scan_embed_copied', {
          scan_id: response.data.id,
        });
        
        toast({
          title: "Embed Code Copied",
          description: "The embed code has been copied to your clipboard.",
        });
      }
      
      toast({
        title: "Scan Started",
        description: "Your scan has been successfully started.",
        variant: "default",
      });

      // Redirect to scan detail page for test scans
      if (testMode && response.data.uuid) {
        router.push(`/history/${response.data.uuid}`);
      } else {
        router.push('/history');
      }
    } catch (err) {
      console.error('Error submitting scan:', err);

      let errorType = 'unknown_error';
      let errorMessage = 'Unknown error';

      if (err instanceof AxiosError && err.response?.data) {
        const responseData = err.response.data;

        if (responseData.errors) {
          errorType = 'validation_error';
          const errorMessages = Object.entries(responseData.errors)
            .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
            .join('\n');

          errorMessage = errorMessages;
          setError(errorMessages || responseData.message || 'Something went wrong with your scan. Please try again or contact support if the problem continues.');
        } else if (responseData.message) {
          errorType = 'api_error';
          errorMessage = responseData.message;
          setError(responseData.message);
        } else {
          errorType = 'request_error';
          errorMessage = 'Something went wrong while starting your scan';
          setError('Something went wrong while starting your scan. Please try again.');
        }
      } else {
        errorType = err instanceof Error ? 'client_error' : 'unknown_error';
        errorMessage = err instanceof Error ? err.message : 'Something unexpected happened';
        setError(err instanceof Error ? err.message : 'Something unexpected happened. Please try again or contact support.');
      }

      // Track scan failure
      analytics.events.scanFailed(errorType, {
        error_message: errorMessage,
        scan_type: scanType,
        test_mode: testMode,
        keyword_count: keywordBubbles.length,
        pin_count: pinCount,
        status_code: err instanceof AxiosError ? err.response?.status : undefined,
      });

      setIsSubmitting(false);
      setShowConfirmation(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setBusinessInput("");
    setKeywords("");
    setPinCount(40);
    setRadius(2.5);
    setUnit("km");
    setScanType("one-time");
    setFrequency("weekly");
    setTestMode(false);
    setIsSuccess(false);
    setError(null);
    setBusinessUuid(null);
    setHasModifiedAfterTestMode(false);
  };
  

  if (isSuccess) {
    return <SuccessMessage onNewScan={resetForm} />;
  }

  return (
    <div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Local Rank Scanner</CardTitle>
            <CardDescription>
              Check your business ranking across a geographic area
            </CardDescription>
          </div>
          {step === 1 && (
            <div className="flex flex-col items-end">
              <div className="flex items-center space-x-2">
                <Switch
                  id="testModeToggle"
                  checked={testMode}
                  onCheckedChange={(checked) => {
                    setTestMode(checked);
                    // Auto-fill test data when enabling test mode
                    if (checked) {
                      setBusinessInput("New York City Hall");
                      setKeywordBubbles(["city hall", "government", "municipal building"]);
                      setHasModifiedAfterTestMode(false); // Reset modification flag
                    } else {
                      setHasModifiedAfterTestMode(false); // Reset when disabling test mode
                      // Clear test data when disabling test mode
                      setBusinessInput("");
                      setKeywordBubbles([]);
                      setSelectedLocation({ name: "", coordinates: null });
                    }
                  }}
                  className={testMode ? "data-[state=checked]:bg-orange-400" : ""}
                />
                <Label 
                  htmlFor="testModeToggle" 
                  className={`text-sm ${testMode ? "text-orange-500" : ""}`}
                >
                  ✨ Test Mode
                </Label>
              </div>
              {testMode && <span className="text-xs text-gray-500 mt-1">(Fake data, no credits used)</span>}
            </div>
          )}
        </CardHeader>
        {showCreditAlert && (
          <div className="mb-4 px-6">
            <Alert variant="default" className="bg-amber-50 border-amber-200">
              <AlertCircle className="size-4 text-amber-500" />
              <AlertTitle className="text-amber-800">Not enough credits</AlertTitle>
              <AlertDescription className="text-amber-700">
                <p className="mb-2">
                  You need AT LEAST {creditsRequired} credits for this scan, but you only have {availableCredits} credits available
                </p>
                <p className="mb-2 text-xs">
                  Credit calculation: {pinCount} pins × {keywordBubbles.length || 1} keyword{(keywordBubbles.length || 1) > 1 ? 's' : ''} × 5 credits per pin = {formatNumber(creditsRequired)} credits
                </p>
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="border-amber-300 text-amber-700 hover:bg-amber-100"
                    onClick={() => {
                      setTestMode(true);
                      // Auto-fill test data when enabling test mode from credit alert
                      setBusinessInput("New York City Hall");
                      setKeywordBubbles(["city hall", "government", "municipal building"]);
                      setHasModifiedAfterTestMode(false); // Reset modification flag
                    }}
                  >
                    Try with Test Mode
                  </Button>
                  <Button 
                    size="sm" 
                    variant="threeD"
                    className="bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 border border-purple-600/50 shadow-lg shadow-purple-700/20"
                    onClick={() => window.location.href = "/upgrade"}
                  >
                    Upgrade Plan
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          </div>
        )}
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-md">
              {error}
              <button
                type="button"
                onClick={() => {
                  setBusinessInput("New York City Hall, New York, NY 10007");
                  setError(null);
                  setTestMode(true);
                  setHasModifiedAfterTestMode(false);
                  // Add default test keywords if none exist
                  if (keywordBubbles.length === 0) {
                    const testKeywords = ["city hall", "government", "municipal building"];
                    setKeywordBubbles(testKeywords);
                    setKeywords(testKeywords.join('\n'));
                  }
                }}
                className="mt-2 text-sm underline text-yellow-700 hover:text-yellow-800 block"
              >
                Use test location instead
              </button>
            </div>
          )}

          <form onSubmit={handleNextStep}>
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <div className="space-y-2 relative">
                    <Label htmlFor="business-url" className="text-gray-500 font-semibold">
                      Business Name:
                    </Label>
                    <Input
                      id="business-url"
                      placeholder="Type business name (e.g., 'Starbucks Downtown') or paste Google Maps URL"
                      value={businessInput}
                      onChange={handleBusinessInputChange}
                    />
                                   {/* <p className="text-xs text-gray-400">
                                     <InfoIcon className="size-3 mr-1 inline" />
                                     Type in your business name or paste the Google Maps URL!
                                   </p>
                     */}
                    {/* Google Places Autocomplete Suggestions */}
                    {shouldShowSuggestions && businessInput.trim() && (
                      <div className="absolute z-10 w-full bg-white shadow-lg rounded-md border mt-1 max-h-60 overflow-auto">
                        {placesLoading && (
                          <div className="p-2 text-sm text-gray-500">
                            <Loader2 className="inline-block mr-2 size-4 animate-spin" />
                            Loading suggestions...
                          </div>
                        )}
                        <ul className="divide-y">
                          {placeSuggestions.map((suggestion) => (
                            <li
                              key={suggestion.placeId}
                              className="p-2 hover:bg-gray-50 cursor-pointer text-sm"
                              onClick={() => handleSuggestionSelect(suggestion)}
                            >
                              <div className="font-medium">{suggestion.text}</div>
                              {suggestion.fullData?.structuredFormat?.mainText && (
                                <div className="text-xs text-gray-500">
                                  {suggestion.fullData.structuredFormat.mainText.text}
                                  {suggestion.fullData.structuredFormat.secondaryText && 
                                    `, ${suggestion.fullData.structuredFormat.secondaryText.text}`}
                                </div>
                              )}
                              {suggestion.fullData?.types?.length > 0 && (
                                <div className="mt-1 flex gap-1 flex-wrap">
                                  {suggestion.fullData.types.slice(0, 2).map((type: string, idx: number) => (
                                    <span key={idx} className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[10px]">
                                      {type.replace('_', ' ')}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </li>
                          ))}
                          {placeSuggestions.length === 0 && !placesLoading && businessInput.length > 2 && (
                            <li className="p-2 text-sm text-gray-500">
                              No suggestions found
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                    
                    {/* <div className="flex flex-wrap gap-2 mt-2">
                      {recentUrls.length > 0 ? (
                        recentUrls.slice(0, 3).map((item, i) => {
                          // Safely handle the item object and ensure it has the expected structure
                          const url = typeof item === 'string' ? item : (item?.url || '');
                          const businessName = typeof item === 'object' && item?.businessName ? item.businessName : '';
                          
                          // Skip items that don't have a valid URL
                          if (!url) return null;
                          
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setBusinessInput(url)}
                              className="text-[10px] bg-gray-100 hover:bg-gray-200 rounded-full px-2 py-1 text-gray-700 transition-colors"
                            >
                              {businessName 
                                ? `${businessName} - ${truncateUrl(url)}` 
                                : truncateUrl(url)}
                            </button>
                          );
                        }).filter(Boolean) // Remove null items
                      ) : (
                        [
                          "https://maps.app.goo.gl/zNNWPpxSutnz2LoZA",
                        ].map((example, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setBusinessInput(example)}
                            className="text-[10px] bg-gray-100 hover:bg-gray-200 rounded-full px-2 py-1 text-gray-700 transition-colors"
                          >
                            {truncateUrl(example)}
                          </button>
                        ))
                      )}
                    </div> */}
                  </div>
                </div>

                <div>
                  <div className="space-y-2">
                    <Label htmlFor="keyword-input" className="text-gray-500 font-semibold">Keywords:</Label>
                    <div className="flex flex-wrap gap-2 p-3 border rounded-md min-h-[100px] bg-white">
                      {keywordBubbles.map((keyword, index) => (
                        <div
                          key={index}
                          className="flex items-center bg-blue-100 rounded-full px-3 py-1 text-sm text-gray-700"
                        >
                          <span>{keyword}</span>
                          <button
                            type="button"
                            onClick={() => removeKeyword(keyword)}
                            className="ml-2 flex items-center justify-center"
                            aria-label={`Remove ${keyword}`}
                          >
                            <X className="size-3.5 text-gray-500" />
                          </button>
                        </div>
                      ))}
                      <Input
                        id="keyword-input"
                        value={keywordInput}
                        onChange={handleKeywordInputChange}
                        onKeyDown={handleKeywordInputKeyDown}
                        onPaste={handleKeywordInputPaste}
                        placeholder="Add keywords (e.g., plumber, emergency repair) and press Enter."
                        className="border-0 grow min-w-[200px] focus-visible:ring-0 focus-visible:ring-offset-0 h-8"
                      />
                    </div>
                    {/* <p className="text-xs text-gray-500 mt-1">Press Enter after each keyword</p> */}

                    <div className="mt-3">
                      <div className="flex flex-wrap gap-2">
                        {recentKeywords.length > 0 ? (
                          recentKeywords.slice(0, 6).map((keyword, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (!keywordBubbles.includes(keyword)) {
                                  addKeyword(keyword);
                                }
                              }}
                              className="text-xs bg-gray-100 hover:bg-gray-200 rounded-full px-2 py-1 text-gray-700 transition-colors"
                            >
                              {keyword}
                            </button>
                          ))
                        ) : (
                          ["plumber", "emergency plumber", "24/7 plumbing", "plumbing repair", "water heater installation", "drain cleaning"].map((example, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (!keywordBubbles.includes(example)) {
                                  addKeyword(example);
                                }
                              }}
                              className="text-xs bg-gray-100 hover:bg-gray-200 rounded-full px-2 py-1 text-gray-700 transition-colors"
                            >
                              {example}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center space-x-3 mb-4">
                    <Switch
                      id="scan-type-toggle"
                      checked={scanType === "repeating"}
                      onCheckedChange={(checked) => setScanType(checked ? "repeating" : "one-time")}
                    />
                    <Label htmlFor="scan-type-toggle" className="font-medium">
                      {scanType === "one-time" ? "Setup Repeating Scan" : "Repeated Scan"}
                    </Label>
                    <span className="text-sm text-gray-500 ml-2">
                      {scanType === "one-time"
                        ? "Setup a repeating scan to track ranking changes over time"
                        : "Set up repeating scans to track ranking changes over time"}
                    </span>
                  </div>

                  {scanType === "repeating" && (
                    <div className="mb-4">
                      <Label htmlFor="frequency" className="mb-2 block">How often?</Label>
                      <Select value={frequency} onValueChange={setFrequency}>
                        <SelectTrigger id="frequency" className="w-full md:w-1/3">
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button 
                    type="button" 
                    onClick={handleNextStep}
                    disabled={isValidatingBusiness || (!testMode && creditsRequired > availableCredits)}
                  >
                    {isValidatingBusiness ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Validating...
                      </>
                    ) : (
                      "Next: Preview Map"
                    )}
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  {/* <h3 className="text-lg font-medium mb-4">Map Grid Configuration</h3> */}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-6">
                      <div>
                        <div className="flex justify-between mb-2">
                          <Label htmlFor="pin-count">Number of Pins: {pinCount}</Label>
                          <span className="text-sm text-gray-500">
                            <InfoIcon className="size-4 inline mr-1" />
                            More pins = more detailed results
                          </span>
                        </div>
                        <Slider
                          id="pin-count"
                          min={15}
                          max={90}
                          step={5}
                          value={[pinCount]}
                          onValueChange={(value) => setPinCount(value[0])}
                          className="py-4"
                        />
                        <div className="grid grid-cols-2 text-xs text-gray-500 w-[calc(100%-8px)] mx-auto">
                          <span className="justify-self-start">15</span>
                          <span className="justify-self-end">90</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPinCount(40)}
                          className="mt-2 text-xs bg-yellow-100 text-yellow-800 hover:bg-yellow-200 font-medium rounded-full px-3 py-1.5 inline-flex items-center transition-colors"
                        >
                          <CheckCircle2 className="size-3 mr-1" />
                          Recommended (40 pins)
                        </button>
                      </div>
                      <div>
                        <div className="flex justify-between mb-2 mt-4">
                          <Label htmlFor="radius">Radius: {radius} {unit}</Label>
                          <span className="text-sm text-gray-500">
                            <InfoIcon className="size-4 inline mr-1" />
                            Coverage area around target
                          </span>
                        </div>
                        <Select
                          defaultValue="2.5"
                          value={radius.toString()}
                          onValueChange={(value) => setRadius(Number(value))}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select radius" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1 {unit}</SelectItem>
                            <SelectItem value="2.5">2.5 {unit}</SelectItem>
                            <SelectItem value="5">5 {unit}</SelectItem>
                            <SelectItem value="10">10 {unit}</SelectItem>
                          </SelectContent>
                        </Select>
                        <button
                          type="button"
                          onClick={() => setRadius(2.5)}
                          className="mt-2 text-xs bg-yellow-100 text-yellow-800 hover:bg-yellow-200 font-medium rounded-full px-3 py-1.5 inline-flex items-center transition-colors"
                        >
                          <CheckCircle2 className="size-3 mr-1" />
                          Recommended (2.5 {unit})
                        </button>
                      </div>

                      <div className="pt-4">
                        {/* Business Info Box */}
                        {selectedLocation.coordinates && (
                          <div className="mb-4">
                            {businessUuid ? (
                              <BusinessInfoBox businessId={businessUuid} />
                            ) : (
                              <BusinessInfoBox businessData={businessData} />
                            )}
                          </div>
                        )}
                        
                        {/* Subtle Credits Information */}
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="text-sm font-medium text-gray-700">Credits Required</h4>
                              <p className="text-xs text-gray-500 mt-1">
                                {testMode ? (
                                  <span className="text-orange-600">Free - Test Mode (no credits used)</span>
                                ) : (
                                  <>
                                    {pinCount} pins × {keywordBubbles.length || 1} keyword{(keywordBubbles.length || 1) > 1 ? 's' : ''} × 5 credits{scanType === "repeating" ? ` × ${frequency === "daily" ? "30" : frequency === "weekly" ? "4" : "1"} (${frequency})` : ""}
                                  </>
                                )}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className={`text-lg font-semibold ${testMode ? 'text-orange-600' : 'text-gray-900'}`}>
                                {testMode ? 'Free' : formatNumber(creditsRequired)}
                              </span>
                              <p className="text-xs text-gray-500">Available: {formatNumber(availableCredits)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg p-4 min-h-[350px] flex items-center justify-center relative overflow-hidden">
                      <div className="absolute top-2 left-2 z-10 bg-white text-black text-xs font-bold px-3 py-1.5 rounded-full flex items-center border border-gray-200 max-w-[200px]">
                        <InfoIcon className="size-3 mr-1 shrink-0" />
                      Note: Map pins are for visualization only and may not reflect your exact business location.
                      </div>

                      {isClient ? (
                        <div className="w-full h-[350px] absolute inset-0">
                          <MapGrid
                            pinCount={pinCount}
                            radius={radius}
                            unit={unit}
                            initialCoordinates={selectedLocation.coordinates}
                            onCenterChange={(coordinates) => {
                              setSelectedLocation({
                                ...selectedLocation,
                                coordinates
                              });
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-full h-[350px] flex items-center justify-center">
                          <p className="text-gray-500">Loading map...</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between relative z-10 mt-6">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button type="submit">
                    Start Scan
                  </Button>
                </div>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Scan</DialogTitle>
            <DialogDescription>
              Please review your scan configuration before proceeding
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {testMode && (
              <div className="mb-4 p-2 bg-orange-50 border border-orange-100 rounded-md">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs">
                    ✨ Test Mode
                  </Badge>
                  <span className="text-sm text-orange-600">Uses sample data - no credits will be used</span>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-sm">Scan Type</h4>
                <p>{scanType === "one-time" ? "One-time Scan" : `Repeated (${frequency})`}</p>
              </div>
              <div>
                <h4 className="font-medium text-sm">Business</h4>
                <p className="truncate">{businessInput}</p>
              </div>
              <div>
                <h4 className="font-medium text-sm">Keywords</h4>
                <p>{keywords.split(/\n|,/).filter(k => k.trim().length > 0).length} keywords</p>
              </div>
              <div>
                <h4 className="font-medium text-sm">Coverage</h4>
                <p>{pinCount} pins, {radius} {unit} radius</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Credits Required</h4>
                  <p className="text-sm text-gray-500">Will be deducted from your balance</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold">{formatNumber(creditsRequired)}</span>
                  <p className="text-sm text-gray-500">Available: {formatNumber(availableCredits)}</p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={isSubmitting || (!testMode && creditsRequired > availableCredits)}
            >
              {isSubmitting ? "Processing..." : "Confirm & Run Scan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
