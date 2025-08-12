"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { KeywordDisplay } from "../components/KeywordDisplay";
import { MapResultsWrapper } from "../components/MapResultsWrapper";
import { getPublicScan } from "../share/[token]/actions";

const customStyles = `
  /* Custom styles for map popups to prevent overlap */
  .map-popup {
    z-index: 10;
  }
  
  /* Adjust popup positioning on mobile */
  @media (max-width: 768px) {
    .map-popup {
      margin-top: -20px !important;
    }
    
    /* Ensure the popup doesn't overlap with labels */
    .mapboxgl-popup-content {
      margin-bottom: 15px;
    }
    
    /* Additional styling for popup content */
    .popup-content {
      max-width: 200px;
      position: relative;
      z-index: 20;
    }
    
    /* Ensure the popup is positioned above the label */
    .mapboxgl-popup {
      top: -15px !important;
    }
    
    /* Fix map container on mobile */
    .mapboxgl-map {
      width: 100% !important;
      height: 100% !important;
    }
    
    /* Ensure map controls are visible */
    .mapboxgl-control-container {
      z-index: 5;
    }
    
    /* Fix pin visibility on mobile */
    .mapboxgl-canvas {
      position: absolute !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      height: 100% !important;
    }
  }
`;

function EmbedVerificationBadge() {
  return (
    <div className="flex items-center justify-center w-full py-2 bg-gradient-to-r from-white/90 via-white to-white/90 border-b shadow-sm sticky top-0 z-50">
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 border shadow-sm">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        <span className="text-sm font-medium text-gray-800">
          Verified by <a href="http://localrank.so/" target="_blank" rel="dofollow noreferrer" className="text-blue-600 hover:underline font-semibold">localrank.so</a>
        </span>
      </div>
    </div>
  );
}

export default function EmbedPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') as string;
  const [scanData, setScanData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedKeyword, setSelectedKeyword] = useState<string | undefined>(undefined);

  useEffect(() => {
    const fetchData = async () => {
      if (!token) {
        setError("No scan token provided");
        setLoading(false);
        return;
      }

      const result = await getPublicScan(token);
      setScanData(result.data);
      setError(result.error);
      setLoading(false);
      
      if (result.data?.keywords?.[0]) {
        setSelectedKeyword(result.data.keywords[0]);
      }
    };
    
    fetchData();
  }, [token]);

  if (!token) {
    return (
      <>
        <EmbedVerificationBadge />
        <div className="container py-4">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              No scan token provided. Please include a valid token in the URL.
            </AlertDescription>
          </Alert>
        </div>
      </>
    );
  }

  if (loading || (!scanData && !error)) {
    return (
      <>
        <EmbedVerificationBadge />
        <div className="container py-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
          <Skeleton className="h-64" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <EmbedVerificationBadge />
        <div className="container py-4">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
        </div>
      </>
    );
  }

  if (!scanData) {
    return (
      <>
        <EmbedVerificationBadge />
        <div className="container py-4">
          <Alert>
            <AlertCircle className="size-4" />
            <AlertTitle>Scan not found</AlertTitle>
            <AlertDescription>
              The scan you're looking for could not be found or is no longer publicly shared.
            </AlertDescription>
          </Alert>
        </div>
      </>
    );
  }

  const { business_location, keyword_results } = scanData;

  return (
    <>
      <EmbedVerificationBadge />
      <style jsx global>{customStyles}</style>
      <div className="container mx-auto py-2">
        <div className="h-[calc(100vh-8rem)] w-full overflow-hidden relative rounded-lg shadow-md" style={{ minHeight: '300px' }}>
          <MapResultsWrapper
            scanDate={scanData.completed_at || scanData.created_at}
            selectedKeyword={selectedKeyword}
            businessLocation={
              business_location
                ? {
                    lat: business_location.lat,
                    lng: business_location.lng,
                    name: business_location.name || scanData.url || "Business Location",
                  }
                : undefined
            }
            keywordResults={keyword_results}
            onKeywordSelect={setSelectedKeyword}
          />
          
          {/* Add curved corners overlay */}
          <div className="absolute inset-0 pointer-events-none rounded-lg ring-1 ring-gray-200 shadow-inner"></div>
          
          {/* Add the KeywordDisplay component */}
          {keyword_results && keyword_results.length > 0 && (
            <KeywordDisplay 
              keywordResults={keyword_results} 
              mobileMinimizable={true} 
              selectedKeyword={selectedKeyword}
              onKeywordSelect={setSelectedKeyword}
            />
          )}
        </div>
      </div>
    </>
  );
}
