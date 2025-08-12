"use client";

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, Building, MapPin, ExternalLink, Phone, Star, AlertTriangle, CheckCircle, Globe, Clock } from "lucide-react";
import { toast } from "@/components/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePlaces } from '../../(features)/scan/hooks/usePlaces';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { UnifiedBusinessRequest } from '@/lib/api/generated/models/UnifiedBusinessRequest';
import { UnifiedBusinessStatusEnum } from '@/lib/api/generated/models/UnifiedBusinessStatusEnum';
import { BusinessService } from '@/lib/api/generated/services/BusinessService';
import { stripPhoneNumber } from '@/lib/utils/phoneUtils';

interface AddBusinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBusinessAdded: (business: UnifiedBusiness) => void;
}

export function AddBusinessModal({ isOpen, onClose, onBusinessAdded }: AddBusinessModalProps) {
  const [businessInput, setBusinessInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [autocompleteBusinessDetails, setAutocompleteBusinessDetails] = useState<any>(null);
  const [suggestionDetails, setSuggestionDetails] = useState<Record<string, any>>({}); // Cache for suggestion details
  const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({}); // Track loading state per suggestion
  
  const shouldShowSuggestions = businessInput.length > 2 && !selectedPlaceId;
  const { suggestions: placeSuggestions, loading: placesLoading, getDetails } = usePlaces(
    shouldShowSuggestions ? businessInput : ""
  );

  const handleBusinessInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Check if user is trying to paste a URL
    if (isLikelyUrl(value) && value.length > businessInput.length + 10) {
      toast({
        title: "Use Search Instead",
        description: "Please search for your business using the autocomplete dropdown instead of pasting URLs.",
        variant: "destructive",
      });
      return;
    }
    
    setBusinessInput(value);
    if (selectedPlaceId) {
      setSelectedPlaceId(null);
    }
    if (autocompleteBusinessDetails) {
      setAutocompleteBusinessDetails(null);
    }
  };

  const extractText = (textObj: any): string => {
    if (typeof textObj === 'string') return textObj;
    if (textObj && typeof textObj === 'object' && textObj.text) return textObj.text;
    return '';
  };

  const handleSuggestionSelect = async (suggestion: { placeId: string; text: string; fullData: any }) => {
    try {
      setBusinessInput(suggestion.text);
      setSelectedPlaceId(suggestion.placeId);

      const placeDetails = await getDetails(suggestion.placeId);
      console.log('Comprehensive place details:', placeDetails);

      const businessName = extractText(placeDetails.displayName) || extractText(placeDetails.name) || suggestion.text;
      const businessAddress = extractText(placeDetails.formattedAddress) || extractText(placeDetails.shortFormattedAddress);
      const mapUrl = placeDetails.googleMapsUri;

      // Extract comprehensive business data from place details
      const rawPhoneNumber = placeDetails.nationalPhoneNumber || 
                            placeDetails.internationalPhoneNumber || 
                            null;
      
      // Strip non-digit characters from phone number before saving
      const phoneNumber = stripPhoneNumber(rawPhoneNumber);

      const websiteUrl = placeDetails.websiteUri || null;
      const businessTypes = placeDetails.types || [];
      const primaryType = placeDetails.primaryType || null;
      const businessStatus = placeDetails.businessStatus || null;
      const rating = placeDetails.rating || null;
      const userRatingCount = placeDetails.userRatingCount || null;
      const priceLevel = placeDetails.priceLevel || null;
      
      // Extract business hours if available
      let businessHours = null;
      if (placeDetails.regularOpeningHours?.weekdayDescriptions) {
        businessHours = placeDetails.regularOpeningHours.weekdayDescriptions.join(', ');
      }

      // Extract additional contact/location info
      const plusCode = placeDetails.plusCode?.globalCode || null;
      const utcOffset = placeDetails.utcOffsetMinutes || null;

      console.log('Extracted comprehensive business data:', {
        name: businessName,
        address: businessAddress,
        phoneNumber,
        websiteUrl,
        businessTypes,
        primaryType,
        businessStatus,
        rating,
        userRatingCount,
        priceLevel,
        businessHours,
        plusCode,
        utcOffset
      });

      const businessDetails = {
        name: businessName,
        place_id: suggestion.placeId,
        address: businessAddress,
        latitude: placeDetails.location?.latitude,
        longitude: placeDetails.location?.longitude,
        phoneNumber: phoneNumber,
        websiteUrl: websiteUrl,
        businessTypes: businessTypes,
        primaryType: primaryType,
        businessStatus: businessStatus,
        rating: rating,
        userRatingCount: userRatingCount,
        priceLevel: priceLevel,
        businessHours: businessHours,
        plusCode: plusCode,
        utcOffset: utcOffset,
        variations: placeDetails.alternativeNames || [],
        business_id: suggestion.placeId
      };
      
      setAutocompleteBusinessDetails({
        url: mapUrl || placeDetails.googleMapsUri,
        place_id: suggestion.placeId,
        business_details: businessDetails
      });
      
      // Don't change the input to URL, keep it as business name for better UX
      setBusinessInput(businessName);
    } catch (error) {
      console.error('Error fetching place details:', error);
      toast({
        title: "Error",
        description: "Error retrieving place details. Please try another business.",
        variant: "destructive",
      });
      setBusinessInput(suggestion.text);
    }
  };

  const handleSubmit = async () => {
    // Only allow submission if business was selected via autocomplete
    if (!autocompleteBusinessDetails) {
      toast({
        title: "Please Select a Business",
        description: "You must select a business from the autocomplete dropdown to add it.",
        variant: "destructive",
      });
      return;
    }

    setIsValidating(true);
    try {
      const details = autocompleteBusinessDetails.business_details;
      
      // Clean up the data and ensure proper types
      const businessData: UnifiedBusinessRequest = {
        name: details.name || '',
        description: details.primaryType && details.address 
          ? `${details.primaryType} in ${details.address}` 
          : details.address 
          ? `Business in ${details.address}`
          : 'Local business',
        address: details.address || null,
        place_id: details.place_id || null,
        latitude: typeof details.latitude === 'number' ? details.latitude : null,
        longitude: typeof details.longitude === 'number' ? details.longitude : null,
        url: autocompleteBusinessDetails.url || null,
        business_id: details.business_id || null,
        phoneNumber: details.phoneNumber || null,
        cid: null,
        status: UnifiedBusinessStatusEnum.ACTIVE,
        variations: null,
      };
      
      console.log('Creating business with autocomplete data:', businessData);
      
      const createdBusiness = await BusinessService.businessApiBusinessesCreate(businessData);
      console.log('Created business response:', createdBusiness);
      
      onBusinessAdded(createdBusiness);
      resetForm();
      
      toast({
        title: "Success",
        description: `${details.name} has been added to your business list!`,
      });
    } catch (error: any) {
      console.error("Error creating business:", error);
      
      let errorDetail = 'Failed to create business. Please try again.';
      
      if (error.response) {
        const errorData = error.response?.data as any;
        console.error("API Error Response:", errorData);
        errorDetail = errorData?.detail || 
                     errorData?.message || 
                     errorData?.name?.[0] || 
                     (typeof errorData === 'string' ? errorData : JSON.stringify(errorData)) || 
                     error.message;
      }
      
      toast({
        title: "Error",
        description: errorDetail,
        variant: "destructive",
      });
    } finally {
      setIsValidating(false);
    }
  };

  const resetForm = () => {
    setBusinessInput('');
    setSelectedPlaceId(null);
    setAutocompleteBusinessDetails(null);
    setSuggestionDetails({}); // Clear suggestion details cache
    setLoadingDetails({}); // Clear loading states
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const isLikelyUrl = (input: string): boolean => {
    return input.includes('maps.google.com') || 
           input.includes('goo.gl/maps') || 
           input.includes('google.com/maps') ||
           input.startsWith('http://') || 
           input.startsWith('https://');
  };

  // Function to fetch details for suggestions automatically
  const fetchSuggestionDetails = async (placeId: string) => {
    if (suggestionDetails[placeId] || loadingDetails[placeId]) {
      return; // Already loaded or loading
    }

    setLoadingDetails(prev => ({ ...prev, [placeId]: true }));
    
    try {
      const details = await getDetails(placeId);
      const rawPhoneNumber = details.nationalPhoneNumber || 
                            details.internationalPhoneNumber || 
                            null;
      
      // Strip non-digit characters from phone number before caching
      const phoneNumber = stripPhoneNumber(rawPhoneNumber);
      
      const websiteUri = details.websiteUri || null;
      const rating = details.rating || null;
      
      setSuggestionDetails(prev => ({
        ...prev,
        [placeId]: {
          phoneNumber,
          websiteUri,
          rating,
          userRatingCount: details.userRatingCount || null
        }
      }));
    } catch (error) {
      console.error('Error fetching suggestion details:', error);
      // Set empty details to avoid retrying
      setSuggestionDetails(prev => ({
        ...prev,
        [placeId]: {}
      }));
    } finally {
      setLoadingDetails(prev => ({ ...prev, [placeId]: false }));
    }
  };

  // Auto-fetch details for all suggestions
  React.useEffect(() => {
    if (placeSuggestions.length > 0) {
      placeSuggestions.forEach(suggestion => {
        fetchSuggestionDetails(suggestion.placeId);
      });
    }
  }, [placeSuggestions]);

  // Business Preview Card Component
  const BusinessPreviewCard = () => {
    if (!autocompleteBusinessDetails) return null;
    
    const details = autocompleteBusinessDetails.business_details;
    
    return (
      <Card className="border-green-200 bg-green-50">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <CardTitle className="text-lg text-green-800">Selected Business</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAutocompleteBusinessDetails(null);
                setSelectedPlaceId(null);
                setBusinessInput('');
              }}
              className="text-green-600 hover:text-green-800 hover:bg-green-100"
            >
              Change
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg text-gray-900">{details.name}</h3>
            {details.primaryType && (
              <Badge variant="secondary" className="mt-1">
                {details.primaryType.replace(/_/g, ' ')}
              </Badge>
            )}
          </div>
          
          {details.address && (
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
              <span className="text-sm text-gray-600">{details.address}</span>
            </div>
          )}
          
          {details.phoneNumber && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-gray-500 flex-shrink-0" />
              <span className="text-sm text-gray-600">{details.phoneNumber}</span>
            </div>
          )}
          
          {details.websiteUrl && (
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-gray-500 flex-shrink-0" />
              <a 
                href={details.websiteUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:text-blue-800 underline truncate"
              >
                {details.websiteUrl.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
          
          {details.rating && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 text-yellow-400 fill-current" />
                <span className="text-sm font-medium">{details.rating}</span>
              </div>
              {details.userRatingCount && (
                <span className="text-xs text-gray-500">({details.userRatingCount} reviews)</span>
              )}
            </div>
          )}
          
          {details.businessHours && (
            <div className="flex items-start gap-2">
              <Clock className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
              <span className="text-xs text-gray-600 line-clamp-2">{details.businessHours}</span>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg w-full max-w-[95vw] max-h-[90vh] overflow-y-visible">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Add New Business
          </DialogTitle>
          <DialogDescription>
            Search for your business using the autocomplete feature below. We only accept businesses from Google's database to ensure accuracy.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions Alert */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Search your Business:</strong> Type your business name to find it in Google's database. Do not paste URLs directly.
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="business-input">Search for Business</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                id="business-input"
                placeholder="Type business name to search..."
                value={businessInput}
                onChange={handleBusinessInputChange}
                className="pl-10"
                disabled={isValidating || autocompleteBusinessDetails}
              />
              
              {shouldShowSuggestions && (placeSuggestions.length > 0 || placesLoading) && (
                <div className="absolute z-50 w-full border rounded-md bg-white shadow-lg max-h-[350px] overflow-y-auto mt-1">
                  {placesLoading && (
                    <div className="p-3 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading suggestions...
                    </div>
                  )}
                  <ul className="divide-y">
                    {placeSuggestions
                      .filter(suggestion => {
                        // Only show valid business suggestions, filter out direct CID URLs
                        const googleMapsCidMatch = suggestion.text.match(/https:\/\/maps\.google\.com\/\?cid=(\d+)/);
                        return !googleMapsCidMatch;
                      })
                      .map((suggestion) => {
                        const details = suggestionDetails[suggestion.placeId];
                        const isLoadingDetails = loadingDetails[suggestion.placeId];
                        
                        return (
                          <li
                            key={suggestion.placeId}
                            className="p-3 hover:bg-gray-50 cursor-pointer text-sm transition-colors border-b border-gray-100 last:border-b-0"
                            onClick={() => handleSuggestionSelect(suggestion)}
                          >
                            <div className="flex items-start gap-3 w-full min-w-0">
                              <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                              <div className="flex-1 min-w-0 overflow-hidden">
                                <div className="font-medium text-gray-900 truncate">{suggestion.text}</div>
                                
                                {suggestion.fullData?.structuredFormat?.mainText && (
                                  <div className="text-xs text-gray-500 mt-1 truncate">
                                    {suggestion.fullData.structuredFormat.mainText.text}
                                    {suggestion.fullData.structuredFormat.secondaryText && 
                                      `, ${suggestion.fullData.structuredFormat.secondaryText.text}`}
                                  </div>
                                )}
                                
                                {/* Business Types */}
                                {suggestion.fullData?.types?.length > 0 && (
                                  <div className="mt-2 flex gap-1 flex-wrap">
                                    {suggestion.fullData.types.slice(0, 2).map((type: string, idx: number) => (
                                      <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs whitespace-nowrap">
                                        {type.replace('_', ' ')}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                
                                {/* Business details section */}
                                <div className="mt-2 space-y-1">
                                  {/* Phone Number */}
                                  <div className="flex items-center gap-1 text-xs text-gray-600 min-w-0">
                                    <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                    <span className="truncate">
                                      {isLoadingDetails ? (
                                        <span className="flex items-center gap-1">
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                          Loading...
                                        </span>
                                      ) : details?.phoneNumber ? (
                                        details.phoneNumber
                                      ) : (
                                        <span className="text-gray-400 italic">Phone number not available</span>
                                      )}
                                    </span>
                                  </div>
                                  
                                  {/* Website */}
                                  {details?.websiteUri && (
                                    <div className="flex items-center gap-1 text-xs text-gray-600 min-w-0">
                                      <ExternalLink className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                      <span className="truncate">{details.websiteUri.replace(/^https?:\/\//, '')}</span>
                                    </div>
                                  )}
                                  
                                  {/* Rating */}
                                  {details?.rating && (
                                    <div className="flex items-center gap-1 text-xs text-gray-600">
                                      <Star className="h-3 w-3 text-yellow-400 fill-current flex-shrink-0" />
                                      <span className="flex-shrink-0">{details.rating}</span>
                                      {details.userRatingCount && (
                                        <span className="text-gray-400 flex-shrink-0">({details.userRatingCount})</span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    {placeSuggestions.filter(suggestion => {
                      const googleMapsCidMatch = suggestion.text.match(/https:\/\/maps\.google\.com\/\?cid=(\d+)/);
                      return !googleMapsCidMatch;
                    }).length === 0 && !placesLoading && businessInput.length > 2 && (
                      <li className="p-3 text-sm text-gray-500 text-center">
                        No businesses found. Try different search terms.
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Show URL warning if detected */}
          {businessInput && isLikelyUrl(businessInput) && !autocompleteBusinessDetails && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Please don't paste URLs. Search for your business name instead and select it from the dropdown.
              </AlertDescription>
            </Alert>
          )}

          {/* Business Preview Card */}
          <BusinessPreviewCard />

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isValidating}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isValidating || !autocompleteBusinessDetails}
              className="flex-1"
            >
              {isValidating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Adding...
                </>
              ) : (
                'Add Business'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
