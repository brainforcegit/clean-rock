import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { ChevronDown, ChevronUp, Copy, Bug } from 'lucide-react';
import { toast } from 'sonner';

interface SerpApiDebugProps {
  currentAudit: AuditResult | null;
}

/**
 * Debug component to display SerpAPI response data in formatted JSON
 * Only shows in development or when debugging is needed
 */
export const SerpApiDebug = React.memo(({ currentAudit }: SerpApiDebugProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Get SerpAPI response data
  const serpApiResponse = (currentAudit as any)?.serpapi_maps_response;
  
  // 🔥 DEBUG: Console log all audit data
  console.log('🔥 SERPAPI DEBUG - Current Audit Object:', currentAudit);
  console.log('🔥 SERPAPI DEBUG - ALL AUDIT KEYS:', currentAudit ? Object.keys(currentAudit) : 'N/A');
  console.log('🔥 SERPAPI DEBUG - serpapi_maps_response field:', serpApiResponse);
  console.log('🔥 SERPAPI DEBUG - serpapi_maps_response type:', typeof serpApiResponse);
  console.log('🔥 SERPAPI DEBUG - serpapi_maps_response keys:', serpApiResponse ? Object.keys(serpApiResponse) : 'N/A');
  console.log('🔥 SERPAPI DEBUG - Audit ID:', (currentAudit as any)?.id);
  console.log('🔥 SERPAPI DEBUG - Audit Status:', (currentAudit as any)?.status);
  console.log('🔥 SERPAPI DEBUG - Created At:', (currentAudit as any)?.created_at);
  
  // Check if data exists in result JSON too
  const resultSerpApi = (currentAudit as any)?.result?.serpapi_maps_response;
  console.log('🔥 SERPAPI DEBUG - result.serpapi_maps_response:', resultSerpApi);
  console.log('🔥 SERPAPI DEBUG - result.serpapi_maps_response type:', typeof resultSerpApi);
  console.log('🔥 SERPAPI DEBUG - result.serpapi_maps_response keys:', resultSerpApi ? Object.keys(resultSerpApi) : 'N/A');
  
  // Show a sample of actual SerpAPI data if it exists anywhere
  if (resultSerpApi && typeof resultSerpApi === 'object') {
    console.log('🔥 SERPAPI DEBUG - FOUND DATA IN RESULT! Place Results:', resultSerpApi.place_results);
  }
  if (serpApiResponse && typeof serpApiResponse === 'object') {
    console.log('🔥 SERPAPI DEBUG - FOUND DATA IN FIELD! Place Results:', serpApiResponse.place_results);
  }
  // Check for place details in SerpAPI response structure
  const placeDetails = serpApiResponse?.place_results || (currentAudit as any)?.place_details;
  const auditMetadata = (currentAudit as any)?.audit_metadata;

  // Always show debug component if there's any audit data (for debugging purposes)
  if (!currentAudit) {
    return null;
  }

  const handleCopyJson = (data: any, label: string) => {
    try {
      const jsonString = JSON.stringify(data, null, 2);
      navigator.clipboard.writeText(jsonString);
      toast.success(`${label} copied to clipboard`);
    } catch (error) {
      toast.error('Failed to copy JSON');
    }
  };

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bug className="h-5 w-5 text-orange-600" />
            <span className="text-orange-800">SerpAPI Debug Data</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-orange-600 hover:text-orange-800"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-4 w-4 mr-1" />
                Hide
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 mr-1" />
                Show Debug Data
              </>
            )}
          </Button>
        </CardTitle>
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="space-y-4">
          {/* SerpAPI Integration Status */}
          <div>
            <h4 className="font-medium text-sm text-orange-800 mb-2">SerpAPI Integration Status</h4>
            <div className="bg-white border rounded p-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>SerpAPI Response:</span>
                  <span className={serpApiResponse ? 'text-green-600' : 'text-red-600'}>
                    {serpApiResponse ? '✅ Present' : '❌ Missing'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Place Details:</span>
                  <span className={placeDetails ? 'text-green-600' : 'text-red-600'}>
                    {placeDetails ? '✅ Present' : '❌ Missing'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Audit Version:</span>
                  <span className={auditMetadata?.audit_version >= '3.2' ? 'text-green-600' : 'text-yellow-600'}>
                    {auditMetadata?.audit_version || 'Unknown'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Data Sources:</span>
                  <span className={auditMetadata?.data_sources?.includes('serpapi_maps_place_api') ? 'text-green-600' : 'text-yellow-600'}>
                    {auditMetadata?.data_sources?.includes('serpapi_maps_place_api') ? '✅ SerpAPI' : '⚠️ Legacy'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Audit Metadata */}
          {auditMetadata && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-sm text-orange-800">Audit Metadata</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyJson(auditMetadata, 'Audit Metadata')}
                  className="h-8 px-2"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <pre className="bg-white border rounded p-3 text-xs overflow-auto max-h-40 text-gray-800">
                {JSON.stringify(auditMetadata, null, 2)}
              </pre>
            </div>
          )}

          {/* SerpAPI Maps Response */}
          {serpApiResponse && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-sm text-orange-800">SerpAPI Maps Response</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyJson(serpApiResponse, 'SerpAPI Response')}
                  className="h-8 px-2"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <pre className="bg-white border rounded p-3 text-xs overflow-auto max-h-60 text-gray-800">
                {JSON.stringify(serpApiResponse, null, 2)}
              </pre>
            </div>
          )}

          {/* Place Details (if different from SerpAPI response) */}
          {placeDetails && placeDetails !== serpApiResponse && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-sm text-orange-800">Place Details</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyJson(placeDetails, 'Place Details')}
                  className="h-8 px-2"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <pre className="bg-white border rounded p-3 text-xs overflow-auto max-h-60 text-gray-800">
                {JSON.stringify(placeDetails, null, 2)}
              </pre>
            </div>
          )}

          {/* Full Audit Object for Reference */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-sm text-orange-800">Full Audit Object</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopyJson(currentAudit, 'Full Audit Object')}
                className="h-8 px-2"
              >
                <Copy className="h-3 w-3 mr-1" />
                Copy Full Object
              </Button>
            </div>
            <pre className="bg-white border rounded p-3 text-xs overflow-auto max-h-64 text-gray-800">
              {JSON.stringify(currentAudit, null, 2)}
            </pre>
          </div>

          {/* Help Section */}
          <div className="text-xs text-orange-600 bg-orange-100 p-2 rounded">
            <div className="font-medium mb-1">💡 SerpAPI Debug Guide:</div>
            <div className="space-y-1">
              <div>• <strong>Green ✅</strong>: SerpAPI integration working</div>
              <div>• <strong>Red ❌</strong>: Missing data - run a new audit to fetch SerpAPI data</div>
              <div>• <strong>Yellow ⚠️</strong>: Legacy audit - created before SerpAPI integration</div>
              <div>• <strong>Version 3.2+</strong>: Includes SerpAPI integration</div>
            </div>
          </div>

          {!serpApiResponse && !placeDetails && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 p-2 rounded">
              <div className="font-medium mb-1">🚨 No SerpAPI Data Found</div>
              <div>This audit doesn't have SerpAPI data. To see SerpAPI data:</div>
              <div>1. Run a new audit by clicking "Run Audit"</div>
              <div>2. Wait for the audit to complete</div>
              <div>3. Check this debug section again</div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
});

SerpApiDebug.displayName = 'SerpApiDebug';