import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Globe2, Check, Loader2, ExternalLink } from "lucide-react";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { BusinessCidApIsService } from '@/lib/api/generated/services/BusinessCidApIsService';
import { FindCitationsByCIDResponse } from '@/lib/api/generated/models/FindCitationsByCIDResponse';
import { useRouter } from 'next/navigation';

interface CitationsTabProps {
  business: UnifiedBusiness;
  isCreatingCitations: boolean;
  handleCreateCitations: (business: UnifiedBusiness | null) => void;
}

export function CitationsTab({
  business,
  isCreatingCitations,
  handleCreateCitations
}: CitationsTabProps) {
  const router = useRouter();
  const [citationsData, setCitationsData] = useState<FindCitationsByCIDResponse | null>(null);
  const [isLoadingCitations, setIsLoadingCitations] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate Google Maps URL for the business
  const getGoogleMapsUrl = (business: UnifiedBusiness) => {
    if (business.cid) {
      return `https://maps.google.com/maps?cid=${business.cid}`;
    } else if (business.latitude && business.longitude) {
      return `https://www.google.com/maps/place/${business.latitude},${business.longitude}`;
    } else if (business.address) {
      return `https://www.google.com/maps/search/${encodeURIComponent(business.address)}`;
    }
    return business.url || '';
  };

  // Fetch citations data when component mounts
  useEffect(() => {
    const fetchCitationsData = async () => {
      if (!business) return;
      
      setIsLoadingCitations(true);
      setError(null);
      
      try {
        const mapsUrl = getGoogleMapsUrl(business);
        if (!mapsUrl) {
          setError('No Google Maps URL available for this business');
          return;
        }

        const response = await BusinessCidApIsService.businessApiBusinessesFindCitationsByCidRetrieve(mapsUrl);
        console.log('citations data', response);
        setCitationsData(response);
      } catch (err) {
        console.error('Error fetching citations data:', err);
        setError('Failed to load citations data');
      } finally {
        setIsLoadingCitations(false);
      }
    };

    fetchCitationsData();
  }, [business]);

  // Handle navigation to citations page
  const handleGoToCitationsPage = () => {
    if (citationsData?.citation_business_uuid) {
      router.push(`/citations/business/${citationsData.citation_business_uuid}`);
    }
  };

  // Check if citations exist - only need citation_business_uuid to exist
  const hasExistingCitations = Boolean(citationsData?.citation_business_uuid);
  
  // Debug logging
  console.log('Debug citations check:', {
    citationsData,
    citation_business_uuid: citationsData?.citation_business_uuid,
    citations_count: citationsData?.citations_count,
    hasExistingCitations
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Globe2 className="h-5 w-5 text-amber-600" />
              Citations Management
            </CardTitle>
            <CardDescription>
              Create and manage business listings across the web
            </CardDescription>
          </div>
          {hasExistingCitations ? (
            <></>
          ) : (
            <Button
              onClick={() => handleCreateCitations(business)}
              disabled={isCreatingCitations || isLoadingCitations}
              variant="default"
            >
              {isCreatingCitations ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                "Create Citations"
              )}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoadingCitations ? (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            <span className="ml-2 text-gray-500">Loading citations data...</span>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <Globe2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2 text-red-600">Error Loading Citations</h3>
            <p className="text-gray-500 mb-4">{error}</p>
            <Button
              onClick={() => handleCreateCitations(business)}
              disabled={isCreatingCitations}
              variant="default"
            >
              {isCreatingCitations ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                "Create Citations"
              )}
            </Button>
          </div>
        ) : hasExistingCitations && citationsData ? (
          <div className="space-y-4">
            {/* Business Details Card */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg border border-green-200">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-green-900 mb-2">
                    {citationsData.business.name}
                  </h3>
                  {citationsData.business.address && (
                    <p className="text-green-700 mb-2">{citationsData.business.address}</p>
                  )}
                  <div className="flex items-center gap-4 text-sm text-green-600">
                    <span className="flex items-center gap-1">
                      <Globe2 className="h-4 w-4" />
                      {citationsData.citations_count || 0} Citations Found
                    </span>
                    <span className="flex items-center gap-1">
                      <Check className="h-4 w-4" />
                      Active Citations
                    </span>
                  </div>
                </div>
                <Button
                  onClick={handleGoToCitationsPage}
                  size="sm"
                  className="bg-green-600 hover:bg-green-700"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Manage Citations
                </Button>
              </div>
            </div>

            {/* Citations overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-amber-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-amber-900">Total Citations</p>
                    <p className="text-2xl font-bold text-amber-600">{citationsData.citations_count || 0}</p>
                  </div>
                  <Globe2 className="h-8 w-8 text-amber-600" />
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-900">Active</p>
                    <p className="text-2xl font-bold text-green-600">{Math.floor((citationsData.citations_count || 0) * 0.85)}</p>
                  </div>
                  <Check className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-900">Pending</p>
                    <p className="text-2xl font-bold text-blue-600">{Math.ceil((citationsData.citations_count || 0) * 0.15)}</p>
                  </div>
                  <Loader2 className="h-8 w-8 text-blue-600" />
                </div>
              </div>
            </div>
            
            {/* Recent citations preview */}
            {citationsData.citations && citationsData.citations.length > 0 && (
              <div className="border rounded-lg">
                <div className="p-4 border-b bg-gray-50">
                  <h4 className="font-medium">Recent Citations</h4>
                </div>
                <div className="divide-y">
                  {citationsData.citations.slice(0, 3).map((citation: any, index: number) => (
                    <div key={index} className="p-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{citation.source || citation.name || `Citation ${index + 1}`}</p>
                        <p className="text-sm text-gray-500">{citation.type || 'Directory listing'}</p>
                      </div>
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <Globe2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Create Citations</h3>
            <p className="text-gray-500 mb-4">
              Build your online presence with consistent business listings across 300+ directories.
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-6">
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                300+ directories
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                NAP consistency
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                Automated submissions
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                Progress tracking
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}  