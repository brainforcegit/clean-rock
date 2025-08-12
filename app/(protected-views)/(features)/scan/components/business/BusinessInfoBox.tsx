"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExternalLink, MapPin, Building, Phone, Globe, AlertCircle, Clock } from "lucide-react";
import axios from '@/lib/axios';
import { Skeleton } from "@/components/ui/skeleton";
import { truncateUrl } from "@/lib/utils/url-helpers";
import { decodeBusinessName } from '@/lib/utils/decode-helpers';

interface BusinessInfoBoxProps {
  businessId?: string;
  businessData?: BusinessDetails;
  className?: string;
}

interface BusinessDetails {
  id?: string;
  name: string;
  address?: string | null;
  phone?: string;
  website?: string;
  cid?: string;
  fid?: string;
  place_id?: string;
  mapsUrl?: string;
  latitude?: number;
  longitude?: number;
  url?: string;
  created_at?: string;
  business_id?: string;
  description?: string;
  business_hours?: string;
  social_media_urls?: string[];
  follow_nofollow?: string;
  business_info?: {
    name: string;
    variations: string[];
    latitude: number;
    longitude: number;
    business_id: string;
  };
}

export function BusinessInfoBox({ businessId, businessData, className = "" }: BusinessInfoBoxProps) {
  const [business, setBusiness] = useState<BusinessDetails | null>(businessData || null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper function to safely extract text from potentially complex objects
  const safeText = (value: any): string => {
    if (typeof value === 'string') {
      return value;
    }
    if (value && typeof value === 'object' && value.text) {
      return value.text;
    }
    if (value && typeof value === 'object') {
      // If it's an object but doesn't have a text property, return empty string
      // to avoid rendering "[object Object]"
      return '';
    }
    return value ? String(value) : '';
  };

  useEffect(() => {
    // If businessData is provided directly, use it instead of fetching
    if (businessData) {
      setBusiness(businessData);
      return;
    }
    
    const fetchBusinessDetails = async (): Promise<void> => {
      if (!businessId || businessId.includes('http')) {
        console.error('Invalid scan ID:', businessId);
        setError('Invalid scan ID');
        return;
      }
      
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await axios.get(`/api/scans/${businessId}/business`);
        console.log('Business details response:', response.data);
        setBusiness(response.data);
      } catch (err) {
        console.error('Error fetching business details:', err);
        setError('Could not load business information');
      } finally {
        setIsLoading(false);
      }
    };

    if (businessId) {
      fetchBusinessDetails();
    }
  }, [businessId, businessData]);

  // Return null if neither businessId nor businessData is provided
  if (!businessId && !businessData) {
    return null;
  }

  // Return null if businessId is invalid
  if (businessId && businessId.includes('http')) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className={`w-full ${className}`}>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Business Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return null;
  }

  if (!business) {
    return null;
  }

  return (
    <Card className={`w-full ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Business Information</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-start">
            <Building className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="font-medium">{decodeBusinessName(safeText(business.name))}</p>
            </div>
          </div>
          
          {business.address && (
            <div className="flex items-start">
              <MapPin className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
              <p className="text-sm text-gray-700">{safeText(business.address)}</p>
            </div>
          )}
          
          <div className="flex items-start">
            <MapPin className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="text-sm text-gray-700">
                {business.latitude != null && business.longitude != null ? (
                  <>Lat: {business.latitude.toFixed(6)}, Long: {business.longitude.toFixed(6)}</>
                ) : (
                  <>Location coordinates not available</>
                )}
              </p>
              <p className="text-xs text-gray-500">Business ID: {business.business_info?.business_id || business.business_id}</p>
              {business.place_id && (
                <p className="text-xs text-gray-500">Place ID: {business.place_id}</p>
              )}
              {business.cid && (
                <p className="text-xs text-gray-500">CID: {business.cid}</p>
              )}
              {business.fid && (
                <p className="text-xs text-gray-500">FID: {business.fid}</p>
              )}
            </div>
          </div>
          
          {business.business_info?.variations && business.business_info.variations.length > 0 && (
            <div className="flex items-start">
              <Building className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
              <div>
                <p className="text-xs text-gray-500 mb-1">Name Variations:</p>
                <div className="flex flex-wrap gap-1">
                  {business.business_info.variations.map((variation, index) => (
                    <span key={index} className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                      {safeText(variation)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {business.phone && (
            <div className="flex items-center">
              <Phone className="mr-2 h-4 w-4 text-gray-500 shrink-0" />
              <p className="text-sm text-gray-700">{safeText(business.phone)}</p>
            </div>
          )}
          
          {business.website && (
            <div className="flex items-center">
              <Globe className="mr-2 h-4 w-4 text-gray-500 shrink-0" />
              <a 
                href={business.website} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline flex items-center"
              >
                {safeText(business.website).replace(/^https?:\/\//, '')}
                <ExternalLink className="ml-1 h-3 w-3" />
              </a>
            </div>
          )}
          
          {business.description && (
            <div className="flex items-start">
              <AlertCircle className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
              <p className="text-sm text-gray-700">{safeText(business.description)}</p>
            </div>
          )}
          
          {business.business_hours && (
            <div className="flex items-start">
              <Clock className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
              <p className="text-sm text-gray-700">{safeText(business.business_hours)}</p>
            </div>
          )}
          
          {business.social_media_urls && business.social_media_urls.length > 0 && (
            <div className="flex items-start">
              <ExternalLink className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
              <div className="flex flex-col">
                <p className="text-xs text-gray-500 mb-1">Social Media:</p>
                {business.social_media_urls.map((url, index) => (
                  <a 
                    key={index}
                    href={url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline flex items-center mb-1"
                  >
                    {safeText(url).replace(/^https?:\/\//, '')}
                    <ExternalLink className="ml-1 h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
          
          {business.url && (
            <div className="flex items-start">
              <ExternalLink className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
              <div>
                <a 
                  href={business.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline flex items-center"
                >
                  Search URL
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
                <p className="text-xs text-gray-500 break-all">{truncateUrl(business.url)}</p>
              </div>
            </div>
          )}
          
          {business.mapsUrl && (
            <div className="mt-2">
              <a 
                href={business.mapsUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 px-2 py-1 rounded-md inline-flex items-center transition-colors"
              >
                View on Google Maps
                <ExternalLink className="ml-1 h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
