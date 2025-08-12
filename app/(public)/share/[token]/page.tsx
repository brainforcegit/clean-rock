"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Calendar } from "lucide-react";
import { KeywordDisplay } from "../../components/KeywordDisplay";
import { VerificationBadge } from "../../components/VerificationBadge";
import { MapResultsWrapper } from "../../components/MapResultsWrapper";
import { PreviousScansDropdown } from "../../../(protected-views)/(features)/history/components/PreviousScansDropdown";
import { getPublicScan, getPublicScanByDate, getPublicExecutionHistory, getPublicExecutionByDate } from "./actions";
import { getPublicExecutions } from "@/lib/api/executions";
import JsonLd from "./components/JsonLd";
import { formatDate, formatTime, formatHumanDate } from "@/lib/utils/date-helpers";

// Add custom styles for the map popup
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

export default function PublicSharePage() {
  const params = useParams();
  const token = params.token as string;
  const isV2 = typeof window !== 'undefined' && window.location.search.includes('v2');
  const [scanData, setScanData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedKeyword, setSelectedKeyword] = useState<string | undefined>(undefined);
  const [switchingScan, setSwitchingScan] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      let result;
      if (isV2) {
        try {
          const execList = await getPublicExecutions(token);
          const latest = execList.results[0];
          result = { data: latest, error: null };
        } catch (error) {
          result = { data: null, error: "Failed to load execution history" };
        }
      } else {
        result = await getPublicScan(token);
      }
      setScanData(result.data);
      setError(result.error);
      setLoading(false);
      if (result.data?.keywords?.[0]) {
        setSelectedKeyword(result.data.keywords[0]);
      }
    };
    
    fetchData();
  }, [token]);

  const handleScanSelect = async (scanUuid: string, scanDate: string) => {
    setSwitchingScan(true);
    setError(null);
    
    try {
      // Extract the date from the scanDate (ISO format)
      const dateOnly = scanDate.split('T')[0];
      console.log('Loading scan data for date:', dateOnly);
      
      // Use the same token but filter by date
      const result = isV2 ? await getPublicExecutionByDate(token, dateOnly) : await getPublicScanByDate(token, dateOnly);
      if (result.error) {
        setError(result.error);
      } else if (result.data) {
        setScanData(result.data);
        // Reset selected keyword to the first keyword of the new scan
        if (result.data.keywords?.[0]) {
          setSelectedKeyword(result.data.keywords[0]);
        }
      }
    } catch (error) {
      console.error('Error switching scan:', error);
      setError('Failed to load selected scan data');
    } finally {
      setSwitchingScan(false);
    }
  };

  if (loading || (!scanData && !error)) {
    return (
      <>
        <VerificationBadge />
        <div className="container py-6 space-y-8">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-5 w-32" />
            </div>
          </div>
          <Skeleton className="h-96" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <VerificationBadge />
        <div className="container py-6">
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
        <VerificationBadge />
        <div className="container py-6">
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

  // Extract what you need from scanData to render
  const { business_location, keyword_results } = scanData;

  return (
    <>
      <JsonLd scanData={scanData} />
      <VerificationBadge />
      {scanData.test_mode && (
        <div className="flex items-center justify-center w-full py-2 bg-orange-50/50 border-b border-orange-100">
          <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs px-2 py-0.5">
            Test Mode
          </Badge>
        </div>
      )}
      <style jsx global>{customStyles}</style>
      <div className="container mx-auto py-6">
        <div className="h-[calc(100vh-14rem)] w-full overflow-hidden relative rounded-2xl shadow-lg" style={{ minHeight: '500px' }}>
          {/* Loading overlay when switching scans */}
          {switchingScan && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-30 flex items-center justify-center rounded-2xl">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                <span className="text-sm font-medium text-gray-700">Loading scan data...</span>
              </div>
            </div>
          )}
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
          
          {/* Date overlay card */}
          <div className="absolute top-4 left-4 z-20 bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2 border border-gray-200">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">
                {formatHumanDate(scanData.completed_at || scanData.created_at)} - {formatTime(scanData.completed_at || scanData.created_at)}
              </span>
              {scanData.scanType === 'repeating' && (
                <div className="flex items-center gap-2 ml-3">
                  <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200 text-xs px-2 py-0.5 flex items-center gap-1">
                    <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                    </svg>
                    Recurring
                  </Badge>
                  {/* <PreviousScansDropdown
                    scanId={scanData.uuid}
                    currentCompletedAt={scanData.completed_at}
                    publicShareToken={token}
                    onScanSelect={handleScanSelect}
                  /> */}
                </div>
              )}
            </div>
          </div>
          
          {/* Add curved corners overlay */}
          <div className="absolute inset-0 pointer-events-none rounded-2xl ring-1 ring-gray-200 shadow-inner"></div>
          
          {/* Add the KeywordDisplay component */}
          {keyword_results && keyword_results.length > 0 && (
            <KeywordDisplay 
              keywordResults={keyword_results} 
              mobileMinimizable={true} 
              selectedKeyword={selectedKeyword}
              onKeywordSelect={setSelectedKeyword}
              className="top-20"
            />
          )}
        </div>
      </div>
      
      <div className="flex items-center justify-center w-full bg-gradient-to-r from-white/90 via-white to-white/90">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border shadow-sm">
          <Calendar className="h-5 w-5 text-gray-500" />
          <span className="text-sm text-gray-600">
            Scan completed on <span className="font-bold">{formatDate(scanData.completed_at || scanData.created_at)}</span> at {formatTime(scanData.completed_at || scanData.created_at)}
          </span>
        </div>
      </div>
    </>
  );
}
