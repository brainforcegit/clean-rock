"use client";

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MapPin, Tag as TagIcon, X, Phone, Star, ExternalLink } from "lucide-react";
import { toast } from "@/components/hooks/use-toast";
import { usePlaces } from '../../../(features)/scan/hooks/usePlaces';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { UnifiedBusinessRequest } from '@/lib/api/generated/models/UnifiedBusinessRequest';
import { PatchedUnifiedBusinessRequest } from '@/lib/api/generated/models/PatchedUnifiedBusinessRequest';
import { BusinessService } from '@/lib/api/generated/services/BusinessService';
import { stripPhoneNumber } from '@/lib/utils/phoneUtils';
import { Badge } from "@/components/ui/badge";
import { decodeBusinessName } from '@/lib/utils/decode-helpers';

interface EditBusinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  business: UnifiedBusiness;
  onSave: (updatedBusiness: UnifiedBusiness) => void;
}

export function EditBusinessModal({ isOpen, onClose, business, onSave }: EditBusinessModalProps) {
  const [name, setName] = useState(decodeBusinessName(business.name) || '');
  const [description, setDescription] = useState(business.description || '');
  const [mapsUrl, setMapsUrl] = useState(business.url || '');
  const [address, setAddress] = useState(business.address || '');
  const [phoneNumber, setPhoneNumber] = useState(business.phoneNumber || '');
  const [tags, setTags] = useState<string[]>(() => {
    if (Array.isArray(business.tags)) return business.tags;
    if (typeof business.tags === 'string') {
      return business.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    }
    return [];
  });
  const [newTag, setNewTag] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestionDetails, setSuggestionDetails] = useState<Record<string, any>>({}); // Cache for suggestion details
  const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({}); // Track loading state per suggestion
  
  // For Google Places autocomplete
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [autocompleteBusinessDetails, setAutocompleteBusinessDetails] = useState<any>(null);
  const shouldShowSuggestions = name.length > 2 && !selectedPlaceId;
  
  const { suggestions: placeSuggestions, loading: placesLoading, getDetails } = usePlaces(
    shouldShowSuggestions ? name : ""
  );

  useEffect(() => {
    if (business) {
      setName(decodeBusinessName(business.name) || '');
      setDescription(business.description || '');
      setMapsUrl(business.url || '');
      setAddress(business.address || '');
      setPhoneNumber(business.phoneNumber || '');
      
      if (Array.isArray(business.tags)) {
        setTags(business.tags);
      } else if (typeof business.tags === 'string') {
        setTags(business.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0));
      } else {
        setTags([]);
      }
    }
  }, [business]);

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
  useEffect(() => {
    if (placeSuggestions.length > 0) {
      placeSuggestions.forEach(suggestion => {
        fetchSuggestionDetails(suggestion.placeId);
      });
    }
  }, [placeSuggestions]);

  const handleSuggestionSelect = async (suggestion: { placeId: string; text: string; fullData: any }) => {
    try {
      setSelectedPlaceId(suggestion.placeId);
      const placeDetails = await getDetails(suggestion.placeId);
      
      const businessName = extractText(placeDetails.displayName) || extractText(placeDetails.name) || suggestion.text;
      const businessAddress = extractText(placeDetails.formattedAddress) || extractText(placeDetails.shortFormattedAddress);
      const mapUrl = placeDetails.googleMapsUri || suggestion.text;
      
      // Extract phone number from place details
      const rawPhoneNumber = placeDetails.nationalPhoneNumber || 
                            placeDetails.internationalPhoneNumber || 
                            null;
      
      // Strip non-digit characters from phone number before saving
      const phoneNumber = stripPhoneNumber(rawPhoneNumber);
      
      // Extract website URL (prefer business website over Google Maps URL)
      const websiteUrl = placeDetails.websiteUri || null;
      
      // Extract business description from types/category
      const primaryType = placeDetails.primaryType || null;
      const businessDescription = primaryType ? `${primaryType} business` : null;
      
      console.log('Extracted data for edit:', {
        name: businessName,
        address: businessAddress,
        phoneNumber,
        websiteUrl,
        description: businessDescription,
        primaryType
      });
      
      // Update form fields with extracted data
      setName(businessName);
      setAddress(businessAddress);
      
      // Update phone number if found
      if (phoneNumber) {
        setPhoneNumber(phoneNumber);
        console.log('Updated phone number from place details:', phoneNumber);
      }
      
      // Update description if we can generate one
      if (businessDescription && !description) {
        setDescription(businessDescription);
      }
      
      setAutocompleteBusinessDetails({
        url: mapUrl,
        place_id: suggestion.placeId,
        business_details: {
          name: businessName,
          address: businessAddress,
          latitude: placeDetails.location?.latitude,
          longitude: placeDetails.location?.longitude,
          phoneNumber: phoneNumber,
          websiteUrl: websiteUrl,
          description: businessDescription
        }
      });
      
      // Prefer business website over Google Maps URL for the URL field
      if (websiteUrl) {
        setMapsUrl(websiteUrl);
        console.log('Using business website URL:', websiteUrl);
      } else if (mapUrl) {
        setMapsUrl(mapUrl);
        console.log('Using Google Maps URL:', mapUrl);
      }
      
    } catch (error) {
      console.error('Error fetching place details:', error);
      toast({
        title: "Error",
        description: "Error retrieving place details. Please try again or enter the details manually.",
        variant: "destructive",
      });
      // Fallback to suggestion text if no URL available
      setMapsUrl(suggestion.text);
    }
  };

  const extractText = (textObj: any): string => {
    if (typeof textObj === 'string') return textObj;
    if (textObj && typeof textObj === 'object' && textObj.text) return textObj.text;
    return '';
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      if (!tags.includes(newTag.trim())) {
        setTags([...tags, newTag.trim()]);
      }
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Business name is required",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Use PatchedUnifiedBusinessRequest for the update
      const updateData: PatchedUnifiedBusinessRequest = {
        name,
        description: description || null,
        url: mapsUrl || null,
        address: address || null,
        phoneNumber: stripPhoneNumber(phoneNumber),
      };

      // Convert tags array to comma-separated string
      if (tags.length > 0) {
        (updateData as any).tags = tags.join(',');
      }

      // If we have autocomplete details, include the coordinates and place_id
      if (autocompleteBusinessDetails) {
        updateData.latitude = autocompleteBusinessDetails.business_details?.latitude;
        updateData.longitude = autocompleteBusinessDetails.business_details?.longitude;
        updateData.place_id = autocompleteBusinessDetails.place_id;
      }

      // Call the API to update the business
      const updatedBusiness = await BusinessService.businessApiBusinessesPartialUpdate(
        business.uuid,
        updateData
      );

      console.log(updatedBusiness);

      toast({
        title: "Success",
        description: "Business information updated successfully.",
      });

      // Call the onSave callback with the updated business data
      onSave(updatedBusiness);

      onClose();
    } catch (error: any) {
      console.error("Error updating business:", error);
      let errorDetail = 'Failed to update business. Please try again.';
      
      if (error.response) {
        const errorData = error.response?.data as any;
        errorDetail = errorData?.detail || 
                     errorData?.message || 
                     JSON.stringify(errorData) || 
                     error.message;
      }
      
      toast({
        title: "Error",
        description: errorDetail,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMapsUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMapsUrl(e.target.value);
    if (selectedPlaceId) {
      setSelectedPlaceId(null);
      setAutocompleteBusinessDetails(null);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (selectedPlaceId) {
      setSelectedPlaceId(null);
      setAutocompleteBusinessDetails(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md w-full max-w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit Business Information
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Business Name with autocomplete */}
          <div className="space-y-2">
            <Label htmlFor="business-name">Business Name</Label>
            <div className="relative">
              <Input
                id="business-name"
                value={name}
                onChange={handleNameChange}
                placeholder="Enter business name"
                disabled={isSubmitting}
              />
              {/* Autocomplete Suggestions */}
              {shouldShowSuggestions && (placeSuggestions.length > 0 || placesLoading) && (
                <div className="absolute z-50 w-full border rounded-md bg-white shadow-lg max-h-60 overflow-y-auto mt-1">
                  {placesLoading ? (
                    <div className="p-3 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading suggestions...
                    </div>
                  ) : (
                    <ul className="divide-y">
                      {placeSuggestions.map((suggestion) => {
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
                                
                                {/* Always show business details section */}
                                <div className="mt-2 space-y-1">
                                  {/* Phone Number - Always visible */}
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
                                  
                                  {/* Website - Show when available */}
                                  {details?.websiteUri && (
                                    <div className="flex items-center gap-1 text-xs text-gray-600 min-w-0">
                                      <ExternalLink className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                      <span className="truncate">{details.websiteUri.replace(/^https?:\/\//, '')}</span>
                                    </div>
                                  )}
                                  
                                  {/* Rating - Show when available */}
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
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Business description for listings, SEO, and marketing"
              disabled={isSubmitting}
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <Label htmlFor="phone-number">Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                id="phone-number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter phone number (e.g., +1 (555) 123-4567)"
                disabled={isSubmitting}
                className="pl-10"
              />
            </div>
          </div>

          {/* Google Maps URL */}
          <div className="space-y-2">
            <Label htmlFor="maps-url">Google Maps URL</Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                id="maps-url"
                value={mapsUrl}
                onChange={handleMapsUrlChange}
                placeholder="Enter Google Maps URL"
                disabled={isSubmitting}
                className="pl-10"
              />
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter business address"
              disabled={isSubmitting}
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="flex flex-wrap gap-2 mb-2 min-h-[40px] p-2 border rounded-md">
              {tags.length > 0 ? (
                tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                    {tag}
                    <button 
                      type="button" 
                      onClick={() => removeTag(tag)}
                      className="ml-1 hover:text-red-500"
                      disabled={isSubmitting}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">No tags added yet</span>
              )}
            </div>
            <div className="relative">
              <TagIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                id="tags"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder="Add a tag and press Enter"
                disabled={isSubmitting}
                className="pl-10"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1"
              type="button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || !name.trim()}
              className="flex-1"
              type="button"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
