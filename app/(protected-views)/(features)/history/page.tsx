"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { useHistoryLogic } from "./logic/useHistoryLogic";
import { useHistoryStore } from "./store/historyStore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MapPin, Calendar, Search, ArrowRight, Filter, Tag,
  ArrowUpDown, BarChart3, List, ChevronLeft, ChevronRight,
  Building, Share2, Download, MoreVertical,
  Copy, Plus, Trash2, ArchiveRestore, Play, Pause, RefreshCw, Sparkles, Info
} from "lucide-react";
import Link from "next/link";
import { cf } from "@/lib/cf";
import { useToast } from "@/components/hooks/use-toast";
import { exportCsv } from "@/lib/utils/export-helpers";
import { buildDuplicateUrl } from "@/lib/utils/url-helpers";
import { SubscriptionBanner } from "@/components/ui/subscription-banner";
import { formatDate, formatTime, formatDateTime } from "@/lib/utils/date-helpers";
import { PreviousScansDropdown } from "./components/PreviousScansDropdown";
import { Pagination } from "./components/Pagination";
import axios from "@/lib/axios";
import { retryScan } from "@/lib/server-actions/scans";
import type { ScanWithAvgRank } from "./store/historyStore";
import type { SmartGroup } from "./types";
import { useMemo } from "react";

const ITEMS_PER_PAGE = 20;

export default function HistoryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Check if we're in v2 mode
  const isV2Mode = searchParams.has('v2');
  
  // Use the custom hook for all logic
  const {
    scans,
    smartGroups,
    pagination,
    filters,
    isLoading,
    isPageLoading,
    isSmartGroupsLoading,
    error,
    updateFilters,
    goToPage,
    refreshCurrentPage,
    totalPages,
    currentPage,
    showingFrom,
    showingTo,
    hasScans
  } = useHistoryLogic();

  // Local UI state for modals and loading states
  const [isExporting, setIsExporting] = useState(false);
  const [archiveLoading, setArchiveLoading] = useState<Record<string, boolean>>({});
  const [pauseLoading, setPauseLoading] = useState<Record<string, boolean>>({});
  const [retryLoading, setRetryLoading] = useState<Record<string, boolean>>({});
  const [shareLoading, setShareLoading] = useState<Record<string, boolean>>({});
  const [publicShareEnabled, setPublicShareEnabled] = useState<Record<string, boolean>>({});
  const [publicShareTokens, setPublicShareTokens] = useState<Record<string, string>>({});
  const [smartGroupsSearch, setSmartGroupsSearch] = useState('');

  // Filter smart groups based on search
  const filteredSmartGroups = useMemo(() => {
    if (!smartGroupsSearch) return smartGroups;

    const searchLower = smartGroupsSearch.toLowerCase();
    return smartGroups.filter(group =>
      group.primary_business_name.toLowerCase().includes(searchLower) ||
      group.business_names.some(name => name.toLowerCase().includes(searchLower))
    );
  }, [smartGroups, smartGroupsSearch]);
  
  // Modals
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    scanId: string;
    action: 'pause' | 'resume';
    scanName: string;
    nextScanDate: string | null;
  }>({
    isOpen: false,
    scanId: '',
    action: 'pause',
    scanName: '',
    nextScanDate: null
  });

  const [retryDialog, setRetryDialog] = useState<{
    isOpen: boolean;
    scanId: string;
    scanName: string;
    createdAt: string | null;
    isOldEnough: boolean;
  }>({
    isOpen: false,
    scanId: '',
    scanName: '',
    createdAt: null,
    isOldEnough: false
  });

  const [shareNotification, setShareNotification] = useState<{
    show: boolean;
    url: string;
  }>({ show: false, url: '' });

  // Check if user is premium
  const isPremium = user?.is_premium || 
    (user?.subscription?.plan && user.subscription.plan.toLowerCase() !== 'free');
  const showBanner = !isPremium;

  // Helper functions
  const decodeBusinessName = (name: string | undefined): string => {
    if (!name) return '';
    if (!name.includes('%')) return name;
    try {
      return decodeURIComponent(name);
    } catch (error) {
      console.error('Error decoding business name:', error);
      return name;
    }
  };

  const truncateShareUrl = (url: string) => {
    if (url.length <= 50) return url;
    return url.substring(0, 30) + '...' + url.substring(url.length - 20);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setShareNotification({ show: true, url: text });
        setTimeout(() => {
          setShareNotification({ show: false, url: '' });
        }, 5000);
      })
      .catch((err) => {
        console.error("Failed to copy link:", err);
        toast({
          title: "Copy failed",
          description: "Could not copy link to clipboard",
          variant: "destructive",
        });
      });
  };

  // Action handlers
  const handleExportAll = async () => {
    const urlParams = new URLSearchParams();
    if (filters.keyword) {
      urlParams.append('keyword', filters.keyword);
    }
    urlParams.append('tab', filters.tab);

    await exportCsv(
      `/api/scans/export-all/?${urlParams.toString()}`,
      `all_scan_results.csv`,
      toast,
      setIsExporting
    );
  };

  const handleArchive = async (scan: ScanWithAvgRank) => {
    try {
      setArchiveLoading(prev => ({ ...prev, [scan.uuid]: true }));
      await axios.post(`/api/scans/${scan.uuid}/toggle_archive/`);
      toast({
        title: "Scan archived",
        description: "The scan has been moved to the archive.",
      });
      refreshCurrentPage();
    } catch (error) {
      console.error('Error archiving scan:', error);
      toast({
        title: "Error",
        description: "Failed to archive scan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setArchiveLoading(prev => ({ ...prev, [scan.uuid]: false }));
    }
  };

  const handleUnarchive = async (scan: ScanWithAvgRank) => {
    try {
      setArchiveLoading(prev => ({ ...prev, [scan.uuid]: true }));
      await axios.post(`/api/scans/${scan.uuid}/toggle_archive/`);
      toast({
        title: "Scan unarchived",
        description: "The scan has been restored from the archive.",
      });
      refreshCurrentPage();
    } catch (error) {
      console.error('Error unarchiving scan:', error);
      toast({
        title: "Error",
        description: "Failed to unarchive scan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setArchiveLoading(prev => ({ ...prev, [scan.uuid]: false }));
    }
  };

  const handlePauseToggle = async (scan: ScanWithAvgRank) => {
    try {
      setPauseLoading(prev => ({ ...prev, [scan.uuid]: true }));
      const endpoint = scan.status === 'paused'
        ? `/api/scans/${scan.uuid}/resume/`
        : `/api/scans/${scan.uuid}/pause/`;

      await axios.post(endpoint);

      toast({
        title: scan.status === 'paused' ? "Scan resumed" : "Scan paused",
        description: scan.status === 'paused'
          ? "The repeating scan has been resumed."
          : "The repeating scan has been paused.",
      });

      refreshCurrentPage();
    } catch (error) {
      console.error('Error toggling scan pause state:', error);
      toast({
        title: "Error",
        description: `Failed to ${scan.status === 'paused' ? 'resume' : 'pause'} scan. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setPauseLoading(prev => ({ ...prev, [scan.uuid]: false }));
      setConfirmDialog(prev => ({ ...prev, isOpen: false }));
    }
  };

  const togglePublicShare = async (scanId: string, enable: boolean) => {
    try {
      setShareLoading(prev => ({ ...prev, [scanId]: true }));

      const resp = await axios.post(`/api/scans/${scanId}/enable_public_share/`, {
        enable
      });

      if (enable && resp.data.public_share_token) {
        const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${resp.data.public_share_token}`;

        setPublicShareTokens(prev => ({
          ...prev,
          [scanId]: resp.data.public_share_token
        }));
        setPublicShareEnabled(prev => ({ ...prev, [scanId]: true }));
        copyToClipboard(shareUrl);
      } else if (!enable) {
        setPublicShareEnabled(prev => ({ ...prev, [scanId]: false }));
        setPublicShareTokens(prev => {
          const newTokens = { ...prev };
          delete newTokens[scanId];
          return newTokens;
        });
      }

      setShareLoading(prev => ({ ...prev, [scanId]: false }));
    } catch (err) {
      console.error("Failed toggling public share:", err);
      setShareLoading(prev => ({ ...prev, [scanId]: false }));
      toast({
        title: "Error",
        description: "Failed to toggle public sharing. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRetryScan = async () => {
    try {
      const { scanId } = retryDialog;
      setRetryLoading(prev => ({ ...prev, [scanId]: true }));
      await retryScan(scanId);

      toast({
        title: "Scan retry initiated",
        description: "The scan is being retried. Check back soon for results.",
      });

      setRetryDialog(prev => ({ ...prev, isOpen: false }));
      refreshCurrentPage();
    } catch (error) {
      console.error('Error retrying scan:', error);
      toast({
        title: "Error",
        description: "Failed to retry scan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRetryLoading(prev => ({ ...prev, [retryDialog.scanId]: false }));
    }
  };

  const isScanOlderThanOneHour = (createdAt: string): boolean => {
    const scanDate = new Date(createdAt);
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);
    return scanDate < oneHourAgo;
  };

  const openRetryConfirmation = (scan: ScanWithAvgRank) => {
    const isOldEnough = isScanOlderThanOneHour(scan.created_at);
    setRetryDialog({
      isOpen: true,
      scanId: scan.uuid,
      scanName: decodeBusinessName(scan.business?.name) || scan.business?.url || '',
      createdAt: scan.created_at,
      isOldEnough
    });
  };

  const openPauseConfirmation = (scan: ScanWithAvgRank) => {
    setConfirmDialog({
      isOpen: true,
      scanId: scan.uuid,
      action: scan.status === 'paused' ? 'resume' : 'pause',
      scanName: decodeBusinessName(scan.business?.name) || scan.business?.url || '',
      nextScanDate: scan.nextScanDate || null
    });
  };

  // Render scan list item
  const renderListItem = (scan: ScanWithAvgRank) => (
    <div key={scan.uuid} className="mb-2 relative z-0">
      <Card className="hover:shadow-md transition-shadow cursor-pointer relative z-0" onClick={() => {
        if (isV2Mode && scan.scanType === 'repeating') {
          // In v2 mode for recurring scans, pass scan_uuid parameter
          router.push(`/history/${scan.uuid}?v2=true&scan_uuid=${scan.uuid}`);
        } else if (isV2Mode) {
          // In v2 mode for one-time scans, just preserve v2 mode
          router.push(`/history/${scan.uuid}?v2=true`);
        } else {
          // Regular navigation
          router.push(`/history/${scan.uuid}`);
        }
      }}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`w-3 h-3 rounded-full ${scan.status === 'completed' ? 'bg-green-500' :
                scan.status === 'in_progress' || scan.status === 'pending' ? 'bg-amber-400' :
                  scan.status === 'failed' ? 'bg-red-500' :
                    'bg-amber-500'
                }`} />
              <div className="flex-1">
                <div className="flex flex-col-reverse justify-start items-start">
                  <p className="font-medium text-lg w-48 md:w-64">{decodeBusinessName(scan.business?.name) || scan.business?.url || ''}</p>
                </div>
                <div className="flex flex-col justify-start items-start gap-y-1 text-sm text-gray-500 mt-2">
                  <div className="flex flex-row justify-start items-center gap-x-1">
                    <div className="flex items-center mr-2">
                      <div className={`text-xs font-medium px-2 py-0.5 rounded-full ${scan.status === 'completed' ? 'bg-green-100 text-green-800' :
                        scan.status === 'in_progress' || scan.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          scan.status === 'failed' ? 'bg-red-100 text-red-800' :
                            'bg-amber-100 text-amber-800'
                        }`}>
                        {scan.status === 'completed' ? 'Completed' :
                          scan.status === 'in_progress' || scan.status === 'pending' ? 'In Progress' :
                            scan.status === 'failed' ? 'Failed' :
                              scan.status === 'paused' ? 'Paused' :
                                'In Progress'}
                      </div>
                    </div>

                    {scan.scanType === 'repeating' && (
                      <div className="flex items-center mr-2">
                        <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200 text-xs px-2 py-0.5 flex items-center gap-1">
                          <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                          </svg>
                          Recurring
                        </Badge>
                      </div>
                    )}

                    {/* {scan.scanType === 'repeating' && (
                      <div className="flex items-center mr-2">
                        <PreviousScansDropdown
                          scanId={scan.uuid}
                          currentCompletedAt={scan.completed_at}
                        />
                      </div>
                    )} */}
                  </div>

                  {scan.test_mode && (
                    <div className="flex items-center mr-4">
                      <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs px-2 py-0.5">
                        Test Mode
                      </Badge>
                    </div>
                  )}

                  {scan.scanType === 'repeating' ? (
                    <div className="flex flex-col mt-2 space-y-1">
                      {scan.completed_at && (
                        <div className="flex items-center text-xs text-gray-500">
                          <svg className="h-3 w-3 mr-1 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                          </svg>
                          <span className="text-green-600">Last run: {formatDateTime(scan.completed_at)}</span>
                        </div>
                      )}

                      {scan.nextScanDate && (
                        <div className="flex items-center text-xs text-gray-500">
                          <Calendar className="h-3 w-3 mr-1 text-blue-500" />
                          <span className="text-blue-600">Next run: {formatDateTime(scan.nextScanDate)}</span>
                        </div>
                      )}

                      <div className="flex items-center text-xs text-gray-500">
                        <Calendar className="h-3 w-3 mr-1" />
                        <span>Created: {formatDate(scan.created_at)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center mr-4">
                      <Calendar className="h-3 w-3 mr-1" />
                      <span className="text-xs">{formatDate(scan.created_at)}</span>
                      {scan.status !== 'completed' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-blue-600 ml-2 px-2 py-1"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openRetryConfirmation(scan);
                          }}
                          title="Retry scan"
                          disabled={retryLoading[scan.uuid]}
                        >
                          {retryLoading[scan.uuid] ? (
                            <div className="size-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <>
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Retry
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="absolute top-2 right-2 z-50">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      filters.tab === 'archive' ? handleUnarchive(scan) : handleArchive(scan);
                    }}
                    disabled={archiveLoading[scan.uuid]}
                  >
                    {archiveLoading[scan.uuid] ? (
                      <div className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    ) : filters.tab === 'archive' ? (
                      <ArchiveRestore className="h-4 w-4 mr-2" />
                    ) : (
                      <Trash2 className="h-4 w-4 mr-2" />
                    )}
                    {filters.tab === 'archive' ? 'Unarchive' : 'Archive'}
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link
                      href={buildDuplicateUrl({
                        url: scan.business?.url || '',
                        keywords: scan.keywords,
                        pinCount: scan.pinCount || 0,
                        radius: scan.radius || 0,
                        scanType: scan.scanType || 'one-time',
                        frequency: scan.scanType === 'repeating' ? 'weekly' : null,
                        business_location: scan.business ? {
                          lat: scan.business.latitude || 0,
                          lng: scan.business.longitude || 0,
                          name: scan.business.name || '',
                          url: scan.business.url || ''
                        } : undefined
                      })}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center"
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Duplicate
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      togglePublicShare(scan.uuid, !publicShareEnabled[scan.uuid]);
                    }}
                    disabled={shareLoading[scan.uuid]}
                  >
                    {shareLoading[scan.uuid] ? (
                      <div className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    ) : (
                      <Share2 className="h-4 w-4 mr-2" />
                    )}
                    {shareLoading[scan.uuid] ? 'Loading...' : !publicShareEnabled[scan.uuid] ? 'Share' : 'Unshare'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex flex-wrap justify-end items-center gap-3">
              <div className="w-[200px] text-right">
                <p className="text-xs text-gray-500">Search Term</p>
                <p className="text-sm font-medium">{scan.keywords.join(', ')}</p>
              </div>

              <div className="w-[80px] text-center ">
                <p className="text-xs text-gray-500">Keywords</p>
                <p className="text-sm font-medium">{scan.keywords.length}</p>
              </div>

              <div className="w-[80px] text-center">
                <p className="text-xs text-gray-500">Avg Rank</p>
                <p className="text-sm font-medium">
                  {scan.status === 'completed' ?
                    (scan.avg_rank !== undefined && scan.avg_rank !== null
                      ? Number(scan.avg_rank).toFixed(1)
                      : '-')
                    : '-'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3">
                {scan.scanType === 'repeating' && (
                  <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                    <span className="text-sm text-gray-600">
                      {pauseLoading[scan.uuid] ? (
                        <div className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : scan.status === 'paused' ? (
                        'Paused'
                      ) : (
                        'Active'
                      )}
                    </span>
                    <Switch
                      checked={scan.status !== 'paused'}
                      onCheckedChange={() => openPauseConfirmation(scan)}
                      disabled={pauseLoading[scan.uuid]}
                      aria-label={scan.status === 'paused' ? 'Resume scan' : 'Pause scan'}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <>
      {showBanner && <SubscriptionBanner message="Unlock more credits for real scans..Upgrade your plan." />}
      
      <div className="container mx-auto py-6">
        {/* Share Notification */}
        {shareNotification.show && shareNotification.url && (
          <div className="fixed top-4 right-4 z-50 w-auto max-w-md p-3 bg-white rounded-md shadow-md border border-gray-200 animate-in fade-in slide-in-from-top-5 duration-300">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">
                <div className="bg-green-100 p-2 rounded-full">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                </div>
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">Link copied to clipboard!</p>
                <a
                  href={shareNotification.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-600 hover:text-blue-800 hover:underline truncate block mt-1"
                >
                  {truncateShareUrl(shareNotification.url)}
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold mb-2">Scan History</h1>
              <p className="text-gray-600">View and analyze your past scans</p>
            </div>
            <div>
              <Link href="/scan">
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  New Scan
                </Button>
              </Link>
            </div>
          </div>

          {/* Filter and search controls */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 h-4 w-4" />
              <Input
                placeholder="Search businesses, keywords..."
                value={filters.keyword}
                onChange={(e) => updateFilters({ keyword: e.target.value })}
                className="pl-10"
              />
            </div>

            {/* Smart Groups Filter */}
            <div className="w-[220px]">
              <Select value={filters.smartGroup} onValueChange={(value) => updateFilters({ smartGroup: value })}>
                <SelectTrigger className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200 hover:from-indigo-100 hover:to-purple-100 focus:ring-2 focus:ring-indigo-400 focus:ring-opacity-30 transition-all duration-200 shadow-sm hover:shadow-md rounded-lg px-3 py-3 w-full h-10 overflow-hidden">
                  <div className="flex items-center w-full min-w-0 overflow-hidden whitespace-nowrap">
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Sparkles className="h-3 w-3 text-indigo-600" />
                      <span className="text-indigo-700 font-medium text-xs whitespace-nowrap">Groups:</span>
                    </div>
                    <div className="ml-1 flex-1 min-w-0 overflow-hidden">
                      <SelectValue placeholder="All" className="text-indigo-600 text-[10px] overflow-hidden text-ellipsis whitespace-nowrap block text-left justify-start items-start" />
                    </div>
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-white border border-indigo-100 shadow-xl rounded-xl p-1 min-w-[240px] animate-in fade-in-0 zoom-in-95 duration-200">
                  <div className="px-3 py-2 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-t-lg mb-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-3 w-3 text-indigo-500" />
                      <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wider">AI Smart Grouping</span>
                    </div>
                    <p className="text-xs text-indigo-600 mt-1">Groups your scans by business name similarity</p>
                    <p className="text-xs text-indigo-500 mt-0.5 italic">AI may occasionally miss some matches</p>

                    {/* Search input */}
                    <div className="mt-2" onMouseDown={(e) => e.stopPropagation()}>
                      <div className="relative">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-indigo-400" />
                        <Input
                          placeholder="Search groups..."
                          value={smartGroupsSearch}
                          onChange={(e) => setSmartGroupsSearch(e.target.value)}
                          className="h-7 pl-7 pr-2 text-xs bg-white border-indigo-200 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                          autoFocus
                        />
                      </div>
                    </div>
                  </div>

                  <SelectItem value="all" className="hover:bg-indigo-50 rounded-lg my-1 transition-colors cursor-pointer">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gradient-to-r from-indigo-400 to-purple-400"></div>
                      <span className="font-medium text-gray-900">All Businesses</span>
                    </div>
                  </SelectItem>

                  {isSmartGroupsLoading ? (
                    <SelectItem value="loading" disabled className="opacity-50 rounded-lg my-1">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-gray-300 animate-pulse"></div>
                        <span className="text-gray-500">Loading smart groups...</span>
                      </div>
                    </SelectItem>
                  ) : filteredSmartGroups.length > 0 ? (
                    filteredSmartGroups.map((group, index) => (
                      <SelectItem
                        key={group.group_id}
                        value={group.group_id}
                        className="hover:bg-indigo-50 rounded-lg my-1 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${index === 0 ? 'bg-gradient-to-r from-emerald-400 to-green-400' :
                              index === 1 ? 'bg-gradient-to-r from-blue-400 to-cyan-400' :
                                index === 2 ? 'bg-gradient-to-r from-purple-400 to-pink-400' :
                                  'bg-gradient-to-r from-gray-400 to-gray-500'
                              }`}></div>
                            <div>
                              <div className="font-medium text-gray-900 group-hover:text-indigo-700 transition-colors">
                                {group.primary_business_name}
                              </div>
                              <div className="text-xs text-gray-500 group-hover:text-indigo-500 text-left">
                                {group.scan_count} scan{group.scan_count !== 1 ? 's' : ''}
                                {group.avg_rank && ` • Avg rank: ${group.avg_rank}`}
                              </div>
                            </div>
                          </div>
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <ArrowRight className="h-3 w-3 text-indigo-400" />
                          </div>
                        </div>
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-groups" disabled className="opacity-50 rounded-lg my-1">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                        <span className="text-gray-500">
                          {smartGroupsSearch ? 'No groups match your search' : 'No smart groups available'}
                        </span>
                      </div>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Status toggle */}
            <div className="flex items-center bg-gray-100 rounded-full p-1">
              <Button
                variant={filters.tab === 'all' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => updateFilters({ tab: 'all' })}
                className="rounded-full transition-all duration-200"
              >
                All
              </Button>
              <Button
                variant={filters.tab === 'one-time' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => updateFilters({ tab: 'one-time' })}
                className="rounded-full transition-all duration-200"
              >
                One-time
              </Button>
              <Button
                variant={filters.tab === 'repeating' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => updateFilters({ tab: 'repeating' })}
                className="rounded-full transition-all duration-200"
              >
                Repeating
              </Button>
              <Button
                variant={filters.tab === 'archive' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => updateFilters({ tab: 'archive' })}
                className="rounded-full transition-all duration-200"
              >
                Archive
              </Button>
            </div>

            {/* Export button */}
            <div className="flex items-center gap-2">
              {isExporting ? (
                <Button disabled>
                  <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Exporting...
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportAll}
                  disabled={!hasScans}
                  title="Export All"
                  className="h-8 w-8 p-0"
                >
                  <Download className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-3"></div>
              <p className="text-gray-500">Loading scan history...</p>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <div className="text-center py-12">
            <p className="text-red-500">Error loading scan history. Please try again.</p>
            <Button className="mt-4" onClick={refreshCurrentPage}>
              Retry
            </Button>
          </div>
        )}

        {/* Scan list */}
        {!isLoading && !error && (
          <>
            {hasScans ? (
              <div className="space-y-2">
                {scans.map(scan => renderListItem(scan))}
              </div>
            ) : (
              <div className="text-center py-4 px-4 bg-gray-50 rounded-lg">
                <div className="max-w-sm mx-auto">
                  <img
                    src={cf("/images/no-scan-history.png")}
                    alt="No scan history"
                    className="mx-auto mb-4 w-32 h-32"
                  />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No Scans</h3>
                  <p className="text-gray-600 mb-8">You have no scans. Why not create one?</p>
                  <div className="flex justify-center">
                    <Link href="/scan">
                      <Button className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 px-6">
                        <Plus className="h-4 w-4" /> Create Scan
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Pagination */}
            {(pagination.totalCount > ITEMS_PER_PAGE || totalPages > 1) && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={goToPage}
                isLoading={isPageLoading}
                showingFrom={showingFrom}
                showingTo={showingTo}
                totalCount={pagination.totalCount}
              />
            )}
          </>
        )}

        {/* Confirmation Dialog */}
        <Dialog open={confirmDialog.isOpen} onOpenChange={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {confirmDialog.action === 'pause' ? 'Pause Scan' : 'Resume Scan'}
              </DialogTitle>
              <DialogDescription className="space-y-2">
                <p>
                  Are you sure you want to {confirmDialog.action === 'pause' ? 'pause' : 'resume'} the scan for {confirmDialog.scanName}?
                </p>
                {confirmDialog.action === 'pause' && (
                  <p className="text-sm text-muted-foreground">
                    The scan will stop running and won't collect new data until resumed.
                    {confirmDialog.nextScanDate && (
                      <span className="block mt-1">
                        Next scheduled scan: {formatDate(confirmDialog.nextScanDate)} at {formatTime(confirmDialog.nextScanDate)}
                      </span>
                    )}
                  </p>
                )}
                {confirmDialog.action === 'resume' && confirmDialog.nextScanDate && (
                  <p className="text-sm text-muted-foreground">
                    When resumed, the next scan will run on: {formatDate(confirmDialog.nextScanDate)} at {formatTime(confirmDialog.nextScanDate)}
                  </p>
                )}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const scan = scans.find(s => s.uuid === confirmDialog.scanId);
                  if (scan) handlePauseToggle(scan);
                }}
                variant={confirmDialog.action === 'pause' ? 'destructive' : 'default'}
              >
                {confirmDialog.action === 'pause' ? 'Pause Scan' : 'Resume Scan'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Retry Dialog */}
        <Dialog open={retryDialog.isOpen} onOpenChange={() => setRetryDialog(prev => ({ ...prev, isOpen: false }))}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Retry Scan</DialogTitle>
              <DialogDescription className="space-y-2">
                <p>
                  Are you sure you want to retry the scan for {retryDialog.scanName}?
                </p>
                {!retryDialog.isOldEnough && (
                  <p className="text-sm text-red-500">
                    This scan is less than one hour old. Please wait at least one hour before retrying.
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  This is typically used for failed scans. Retrying will attempt to run the scan again.
                </p>
                <p className="text-sm font-medium text-amber-600">
                  Warning: Retrying this scan will deduct credits from your account.
                </p>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRetryDialog(prev => ({ ...prev, isOpen: false }))}>
                Cancel
              </Button>
              <Button
                onClick={handleRetryScan}
                disabled={!retryDialog.isOldEnough || retryLoading[retryDialog.scanId]}
              >
                {retryLoading[retryDialog.scanId] ? (
                  <>
                    <span className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  "Confirm & Retry Scan"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Why Rankings Differ Info - Bottom Right, Smaller */}
      <div className="fixed bottom-4 right-4 z-50">
        <Dialog>
          <DialogTrigger asChild>
            <button 
              className="flex items-center gap-1 px-2 py-1 bg-white/90 rounded-md shadow-sm border border-gray-200 hover:bg-white transition-all duration-200 group"
              aria-label="Why rankings may differ"
            >
              <Info className="size-3 text-gray-400 group-hover:text-gray-600" />
              <span className="text-xs text-gray-500 group-hover:text-gray-700">Why rankings differ</span>
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Why Rankings May Differ</DialogTitle>
              <DialogDescription className="text-left pt-3 space-y-3">
                <p>
                  Our tool shows unbiased rankings from exact GPS points.
                </p>
                <p className="font-medium">Manual searches differ because Google:</p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Personalizes based on your history</li>
                  <li>Uses your current location</li>
                  <li>Considers past business interactions</li>
                  <li>Adjusts results in real-time</li>
                </ul>
                <p className="text-sm font-medium mt-3">
                  See how new customers find you.
                </p>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}