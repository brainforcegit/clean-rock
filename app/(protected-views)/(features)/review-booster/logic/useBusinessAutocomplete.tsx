"use client";

import { useState, useEffect, useRef } from 'react';
import { v4 as uuid } from 'uuid';

import { constructGoogleReviewUrl } from '@/lib/utils/reviewUrlUtils';

interface Suggestion {
  placeId: string;
  text: string;
  mainText: string;
  secondaryText: string;
  types: string[];
}

interface BusinessDetails {
  placeId: string;
  businessName: string;
  businessAddress: string;
  businessWebsite: string | null;
  googleReviewUrl: string;
  latitude: number | null;
  longitude: number | null;
  rating: number | null;
  primaryType: string | null;
}

const extractText = (textObj: any): string => {
  if (typeof textObj === 'string') return textObj;
  return textObj?.text || '';
};

export function useBusinessAutocomplete(input: string) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionTokenRef = useRef(uuid());

  useEffect(() => {
    if (!input.trim()) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      
      // Call Google Places API for autocomplete
      fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
          'X-Goog-FieldMask': 'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat.mainText,suggestions.placePrediction.structuredFormat.secondaryText,suggestions.placePrediction.types',
        },
        body: JSON.stringify({
          input,
          languageCode: 'en',
          sessionToken: sessionTokenRef.current,
          includedPrimaryTypes: ['establishment'], // Focus on businesses
        }),
        signal: controller.signal,
      })
        .then(r => r.json())
        .then(d => {
          console.log('🔍 Places autocomplete response:', d);
          
          const newSuggestions = (d.suggestions ?? [])
            .filter((s: any) => s.placePrediction) // Only place predictions
            .map((s: any) => ({
              placeId: s.placePrediction.placeId,
              text: extractText(s.placePrediction.text),
              mainText: extractText(s.placePrediction.structuredFormat?.mainText) || extractText(s.placePrediction.text),
              secondaryText: extractText(s.placePrediction.structuredFormat?.secondaryText) || '',
              types: s.placePrediction.types || []
            }));
          
          setSuggestions(newSuggestions);
        })
        .catch(err => {
          if (err.name !== 'AbortError') {
            console.error('Error fetching places:', err);
            setError('Failed to fetch business suggestions');
          }
        })
        .finally(() => setLoading(false));
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [input]);

  const getBusinessDetails = async (placeId: string): Promise<BusinessDetails | null> => {
    try {
      setLoading(true);
      setError(null);
      
      const url = `https://places.googleapis.com/v1/places/${placeId}`;
      
      // Optimized field mask for business details we need
      const fieldMask = [
        'displayName',
        'formattedAddress',
        'location',
        'googleMapsUri',
        'primaryType',
        'websiteUri',
        'rating',
        'userRatingCount'
      ].join(',');
      
      console.log('📋 Fetching business details for place ID:', placeId);
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
          'X-Goog-FieldMask': fieldMask,
        },
      });
      
      if (!response.ok) {
        // Try with essential fields only if enterprise fields fail
        if (response.status === 403 || response.status === 400) {
          console.warn('🔄 Retrying with essential fields only...');
          return await getEssentialBusinessDetails(placeId);
        }
        throw new Error(`Failed to fetch business details: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('✅ Business details retrieved:', data);
      
      // Extract and clean business data
      const businessName = extractText(data.displayName) || '';
      const businessAddress = extractText(data.formattedAddress) || '';

      const businessWebsite = data.websiteUri || null;
      const latitude = data.location?.latitude || null;
      const longitude = data.location?.longitude || null;
      const rating = data.rating || null;
      const primaryType = data.primaryType || null;
      
      // Construct Google review URL
      const googleReviewUrl = constructGoogleReviewUrl({
        placeId,
        businessName,
        businessAddress,
        googleMapsUri: data.googleMapsUri
      });
      
      const businessDetails: BusinessDetails = {
        placeId,
        businessName,
        businessAddress,
        businessWebsite,
        googleReviewUrl,
        latitude,
        longitude,
        rating,
        primaryType
      };
      
      console.log('💼 Extracted business details:', businessDetails);
      
      // Generate new session token for next search
      sessionTokenRef.current = uuid();
      
      return businessDetails;
      
    } catch (err: any) {
      console.error('Error fetching business details:', err);
      setError(err.message || 'Failed to fetch business details');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Fallback with essential fields only
  const getEssentialBusinessDetails = async (placeId: string): Promise<BusinessDetails | null> => {
    const url = `https://places.googleapis.com/v1/places/${placeId}`;
    
    const essentialFieldMask = [
      'displayName',
      'formattedAddress',
      'location',
      'googleMapsUri',
      'primaryType'
    ].join(',');
    
    console.log('🔄 Fetching essential business details only...');
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        'X-Goog-FieldMask': essentialFieldMask,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch essential business details: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('✅ Essential business details retrieved:', data);
    
    const businessName = extractText(data.displayName) || '';
    const businessAddress = extractText(data.formattedAddress) || '';
    const latitude = data.location?.latitude || null;
    const longitude = data.location?.longitude || null;
    const primaryType = data.primaryType || null;
    
    const googleReviewUrl = constructGoogleReviewUrl({
      placeId,
      businessName,
      businessAddress,
      googleMapsUri: data.googleMapsUri
    });
    
    return {
      placeId,
      businessName,
      businessAddress,
      businessWebsite: null, // Not available with essential fields
      googleReviewUrl,
      latitude,
      longitude,
      rating: null, // Not available with essential fields
      primaryType
    };
  };

  const clearSuggestions = () => {
    setSuggestions([]);
    setError(null);
  };

  return {
    suggestions,
    loading,
    error,
    getBusinessDetails,
    clearSuggestions,
    clearError: () => setError(null)
  };
}