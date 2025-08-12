"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { VerificationBadge } from "@/app/(public)/components/VerificationBadge";
import { MapResultsWrapper } from "@/app/(public)/components/MapResultsWrapper";
import { KeywordDisplay } from "@/app/(public)/components/KeywordDisplay";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Download, MapPin } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

// Data schema for the public JSON
interface MartyPin {
  lat: number;
  lng: number;
  rank: number;
  found: boolean;
}

interface MartyBusiness {
  name: string;
  url?: string;
  address?: string;
  lat: number;
  lng: number;
  place_id?: string;
  cid?: string;
  fid?: string;
}

interface MartyKeywordEntry {
  pins: MartyPin[];
}

interface MartyScan {
  scan_uuid: string;
  scan_id: string | number;
  business: MartyBusiness;
  keywords: Record<string, MartyKeywordEntry>;
}

interface MartyDay {
  day: string; // YYYY-MM-DD
  scans: MartyScan[];
}

interface MartyData {
  user: { email: string; id: string | number };
  days: MartyDay[];
}

// Types expected by existing map components
interface BusinessLocation {
  lat: number;
  lng: number;
  name: string;
  url?: string;
}

interface PinResult {
  id?: number;
  lat: number;
  lng: number;
  rank: number | null;
  found: boolean;
  error?: string | null;
  is_center?: boolean;
}

interface KeywordResult {
  term: string;
  avg_rank: number;
  pins: PinResult[];
}

function transformScanToMapResults(scan: MartyScan): {
  businessLocation: BusinessLocation;
  keywordResults: KeywordResult[];
} {
  const businessLocation: BusinessLocation = {
    lat: scan.business.lat,
    lng: scan.business.lng,
    name: scan.business.name || "Business",
    url: scan.business.url,
  };

  const keywordResults: KeywordResult[] = Object.entries(scan.keywords || {}).map(([term, entry]) => {
    const pins: PinResult[] = (entry?.pins || []).map((p, idx) => ({
      id: idx,
      lat: p.lat,
      lng: p.lng,
      rank: p.found ? p.rank : 99,
      found: p.found,
      error: null,
      is_center: false,
    }));

    const foundRanks = pins.filter((pp) => pp.found && typeof pp.rank === "number").map((pp) => pp.rank as number);
    const avg_rank = foundRanks.length
      ? foundRanks.reduce((a, b) => a + b, 0) / foundRanks.length
      : 99;

    return { term, avg_rank, pins };
  });

  return { businessLocation, keywordResults };
}

export default function DoctorMarketingSharePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<MartyData | null>(null);

  // Controls
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedScanUuid, setSelectedScanUuid] = useState<string | null>(null);
  const [selectedKeyword, setSelectedKeyword] = useState<string | undefined>(undefined);
  // Business marker removed (keep off by default)
  const [exporting, setExporting] = useState<boolean>(false);

  // Local ref to wrap the map for export
  const mapWrapperRef = useRef<HTMLDivElement | null>(null);

  // Fetch once from public folder
  useEffect(() => {
    const url = "/data/maps_data.json";
    const load = async () => {
      try {
        const resp = await fetch(url, { cache: "no-store" });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json: MartyData = await resp.json();
        setData(json);
        // Default selections
        const firstDay = json.days?.[0]?.day || null;
        setSelectedDay(firstDay);
        const firstScan = json.days?.[0]?.scans?.[0] || null;
        setSelectedScanUuid(firstScan?.scan_uuid || null);
        const firstKeyword = firstScan ? Object.keys(firstScan.keywords || {})[0] : undefined;
        setSelectedKeyword(firstKeyword);
      } catch (e: any) {
        console.error("Failed to load maps_data.json", { url, error: e });
        setError("Failed to load share data.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Derive current day and scans
  const dayObj = useMemo(() => {
    if (!data || !selectedDay) return null;
    return data.days.find((d) => d.day === selectedDay) || null;
  }, [data, selectedDay]);

  const scans = dayObj?.scans || [];
  const scan = useMemo(() => {
    if (!scans.length) return null;
    if (!selectedScanUuid) return scans[0];
    return scans.find((s) => s.scan_uuid === selectedScanUuid) || scans[0];
  }, [scans, selectedScanUuid]);

  // Keywords for current scan
  const keywordOptions = useMemo(() => {
    if (!scan) return [] as string[];
    return Object.keys(scan.keywords || {});
  }, [scan]);

  // Debounce controls
  const debouncedSelectedKeyword = useDebounce<string | undefined>(selectedKeyword, 150);

  // Transform to map props
  const mapProps = useMemo(() => {
    if (!scan) return null;
    const { businessLocation, keywordResults } = transformScanToMapResults(scan);
    return {
      businessLocation: undefined, // business marker disabled to avoid overlaps
      keywordResults,
    };
  }, [scan]);

  // Handle export to PNG
  const handleExportPng = async () => {
    try {
      setExporting(true);
      // Find the map canvas inside our wrapper
      const canvas = mapWrapperRef.current?.querySelector(
        "canvas.mapboxgl-canvas"
      ) as HTMLCanvasElement | null;
      if (!canvas) throw new Error("Map canvas not found");
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      const businessName = scan?.business?.name?.replace(/\s+/g, "-") || "map";
      const dayStr = selectedDay || "day";
      const kw = debouncedSelectedKeyword || "all-keywords";
      a.download = `${businessName}_${dayStr}_${kw}.png`;
      a.click();
    } catch (e) {
      console.error("Failed export PNG", {
        error: e,
        selectedDay,
        selectedScanUuid,
        selectedKeyword: debouncedSelectedKeyword,
      });
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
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

  if (error || !data) {
    return (
      <>
        <VerificationBadge />
        <div className="container py-6">
          <Alert variant="destructive">
            <AlertTitle>Unable to load</AlertTitle>
            <AlertDescription>
              {error || "Something went wrong. Please try again later."}
            </AlertDescription>
          </Alert>
        </div>
      </>
    );
  }

  return (
    <>
      <VerificationBadge />
      <div className="container mx-auto py-6">
        {/* Controls */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full md:w-auto">
                <div>
                  <div className="text-xs text-gray-600 mb-1">Day</div>
                  <Select value={selectedDay || undefined} onValueChange={setSelectedDay}>
                    <SelectTrigger className="w-[220px]"><SelectValue placeholder="Select day" /></SelectTrigger>
                    <SelectContent>
                      {data.days.map((d) => (
                        <SelectItem key={d.day} value={d.day}>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-gray-500" />
                            <span>{d.day}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="text-xs text-gray-600 mb-1">Scan (Business)</div>
                  <Select
                    value={selectedScanUuid || undefined}
                    onValueChange={setSelectedScanUuid}
                  >
                    <SelectTrigger className="w-[280px]"><SelectValue placeholder="Select scan" /></SelectTrigger>
                    <SelectContent>
                      {(scans || []).map((s) => (
                        <SelectItem key={s.scan_uuid} value={s.scan_uuid}>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-gray-500" />
                            <span>{s.business?.name || s.scan_uuid}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="text-xs text-gray-600 mb-1">Keyword</div>
                  <Select
                    value={selectedKeyword || undefined}
                    onValueChange={(val) => {
                      setSelectedKeyword(val);
                    }}
                  >
                    <SelectTrigger className="w-[280px]"><SelectValue placeholder="Select keyword" /></SelectTrigger>
                    <SelectContent>
                      {keywordOptions.map((k) => (
                        <SelectItem key={k} value={k}>{k}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Business marker and Show all keywords toggles removed per request */}
                <Button onClick={handleExportPng} disabled={exporting} variant="outline">
                  <Download className="h-4 w-4 mr-2" /> {exporting ? "Exporting..." : "Export PNG"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Map area */}
        <div className="h-[calc(100vh-16rem)] w-full overflow-hidden relative rounded-2xl shadow-lg min-h-[520px]" ref={mapWrapperRef}>
          {mapProps && (
            <MapResultsWrapper
              scanDate={dayObj?.day}
              selectedKeyword={debouncedSelectedKeyword}
              businessLocation={mapProps.businessLocation}
              keywordResults={mapProps.keywordResults}
              onKeywordSelect={(kw) => {
                setSelectedKeyword(kw);
              }}
            />
          )}

          {/* Date overlay card */}
          <div className="absolute top-4 left-4 z-20 bg-white/90 backdrop-blur-sm rounded-lg shadow-md px-3 py-2 border border-gray-200">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">
                {dayObj?.day}
              </span>
            </div>
          </div>

          {/* Keyword insights card */}
          {mapProps?.keywordResults && mapProps.keywordResults.length > 0 && (
            <KeywordDisplay
              keywordResults={mapProps.keywordResults as unknown as any}
              mobileMinimizable={true}
              selectedKeyword={debouncedSelectedKeyword}
              onKeywordSelect={(kw) => {
                setSelectedKeyword(kw);
              }}
              className="top-20"
            />
          )}
          <div className="absolute inset-0 pointer-events-none rounded-2xl ring-1 ring-gray-200 shadow-inner" />
        </div>
      </div>
    </>
  );
}


