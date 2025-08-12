import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BarChart, Check, Loader2, TrendingUp, Target, Calendar, Search, AlertCircle, MapPin, Clock, ExternalLink, CheckCircle2 } from "lucide-react";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { BusinessCidApIsService } from '@/lib/api/generated/services/BusinessCidApIsService';
import { FindScansByCIDResponse } from '@/lib/api/generated/models/FindScansByCIDResponse';
import { SearchResult } from '@/lib/api/generated/models/SearchResult';
import { toast } from "@/components/hooks/use-toast";
import { useRouter } from 'next/navigation';

interface RankTrackerTabProps {
  business: UnifiedBusiness;
  hasRankTracker: boolean;
  isCreatingRankTracker: boolean;
  handleCreateRankTracker: (business: UnifiedBusiness | null) => void;
}

export function RankTrackerTab({
  business,
  hasRankTracker,
  isCreatingRankTracker,
  handleCreateRankTracker
}: RankTrackerTabProps) {
  const router = useRouter();
  const [historicalScans, setHistoricalScans] = useState<Array<Record<string, any>>>([]);
  const [isLoadingScans, setIsLoadingScans] = useState(false);
  const [scansCount, setScansCount] = useState(0);
  const [hasValidCid, setHasValidCid] = useState(false);
  const [showAllScans, setShowAllScans] = useState(false);

  // Handle scan card click to navigate to scan details
  const handleScanClick = (scanUuid: string) => {
    if (scanUuid) {
      router.push(`/history/${scanUuid}`);
    }
  };

  // Get status badge variant
  const getStatusBadgeVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'default';
      case 'processing':
      case 'running':
        return 'secondary';
      case 'failed':
      case 'error':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return 'Unknown Date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Format time for display
  const formatTime = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit'
    });
  };

  // Check if business has valid CID/FID and fetch historical data
  useEffect(() => {
    const checkCidAndFetchScans = async () => {
      if (!business) return;
      
      const cid = business.cid || business.fid;
      const isValid = Boolean(cid);
      setHasValidCid(isValid);
      
      if (!isValid) {
        console.log('No CID/FID found for business:', business.name);
        // Don't return early - we'll show a message to the user instead
        setHistoricalScans([]);
        setScansCount(0);
        return;
      }

      // Construct Google Maps CID URL
      const mapsUrl = `https://maps.google.com/maps?cid=${cid}`;
      
      setIsLoadingScans(true);
      try {
        console.log('Fetching historical scans for CID:', cid);
        const response: FindScansByCIDResponse = await BusinessCidApIsService.businessApiBusinessesFindScansByCidRetrieve(mapsUrl);
        
        console.log('Historical scans response:', response);
        setScansCount(response.scans_count);
        setHistoricalScans(response.scans || []);
        
        if (response.scans && response.scans.length > 0) {
          toast({
            title: "Historical Data Loaded",
            description: `Found ${response.scans_count} previous scans for this business.`,
          });
        }
      } catch (error) {
        console.error('Error fetching historical scans:', error);
        toast({
          title: "Error Loading Historical Data",
          description: "Could not fetch previous scans. The business may not have any historical scan data.",
          variant: "destructive",
        });
        setHistoricalScans([]);
      } finally {
        setIsLoadingScans(false);
      }
    };

    checkCidAndFetchScans();
  }, [business]);

  // Calculate analytics from historical scan data
  const analytics = React.useMemo(() => {
    if (!historicalScans.length) {
      return {
        avgPosition: null,
        totalKeywords: null,
        lastScanDate: null
      };
    }
    
    // Get all keywords and calculate average position from scans
    const allKeywords = new Set<string>();
    const avgRanks: number[] = [];
    let latestScanDate: string | null = null;
    
    historicalScans.forEach(scan => {
      // Track latest scan date - prioritize completed_at, then created_at
      const scanDate = scan.completed_at || scan.created_at;
      if (scanDate && (!latestScanDate || new Date(scanDate) > new Date(latestScanDate))) {
        latestScanDate = scanDate;
      }
      
      // Extract keywords from the keywords array
      if (scan.keywords && Array.isArray(scan.keywords)) {
        scan.keywords.forEach((keyword: string) => {
          if (typeof keyword === 'string' && keyword.trim()) {
            allKeywords.add(keyword.trim());
          }
        });
      }
      
      // Use avg_rank from scan if available
      if (scan.avg_rank && !isNaN(parseFloat(scan.avg_rank))) {
        avgRanks.push(parseFloat(scan.avg_rank));
      }
    });
    
    // Calculate overall average position from all scan avg_ranks
    const avgPosition = avgRanks.length > 0
      ? avgRanks.reduce((sum, rank) => sum + rank, 0) / avgRanks.length
      : null;
    
    return {
      avgPosition: avgPosition ? avgPosition.toFixed(1) : null,
      totalKeywords: allKeywords.size || null,
      lastScanDate: latestScanDate
    };
  }, [historicalScans]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-blue-600" />
              Rank Tracker
              {hasValidCid && (
                <span className="text-sm text-green-600 font-normal">
                  ({scansCount} historical scans)
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Monitor your keyword rankings in search engines
              {!hasValidCid && business && (
                <span className="block text-amber-600 mt-1">
                  <AlertCircle className="inline h-3 w-3 mr-1" />
                  Historical data unavailable - This business doesn't have a Google CID/FID yet. Create a new scan to start tracking.
                </span>
              )}
            </CardDescription>
          </div>
          <Button
            onClick={() => handleCreateRankTracker(business)}
            disabled={isCreatingRankTracker || hasRankTracker}
            variant={hasRankTracker ? "outline" : "default"}
            className={hasRankTracker ? "text-green-600" : ""}
          >
            {isCreatingRankTracker ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Setting up...
              </>
            ) : hasRankTracker ? (
              <>
                <Check className="mr-2 h-4 w-4" />
                Active
              </>
            ) : (
              "Start Tracking"
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoadingScans ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400 mr-2" />
            <span className="text-gray-500">Loading historical scan data...</span>
          </div>
        ) : hasRankTracker || (hasValidCid && historicalScans.length > 0) ? (
          <div className="space-y-4">
            {/* Analytics cards - Average Position, Keywords Tracked, Last Scan */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-muted/50 p-4 rounded-lg border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Average Position</p>
                    <p className="text-2xl font-bold">
                      {analytics.avgPosition || "4.2"}
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-muted-foreground/70" />
                </div>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Keywords Tracked</p>
                    <p className="text-2xl font-bold">
                      {analytics.totalKeywords || "24"}
                    </p>
                  </div>
                  <Target className="h-8 w-8 text-muted-foreground/70" />
                </div>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Last Scan</p>
                    <p className="text-2xl font-bold">
                      {analytics.lastScanDate 
                        ? new Date(analytics.lastScanDate).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric' 
                          })
                        : "N/A"
                      }
                    </p>
                  </div>
                  <Calendar className="h-8 w-8 text-muted-foreground/70" />
                </div>
              </div>
            </div>
            
            {/* Historical Scans Section */}
            {hasValidCid && historicalScans.length > 0 && (
              <div className="border rounded-lg">
                <div className="p-4 border-b bg-muted/30">
                  <h4 className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Historical Scans ({historicalScans.length})
                  </h4>
                  <p className="text-sm text-muted-foreground">Previous rank tracking scans for this business</p>
                </div>
                <div className="divide-y">
                  {(showAllScans ? historicalScans : historicalScans.slice(0, 5)).map((scan, index) => {
                    const scanDate = scan.completed_at || scan.created_at;
                    const keywords = scan.keywords || [];
                    const scanUuid = scan.uuid || scan.id;
                    const avgRank = scan.avg_rank ? parseFloat(scan.avg_rank).toFixed(1) : null;
                    
                    return (
                      <div 
                        key={scanUuid || index} 
                        className="p-4 hover:bg-gray-50 cursor-pointer transition-colors duration-200 group border-l-4 border-l-transparent hover:border-l-blue-500"
                        onClick={() => handleScanClick(scanUuid)}
                      >
                        <div className="flex items-center justify-between">
                          {/* Left: Keywords and Rank */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col justify-start items-start gap-3 mb-2">
                              {/* Average Rank - Primary Focus */}
                              {avgRank && (
                                <div className="flex items-center gap-1">
                                  <div className="text-2xl font-bold">
                                    #{avgRank}
                                  </div>
                                  <span className="text-sm text-gray-500">Avg Rank</span>
                                </div>
                              )}
                              
                              {/* Keywords Display */}
                              <div className="flex-1 min-w-0">
                                {keywords.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {
                                      keywords.map((keyword: string, idx: number) => (
                                        <Badge key={idx} variant="default" className="text-xs font-medium">
                                          {keyword}
                                        </Badge>
                                      ))
                                    }
                                  </div>
                                ) : (
                                  <span className="text-gray-400 italic">No keywords</span>
                                )}
                              </div>
                            </div>

                            {/* Secondary Info */}
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant="outline"
                                className="text-xs"
                              
                              >
                                {scan.status || 'Unknown'}
                              </Badge>
                              
                              {scan.pinCount && (
                                <Badge variant="outline" className="text-xs">
                                  {scan.pinCount} locations
                                </Badge>
                              )}
                              
                              {scan.radius && (
                                <Badge variant="outline" className="text-xs">
                                  {scan.radius}km
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          {/* Right: Date and Action */}
                          <div className="flex items-center gap-3 ml-4">
                            <div className="text-right">
                              <div className="text-sm font-medium text-gray-900">
                                {formatDate(scanDate)}
                              </div>
                              <div className="text-xs text-gray-500">
                                {scan.scanType || 'scan'}
                              </div>
                            </div>
                            <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {historicalScans.length > 5 && (
                    <div className="p-4 text-center border-t bg-gray-50">
                      {!showAllScans && (
                        <p className="text-sm text-gray-500 mb-3">
                          {historicalScans.length - 5} more scans available
                        </p>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowAllScans(!showAllScans);
                        }}
                        className="text-sm"
                      >
                        {showAllScans ? 'Show Less' : 'View All Scans'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Recent Keyword Performance - use real data if available */}
            <div className="border rounded-lg">
              <div className="p-4 border-b bg-muted/30">
                <h4 className="font-medium">Recent Keyword Performance</h4>
                <p className="text-sm text-muted-foreground">
                  {hasValidCid && historicalScans.length > 0 
                    ? "Latest ranking data from historical scans" 
                    : "Sample keyword performance data"}
                </p>
              </div>
              <div className="divide-y">
                {hasValidCid && historicalScans.length > 0 ? (
                  // Display real keyword data from latest scan
                  (() => {
                    const latestScan = historicalScans[0];
                    const keywords = latestScan?.keywords || [];
                    
                    if (!Array.isArray(keywords) || keywords.length === 0) {
                      return (
                        <div className="p-4 text-center text-gray-500">
                          <Search className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                          <p>No keywords found in latest scan</p>
                        </div>
                      );
                    }
                    
                    return keywords.slice(0, 5).map((keyword: string, index: number) => (
                      <div key={index} className="p-4 flex justify-between items-center">
                        <div>
                          <p className="font-medium">{keyword}</p>
                          <p className="text-sm text-gray-500">
                            Scan: {latestScan.scanType || 'Unknown type'}
                          </p>
                        </div>
                        <div className="text-right">
                          {latestScan.avg_rank ? (
                            <p className="font-bold">
                              Avg: {parseFloat(latestScan.avg_rank).toFixed(1)}
                            </p>
                          ) : (
                            <p className="font-bold text-gray-400">N/A</p>
                          )}
                          <p className="text-xs text-gray-500">
                            {latestScan.status || 'Unknown'}
                          </p>
                        </div>
                      </div>
                    ));
                  })()
                ) : (
                  // Display mock data
                  <>
                    <div className="p-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">coffee shop near me</p>
                        <p className="text-sm text-gray-500">Local search</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">#3</p>
                        <p className="text-xs text-muted-foreground">↑ +2</p>
                      </div>
                    </div>
                    <div className="p-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">best coffee san francisco</p>
                        <p className="text-sm text-gray-500">Competitive</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">#7</p>
                        <p className="text-xs text-muted-foreground">→ 0</p>
                      </div>
                    </div>
                    <div className="p-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">organic coffee beans</p>
                        <p className="text-sm text-gray-500">Product</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">#12</p>
                        <p className="text-xs text-muted-foreground">↓ -1</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <BarChart className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Set up Rank Tracking</h3>
            <p className="text-gray-500 mb-4">
              Track your keyword rankings and monitor your search engine performance.
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-6">
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                Daily rank updates
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                Competitor analysis
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                Local search tracking
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 mr-2 text-green-500" />
                Performance alerts
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}