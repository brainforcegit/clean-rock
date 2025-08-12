"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, Globe, Star, AlertCircle, CheckCircle2, Phone, ExternalLink, Loader2, Clock, X } from 'lucide-react';
import { useBusinessAutocomplete } from '../logic/useBusinessAutocomplete';
import type { ReviewCampaignRequest } from '@/lib/api/generated';

interface BusinessAutocompleteProps {
  onBusinessSelect: (businessData: Partial<ReviewCampaignRequest>) => void;
  placeholder?: string;
  initialValue?: string;
  testMode?: boolean;
  testBusinessData?: any;
}

export default function BusinessAutocomplete({ 
  onBusinessSelect, 
  placeholder = "Search for your business...",
  initialValue = "",
  testMode = false,
  testBusinessData = null
}: BusinessAutocompleteProps) {
  const [searchInput, setSearchInput] = useState(initialValue);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  
  const { 
    suggestions, 
    loading, 
    error, 
    getBusinessDetails, 
    clearSuggestions,
    clearError 
  } = useBusinessAutocomplete(searchInput);

  // Handle clicks outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current && 
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Show suggestions when there are results
  useEffect(() => {
    setShowSuggestions(suggestions.length > 0);
  }, [suggestions]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);
    setSelectedBusiness(null);
    clearError();
    
    if (!value.trim()) {
      clearSuggestions();
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = async (suggestion: any) => {
    setSearchInput(suggestion.mainText);
    setShowSuggestions(false);
    setSelectedBusiness(null);
    
    // Fetch detailed business information
    const businessDetails = await getBusinessDetails(suggestion.placeId);
    
    if (businessDetails) {
      setSelectedBusiness(businessDetails);
      
      // Transform business details to campaign form data
      const campaignData: Partial<ReviewCampaignRequest> = {
        business_name: businessDetails.businessName,
        business_address: businessDetails.businessAddress,
        business_website: businessDetails.businessWebsite || '',
        review_url: businessDetails.googleReviewUrl,
        place_id: businessDetails.placeId,
        latitude: businessDetails.latitude ? Number(businessDetails.latitude.toFixed(7)).toString() : null,
        longitude: businessDetails.longitude ? Number(businessDetails.longitude.toFixed(7)).toString() : null,
      };
      
      onBusinessSelect(campaignData);
    }
  };

  const handleInputFocus = () => {
    if (suggestions.length > 0) {
      setShowSuggestions(true);
    }
  };

  const clearSelection = () => {
    setSearchInput('');
    setSelectedBusiness(null);
    clearSuggestions();
    setShowSuggestions(false);
    inputRef.current?.focus();
    // Notify parent that business was deselected
    onBusinessSelect({});
  };

  const getBusinessTypeIcon = (types: string[]) => {
    if (types.includes('restaurant') || types.includes('food')) return '🍽️';
    if (types.includes('store') || types.includes('shopping')) return '🛍️';
    if (types.includes('health') || types.includes('doctor')) return '🏥';
    if (types.includes('hotel') || types.includes('lodging')) return '🏨';
    if (types.includes('gas_station')) return '⛽';
    if (types.includes('beauty_salon') || types.includes('spa')) return '💅';
    return '🏢';
  };

  // Create test business object when in test mode
  const testBusiness = testMode && testBusinessData ? {
    businessName: testBusinessData.business_name,
    businessAddress: testBusinessData.business_address,
    businessWebsite: testBusinessData.business_website,
    googleReviewUrl: testBusinessData.review_url,
    placeId: testBusinessData.place_id,
    rating: 4.5 // Mock rating for test mode
  } : null;

  return (
    <div className="space-y-4">
      {/* Only show search field when no business is selected and not in test mode */}
      {!selectedBusiness && !testMode && (
        <div className="space-y-2">
          <Label htmlFor="business-search">Find Your Business</Label>
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                ref={inputRef}
                id="business-search"
                value={searchInput}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                placeholder={placeholder}
                className="pl-10 border-slate-200"
                autoComplete="off"
              />
              {searchInput && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('');
                    clearSuggestions();
                    setShowSuggestions(false);
                  }}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 text-slate-400 hover:text-slate-600"
                >
                  ✕
                </Button>
              )}
            </div>
            
            {loading && (
              <div className="absolute right-8 top-1/2 transform -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            
            {/* Suggestions Dropdown - Fixed positioning and width */}
            {showSuggestions && suggestions.length > 0 && (
              <div 
                ref={suggestionsRef}
                className="absolute z-50 w-full border rounded-md bg-white shadow-lg max-h-[350px] overflow-y-auto mt-1 left-0 right-0"
              >
                <ul className="py-1">
                  {suggestions.map((suggestion, index) => (
                    <li
                      key={suggestion.placeId}
                      className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm transition-colors"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      <div className="flex items-start gap-3 w-full min-w-0">
                        <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0 overflow-hidden">
                          <div className="font-medium text-gray-900 truncate">{suggestion.mainText}</div>
                          
                          {suggestion.secondaryText && (
                            <div className="text-xs text-gray-500 mt-1 truncate">
                              {suggestion.secondaryText}
                            </div>
                          )}
                          
                          {/* Business Types */}
                          {suggestion.types?.length > 0 && (
                            <div className="mt-2 flex gap-1 flex-wrap">
                              {suggestion.types.slice(0, 2).map((type: string, idx: number) => (
                                <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs whitespace-nowrap">
                                  {type.replace('_', ' ')}
                                </span>
                              ))}
                            </div>
                          )}
                          
                          {/* Business details section - placeholder for consistency */}
                          <div className="mt-2 space-y-1">
                            {/* Phone Number placeholder */}
                            <div className="flex items-center gap-1 text-xs text-gray-600 min-w-0">
                              <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
                              <span className="text-gray-400 italic">Phone number will load after selection</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          <p className="text-sm text-slate-500">
            Search and select your business to auto-fill details and generate review URL
          </p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Selected Business Preview - for manually selected business */}
      {selectedBusiness && !testMode && (
        <Card className="p-4 bg-green-50 border-green-200">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-green-900 mb-2">Business Selected</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">Name:</span>
                    <span className="truncate">{selectedBusiness.businessName}</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 mt-0.5 text-slate-500 flex-shrink-0" />
                    <span className="break-words">{selectedBusiness.businessAddress}</span>
                  </div>

                  {selectedBusiness.businessWebsite && (
                    <div className="flex items-center space-x-2">
                      <Globe className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <a 
                        href={selectedBusiness.businessWebsite} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline truncate"
                      >
                        Website
                      </a>
                    </div>
                  )}
                  {selectedBusiness.rating && (
                    <div className="flex items-center space-x-2">
                      <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                      <span>{selectedBusiness.rating} / 5</span>
                    </div>
                  )}
                  <div className="mt-3 p-2 bg-white rounded border">
                    <span className="text-xs font-medium text-slate-600">Generated Review URL:</span>
                    <div className="text-xs text-blue-600 break-all mt-1">
                      {selectedBusiness.googleReviewUrl}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Cross icon to change business */}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="h-8 w-8 p-0 text-slate-400 hover:text-slate-600 hover:bg-green-100 ml-2 flex-shrink-0"
              title="Change business"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      )}

      {/* Test Mode Business Preview */}
      {testMode && testBusiness && (
        <Card className="p-4 bg-orange-50 border-orange-200">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <div className="w-5 h-5 mt-0.5 flex-shrink-0 flex items-center justify-center">
                ✨
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-orange-900 mb-2">Test Business (Demo Data)</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">Name:</span>
                    <span className="truncate">{testBusiness.businessName}</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 mt-0.5 text-slate-500 flex-shrink-0" />
                    <span className="break-words">{testBusiness.businessAddress}</span>
                  </div>

                  {testBusiness.businessWebsite && (
                    <div className="flex items-center space-x-2">
                      <Globe className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <a 
                        href={testBusiness.businessWebsite} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline truncate"
                      >
                        Website
                      </a>
                    </div>
                  )}
                  {testBusiness.rating && (
                    <div className="flex items-center space-x-2">
                      <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                      <span>{testBusiness.rating} / 5</span>
                    </div>
                  )}
                  <div className="mt-3 p-2 bg-white rounded border">
                    <span className="text-xs font-medium text-slate-600">Generated Review URL (Test):</span>
                    <div className="text-xs text-blue-600 break-all mt-1">
                      {testBusiness.googleReviewUrl}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="ml-2 flex-shrink-0">
              <div className="text-xs text-orange-600 font-medium px-2 py-1 bg-orange-100 rounded">
                TEST MODE
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}