import { useState, useEffect, useRef } from 'react';
import { v4 as uuid } from 'uuid';

interface Suggestion {
  placeId: string;
  text: string;
  fullData: any;
}

// For client-side use directly

export function usePlaces(input: string) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const sessionTokenRef = useRef(uuid());

  useEffect(() => {
    if (!input) return setSuggestions([]);

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      // Call the Google Places API directly with optimized field mask
      fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
          // Optimized field mask - only request what we actually use for autocomplete
          'X-Goog-FieldMask': 'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat.mainText,suggestions.placePrediction.structuredFormat.secondaryText,suggestions.placePrediction.types',
        },
        body: JSON.stringify({
          input,
          languageCode: 'en',
          sessionToken: sessionTokenRef.current,
        }),
        signal: controller.signal,
      })
        .then(r => r.json())
        .then(d => {
          console.log('Places API autocomplete response:', d);
          setSuggestions(
            (d.suggestions ?? []).map((s: any) => ({
              placeId: s.placePrediction.placeId,
              text: s.placePrediction.text?.text || '',
              fullData: s.placePrediction,
            })),
          );
        })
        .catch(err => {
          console.error('Error fetching places:', err);
        })
        .finally(() => setLoading(false));
    }, 500); // Changed from 300ms to 500ms debounce

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [input]);

  const getDetails = async (placeId: string) => {
    // Call the Google Places API directly with optimized field mask
    const url = `https://places.googleapis.com/v1/places/${placeId}`;
    
    // Optimized field mask - only request fields we actually use
    // This reduces API costs significantly
    const essentialFields = [
      'displayName',           // Used for business name
      'formattedAddress',      // Used for business address
      'location',              // Used for latitude/longitude
      'googleMapsUri',         // Used for business URL
      'primaryType'            // Used for business description generation
    ];
    
    // Enterprise SKU fields (higher cost but needed for complete business data)
    const enterpriseFields = [
      'nationalPhoneNumber',   // Used for phone number
      'internationalPhoneNumber', // Fallback phone number
      'websiteUri',            // Used for business website
      'rating',                // Used in autocomplete suggestions
      'userRatingCount'        // Used in autocomplete suggestions
    ];
    
    // Combine only the fields we actually use
    const fieldMask = [
      ...essentialFields,
      ...enterpriseFields
    ].join(',');
    
    console.log('Fetching place details for:', placeId);
    console.log('Optimized field mask (only fields we use):', fieldMask);
    console.log('⚠️  Phone number fields require Enterprise SKU billing');
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        'X-Goog-FieldMask': fieldMask,
      } as HeadersInit,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      console.error('Google Places API error response:', {
        status: response.status,
        statusText: response.statusText,
        errorData
      });
      
      // If Enterprise fields are not accessible, try with essential fields only
      if (response.status === 403 || response.status === 400) {
        console.warn('🔄 Enterprise fields might not be available, retrying with essential fields only...');
        return await getDetailsEssentialOnly(placeId);
      }
      
      throw new Error(errorData?.error?.message || `Failed to fetch place details: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('Optimized place details response:', data);
    
    // Enhanced logging for phone number debugging
    console.log('📞 Phone number availability check:', {
      nationalPhoneNumber: {
        present: 'nationalPhoneNumber' in data,
        value: data.nationalPhoneNumber,
        type: typeof data.nationalPhoneNumber
      },
      internationalPhoneNumber: {
        present: 'internationalPhoneNumber' in data,
        value: data.internationalPhoneNumber,
        type: typeof data.internationalPhoneNumber
      }
    });
    
    // Check if any phone numbers were returned
    const hasPhoneNumber = data.nationalPhoneNumber || data.internationalPhoneNumber;
    if (!hasPhoneNumber) {
      console.warn('⚠️  No phone numbers returned. This might be due to:');
      console.warn('   1. Billing constraints (Enterprise SKU required)');
      console.warn('   2. Business does not have phone numbers in Google\'s database');
      console.warn('   3. Phone numbers not publicly available for this place');
    }
    
    // Log key business data we actually use
    console.log('💼 Business data extracted (only fields we use):', {
      name: data.displayName?.text || 'N/A',
      address: data.formattedAddress || 'N/A',
      website: data.websiteUri || 'N/A',
      rating: data.rating || 'N/A',
      phone: data.nationalPhoneNumber || data.internationalPhoneNumber || 'N/A',
      primaryType: data.primaryType || 'N/A'
    });
    
    return data;
  };

  // Fallback function to try essential fields only (lowest cost)
  const getDetailsEssentialOnly = async (placeId: string) => {
    const url = `https://places.googleapis.com/v1/places/${placeId}`;
    
    // Essential fields only (Basic/Essentials SKU - lowest cost)
    const essentialFieldMask = [
      'displayName',
      'formattedAddress',
      'location',
      'googleMapsUri',
      'primaryType'
    ].join(',');
    
    console.log('🔄 Retrying with essential fields only (lowest cost):', essentialFieldMask);
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        'X-Goog-FieldMask': essentialFieldMask,
      } as HeadersInit,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      console.error('Google Places API error with essential fields:', {
        status: response.status,
        statusText: response.statusText,
        errorData
      });
      throw new Error(errorData?.error?.message || `Failed to fetch place details: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('✅ Essential place details retrieved (lowest cost):', data);
    console.log('⚠️  Phone numbers, rating, and website not available with current billing tier');
    
    return data;
  };

  return { suggestions, loading, getDetails };
} 