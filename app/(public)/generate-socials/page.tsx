"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { VerificationBadge } from "../components/VerificationBadge";
import { MapResultsWrapper } from "../components/MapResultsWrapper";
import { KeywordDisplay } from "../components/KeywordDisplay";
import { generateCircularGrid } from "@/app/(protected-views)/lib/gridUtils";
import axios from "@/lib/axios";
import { ApiService } from '@/lib/api/generated';
import { VideoCreateRequest } from '@/lib/api/generated/models/VideoCreateRequest';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MapLocationPicker from "./components/MapLocationPicker";
import { useSearchParams } from 'next/navigation';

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

type RankingType = "high" | "medium" | "low";

const businessNames = [
  "Mountain Coffee Roasters",
  "Sunset Grill & Bar",
  "Green Valley Pharmacy",
  "Blue Ocean Seafood",
  "Riverside Hardware Store",
  "Golden Star Bakery",
  "City Tech Repairs",
  "Evergreen Garden Center",
  "Crimson Fitness Club",
  "Silver Spoon Restaurant"
];

const searchKeywords = [
  "coffee shop",
  "restaurant",
  "pharmacy",
  "seafood",
  "hardware store",
  "bakery",
  "tech repair",
  "garden center",
  "fitness club",
  "fine dining"
];

export default function GenerateSocialsPage() {
  const searchParams = useSearchParams();
  
  // Parse URL parameters
  const urlTab = searchParams.get('tab') || 'social-post';
  const urlLat = searchParams.get('lat');
  const urlLng = searchParams.get('lng');
  const urlBusinessName = searchParams.get('businessName');
  const urlKeyword = searchParams.get('keyword');
  const urlKeywords = searchParams.get('keywords')?.split(',').filter(k => k.trim());
  const urlPinCount = searchParams.get('pinCount');
  const urlRadius = searchParams.get('radius');
  const urlRankingType = searchParams.get('rankingType') as RankingType | null;
  
  // Before/After specific parameters
  const urlBeforePinCount = searchParams.get('beforePinCount');
  const urlBeforeRadius = searchParams.get('beforeRadius');
  const urlBeforeRankingType = searchParams.get('beforeRankingType') as RankingType | null;
  const urlAfterPinCount = searchParams.get('afterPinCount');
  const urlAfterRadius = searchParams.get('afterRadius');
  const urlAfterRankingType = searchParams.get('afterRankingType') as RankingType | null;
  
  // View mode parameter
  const urlViewMode = searchParams.get('viewMode'); // 'single', 'before', 'after', 'comparison'
  
  // Generate random US-based coordinates
  const generateRandomLocation = () => {
    // Approximate US boundaries
    const minLat = 24.396308; // Southern tip of Florida
    const maxLat = 49.384358; // Northern border with Canada
    const minLng = -125.000000; // West Coast
    const maxLng = -66.934570; // East Coast
    
    const randomLat = minLat + Math.random() * (maxLat - minLat);
    const randomLng = minLng + Math.random() * (maxLng - minLng);
    
    return { lat: randomLat, lng: randomLng };
  };
  
  const randomLocation = urlLat && urlLng 
    ? { lat: parseFloat(urlLat), lng: parseFloat(urlLng) }
    : generateRandomLocation();
  const [latitude, setLatitude] = useState<number>(randomLocation.lat);
  const [longitude, setLongitude] = useState<number>(randomLocation.lng);
  
  // For custom locations
  const [useCustomLocation, setUseCustomLocation] = useState<boolean>(false);
  const [customLocation, setCustomLocation] = useState<[number, number] | null>(null);
  
  // For before/after custom locations
  const [baUseCustomLocation, setBaUseCustomLocation] = useState<boolean>(false);
  const [baCustomLocation, setBaCustomLocation] = useState<[number, number] | null>(null);
  
  const [videoDuration, setVideoDuration] = useState(6);
  const [selectedMusic, setSelectedMusic] = useState("default");
  const [exportFormat, setExportFormat] = useState("video");
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [currentlyPlayingMusic, setCurrentlyPlayingMusic] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement>(null);

  const [pinCount, setPinCount] = useState<number>(urlPinCount ? parseInt(urlPinCount) : 12);
  const [radius, setRadius] = useState<number>(urlRadius ? parseInt(urlRadius) : 5); // km
  const [rankingType, setRankingType] = useState<RankingType>(urlRankingType || "medium");

  const [scanData, setScanData] = useState<any>(null);
  const [isLoadingScanData, setIsLoadingScanData] = useState<boolean>(false);
  const [selectedKeyword, setSelectedKeyword] = useState<string | undefined>(undefined);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [availableKeywords, setAvailableKeywords] = useState<string[]>([]);

  // State for the new Before/After tab
  const [beforePinCount, setBeforePinCount] = useState<number>(urlBeforePinCount ? parseInt(urlBeforePinCount) : 12);
  const [beforeRadius, setBeforeRadius] = useState<number>(urlBeforeRadius ? parseInt(urlBeforeRadius) : 5);
  const [beforeRankingType, setBeforeRankingType] = useState<RankingType>(urlBeforeRankingType || "low");
  const [beforeScanData, setBeforeScanData] = useState<any>(null);
  const [isLoadingBeforeScanData, setIsLoadingBeforeScanData] = useState<boolean>(false);

  const [afterPinCount, setAfterPinCount] = useState<number>(urlAfterPinCount ? parseInt(urlAfterPinCount) : 12);
  const [afterRadius, setAfterRadius] = useState<number>(urlAfterRadius ? parseInt(urlAfterRadius) : 5);
  const [afterRankingType, setAfterRankingType] = useState<RankingType>(urlAfterRankingType || "high");
  const [afterScanData, setAfterScanData] = useState<any>(null);
  const [isLoadingAfterScanData, setIsLoadingAfterScanData] = useState<boolean>(false);

  const [beforeAfterKeywords, setBeforeAfterKeywords] = useState<string[]>(urlKeywords || (urlKeyword ? [urlKeyword] : ["local seo"])); // Shared keywords for simplicity
  const [selectedBeforeAfterKeyword, setSelectedBeforeAfterKeyword] = useState<string>(urlKeyword || urlKeywords?.[0] || "local seo");

  const generateRandomScan = async (
    config: {
      pinCount: number;
      radius: number;
      rankingType: RankingType;
      lat: number;
      lng: number;
      keywords: string[];
      businessName?: string; // Optional: Reuse business name
    },
    isBeforeAfterTab: boolean = false // Flag to indicate which scan to generate
  ): Promise<any> => {
    const businessName = config.businessName || urlBusinessName || businessNames[Math.floor(Math.random() * businessNames.length)];
    const keywords = config.keywords.length > 0 ? config.keywords : [searchKeywords[Math.floor(Math.random() * searchKeywords.length)]];

    console.log(`Generating ${isBeforeAfterTab ? ('Before/After') : 'Social Post'} scan with keywords:`, keywords);

    let apiCallTimeout: NodeJS.Timeout | null = null;
    
    let coordinates: number[][];
    try {
      const timeoutPromise = new Promise<any>((_, reject) => {
        apiCallTimeout = setTimeout(() => {
          reject(new Error('API call timed out'));
        }, 5000);
      });
      
      const response = await Promise.race([
        axios.post("/api/scans/preview_pins/", {
          pin_count: config.pinCount,
          latitude: config.lat,
          longitude: config.lng,
          radius: config.radius,
        }),
        timeoutPromise
      ]);
      
      if (apiCallTimeout) clearTimeout(apiCallTimeout);
      
      coordinates = response.data?.pins?.map((pin: any) => [pin.latitude, pin.longitude]) ?? generateCircularGrid(config.lat, config.lng, config.radius, config.pinCount - 1);
    } catch (error) {
      if (apiCallTimeout) clearTimeout(apiCallTimeout);
      
      console.error("Error fetching preview pins:", error);
      coordinates = generateCircularGrid(config.lat, config.lng, config.radius, config.pinCount - 1);
    }

    const keyword_results = keywords.map(keyword => {
      const pins = coordinates.map((coord, index) => {
        let rank;
        if (config.rankingType === "high") {
          rank = Math.floor(Math.random() * 5) + 1; // 1-5, biased towards low numbers
           if (rank > 3 && Math.random() < 0.7) rank = Math.floor(Math.random() * 3) + 1;
        } else if (config.rankingType === "medium") {
          rank = Math.floor(Math.random() * 15) + 1; // 1-15, biased towards middle
           if ((rank <= 3 || rank > 10) && Math.random() < 0.7) rank = Math.floor(Math.random() * 7) + 4; // 4-10
        } else { // low
          rank = Math.floor(Math.random() * 20) + 1; // 1-20, biased towards high numbers
           if (rank <= 10 && Math.random() < 0.7) rank = Math.floor(Math.random() * 10) + 11; // 11-20
        }
        return { lat: coord[0], lng: coord[1], rank, found: true, is_center: index === 0 };
      });
      const avg_rank = pins.reduce((sum, pin) => sum + pin.rank, 0) / pins.length;
      return { term: keyword.trim(), avg_rank, pins };
    });

    const data = {
      business_location: { lat: config.lat, lng: config.lng, name: businessName },
      keyword_results,
      completed_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    return data;
  };

  const handleGenerateSocialPostScan = async (preserveLocation = false) => {
     setIsLoadingScanData(true);
     setScanData(null);
     
     const currentScanData = scanData; // Capture current data
     
     let locationToUse;
     if (useCustomLocation && customLocation) {
       locationToUse = { lat: customLocation[1], lng: customLocation[0] };
     } else {
       locationToUse = generateRandomLocation();
     }
     
     const config = {
       pinCount: pinCount,
       radius: radius,
       rankingType: rankingType,
       lat: locationToUse.lat,
       lng: locationToUse.lng,
       keywords: selectedKeywords.length > 0 ? selectedKeywords : availableKeywords,
       businessName: undefined // Always generate a new business name
     };
     
     try {
       const generatedData = await generateRandomScan(config, false);
       setScanData(generatedData);
       
       // Always update the location
       setLatitude(config.lat);
       setLongitude(config.lng);
       setAvailableKeywords(generatedData.keyword_results.map((kr: any) => kr.term));
       
       if (!selectedKeyword || !selectedKeywords.includes(selectedKeyword)) {
         const firstKeyword = generatedData.keyword_results[0]?.term;
         if (firstKeyword) {
           setSelectedKeyword(firstKeyword);
           if (!selectedKeywords.includes(firstKeyword)) {
             setSelectedKeywords(prev => [...prev, firstKeyword]);
           }
         }
       }
     } catch (error) {
       console.error("Error generating scan data:", error);
       if (currentScanData) {
         setScanData(currentScanData);
       } else {
         const fallbackData = {
           business_location: { lat: config.lat, lng: config.lng, name: config.businessName || "Business" },
           keyword_results: config.keywords.map(keyword => ({
             term: keyword,
             pins: []
           })),
           completed_at: new Date().toISOString(),
           created_at: new Date().toISOString()
         };
         setScanData(fallbackData);
       }
     } finally {
       setIsLoadingScanData(false);
     }
   };

  const handleGenerateBeforeAfterScan = async (type: 'before' | 'after') => {
    const isBefore = type === 'before';
    
    if (isBefore) {
      setIsLoadingBeforeScanData(true);
      setBeforeScanData(null);
    } else {
      setIsLoadingAfterScanData(true);
      setAfterScanData(null);
    }
    
    const currentData = isBefore ? beforeScanData : afterScanData;
    
    let locationToUse;
    if (baUseCustomLocation && baCustomLocation) {
      locationToUse = { lat: baCustomLocation[1], lng: baCustomLocation[0] };
    } else {
      locationToUse = generateRandomLocation();
    }
    
    const config = {
      pinCount: isBefore ? beforePinCount : afterPinCount,
      radius: isBefore ? beforeRadius : afterRadius,
      rankingType: isBefore ? beforeRankingType : afterRankingType,
      lat: locationToUse.lat, 
      lng: locationToUse.lng,
      keywords: beforeAfterKeywords,
      businessName: undefined // Always generate a new business name
    };
    
    try {
      const generatedData = await generateRandomScan(config, true);
      
      if (isBefore) {
        setBeforeScanData(generatedData);
      } else {
        setAfterScanData(generatedData);
      }
      
      // Always update the shared location
      setLatitude(config.lat);
      setLongitude(config.lng);
      
      // Ensure the selected keyword exists in the generated data
      if (!beforeAfterKeywords.includes(selectedBeforeAfterKeyword)) {
        setSelectedBeforeAfterKeyword(beforeAfterKeywords[0] || "");
      }
    } catch (error) {
      console.error(`Error generating ${type} scan data:`, error);
      
      if (currentData) {
        if (isBefore) {
          setBeforeScanData(currentData);
        } else {
          setAfterScanData(currentData);
        }
      } else {
        const fallbackData = {
          business_location: { lat: config.lat, lng: config.lng, name: config.businessName || "Business" },
          keyword_results: config.keywords.map(keyword => ({
            term: keyword,
            pins: []
          })),
          completed_at: new Date().toISOString(),
          created_at: new Date().toISOString()
        };
        
        if (isBefore) {
          setBeforeScanData(fallbackData);
        } else {
          setAfterScanData(fallbackData);
        }
      }
    } finally {
      if (isBefore) {
        setIsLoadingBeforeScanData(false);
      } else {
        setIsLoadingAfterScanData(false);
      }
    }
  };

  // Modified useEffect to initialize all scans
  useEffect(() => {
    const initializeData = async () => {
      // Use URL keywords if provided, otherwise default
      const initialKeywords = urlKeywords || (urlKeyword ? [urlKeyword] : ["local seo agency"]);
      
      // Initial social post scan
      const initialSocialConfig = { pinCount, radius, rankingType, lat: latitude, lng: longitude, keywords: initialKeywords };
      const initialSocialData = await generateRandomScan(initialSocialConfig);
      setScanData(initialSocialData);
      setAvailableKeywords(initialSocialData.keyword_results.map((kr: any) => kr.term));
      setSelectedKeyword(urlKeyword || initialSocialData.keyword_results[0]?.term);
      setSelectedKeywords(initialKeywords);


      // Initial Before scan
      const initialBeforeConfig = {
          pinCount: beforePinCount,
          radius: beforeRadius,
          rankingType: beforeRankingType,
          lat: latitude,
          lng: longitude,
          keywords: beforeAfterKeywords,
          businessName: urlBusinessName || initialSocialData?.business_location?.name // Use name from first scan
      };
      const initialBeforeData = await generateRandomScan(initialBeforeConfig);
      setBeforeScanData(initialBeforeData);

      // Initial After scan
      const initialAfterConfig = {
          pinCount: afterPinCount,
          radius: afterRadius,
          rankingType: afterRankingType,
          lat: latitude,
          lng: longitude,
          keywords: beforeAfterKeywords,
          businessName: urlBusinessName || initialSocialData?.business_location?.name // Use name from first scan
      };
      const initialAfterData = await generateRandomScan(initialAfterConfig);
      setAfterScanData(initialAfterData);

       // Set the keyword for the before/after tab
       setSelectedBeforeAfterKeyword(beforeAfterKeywords[0] || "");
    };
    initializeData();
    // Explicitly disable exhaustive-deps for this effect as we only want it to run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleKeyword = (keyword: string) => {
    setSelectedKeywords(prev => {
      const newKeywords = prev.includes(keyword)
        ? prev.filter(k => k !== keyword)
        : [...prev, keyword];
      
      console.log("Toggling keyword:", keyword);
      console.log("New selected keywords:", newKeywords);
      
      if (!prev.includes(keyword)) {
        setSelectedKeyword(keyword);
      } else if (selectedKeyword === keyword && newKeywords.length > 0) {
        setSelectedKeyword(newKeywords[0]);
      }
      
      return newKeywords;
    });
    
    setTimeout(() => {
      const keywordWasAdded = !selectedKeywords.includes(keyword);
      if (keywordWasAdded) {
        // Regenerate scan preserving location, the new keyword is already set as selectedKeyword
        handleGenerateSocialPostScan(true);
      } else {
        // Regenerate scan preserving location, selectedKeyword might have changed
        handleGenerateSocialPostScan(true);
      }
    }, 300);
  };

  const handleAddKeyword = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      const newKeyword = event.currentTarget.value.trim();
      if (newKeyword && !availableKeywords.includes(newKeyword)) {
        const updatedKeywords = [...availableKeywords, newKeyword];
        setAvailableKeywords(updatedKeywords);
        setSelectedKeywords(prev => [...prev, newKeyword]); // Automatically select the new keyword
        setSelectedKeyword(newKeyword); // Set as active keyword
        event.currentTarget.value = ''; // Clear input
        
        setTimeout(() => {
          // Regenerate scan data with the new keyword included and selected
          handleGenerateSocialPostScan(true); // Use true to preserve location
        }, 300);
      } else if (newKeyword && availableKeywords.includes(newKeyword) && !selectedKeywords.includes(newKeyword)) {
         // If keyword exists but isn't selected, select it and make it active
         setSelectedKeywords(prev => [...prev, newKeyword]);
         setSelectedKeyword(newKeyword);
         event.currentTarget.value = ''; // Clear input
         
         setTimeout(() => {
           handleGenerateSocialPostScan(true); // Regenerate scan for this keyword
         }, 300);
       }
    }
  };

  const musicOptions = [
    { name: 'default', label: 'Default', file: 'default.mp3' },
    { name: 'cinematic-epic', label: 'Cinematic Epic', file: 'cinematic-epic.mp3' },
    { name: 'emotional-chill', label: 'Emotional Chill', file: 'emotional-chill.mp3' },
    { name: 'lovely', label: 'Lovely', file: 'lovely.mp3' },
    { name: 'none', label: 'No Music', file: '' },
  ];

  const playMusicSample = (musicType: string) => {
    const audioPlayer = audioPlayerRef.current;
    if (!audioPlayer) return;

    const music = musicOptions.find((m) => m.name === musicType);
    if (!music || !music.file) return;

    if (currentlyPlayingMusic === musicType) {
      audioPlayer.pause();
      audioPlayer.currentTime = 0;
      setCurrentlyPlayingMusic(null);
      return;
    }

    audioPlayer.pause();
    audioPlayer.currentTime = 0;

    audioPlayer.src = `/audio_samples/bg-music/${music.file}`;
    audioPlayer.play()
      .then(() => {
        setCurrentlyPlayingMusic(musicType);
        audioPlayer.onended = () => {
          setCurrentlyPlayingMusic(null);
        };
      })
      .catch((err) => console.error("Error playing music sample:", err));
  };

  const handleGenerateVideo = async () => {
    if (!beforeScanData || !afterScanData || !selectedBeforeAfterKeyword) {
      alert("Please generate both before and after scans first.");
      return;
    }

    setIsGeneratingVideo(true);

    try {
      const beforeKeywordData = beforeScanData.keyword_results?.find(
        (kr: any) => kr.term === selectedBeforeAfterKeyword
      );
      const afterKeywordData = afterScanData.keyword_results?.find(
        (kr: any) => kr.term === selectedBeforeAfterKeyword
      );

      const businessName = beforeScanData.business_location?.name || "Business";
      const location = beforeScanData.business_location?.address || "Location";
      
      const beforeAvgRank = beforeKeywordData?.pins?.reduce((sum: number, pin: any) => sum + (pin.rank || 0), 0) / (beforeKeywordData?.pins?.length || 1);
      const afterAvgRank = afterKeywordData?.pins?.reduce((sum: number, pin: any) => sum + (pin.rank || 0), 0) / (afterKeywordData?.pins?.length || 1);

      const videoPrompt = `Business ranking improvement showcase for ${businessName} in ${location} for keyword "${selectedBeforeAfterKeyword}". Show before and after comparison with average ranking improvement from ${beforeAvgRank?.toFixed(1)} to ${afterAvgRank?.toFixed(1)}. Create a professional before/after video highlighting the local search ranking improvements.`;

      const requestBody: VideoCreateRequest = {
        title: `${businessName} - ${selectedBeforeAfterKeyword} Ranking Improvement`,
        description: `Before/after ranking comparison for ${selectedBeforeAfterKeyword}`,
        prompt: videoPrompt,
        style: "professional",
        duration: videoDuration,
        resolution: "1080p",
        is_default: false,
      };

      const response = await ApiService.apiVideoVideosCreate(requestBody);
      
      alert(`Video generation started! Video ID: ${response.title}`);
      
    } catch (error) {
      console.error("Error generating video:", error);
      alert("Failed to generate video. Please try again.");
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const RankingTypeSelector: React.FC<{ value: RankingType; onChange: (value: RankingType) => void }> = ({ value, onChange }) => (
    <Select value={value} onValueChange={(val: RankingType) => onChange(val)}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Select Ranking Type" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="high">High Rankings</SelectItem>
        <SelectItem value="medium">Medium Rankings</SelectItem>
        <SelectItem value="low">Low Rankings</SelectItem>
      </SelectContent>
    </Select>
  );

  const currentKeywordData = scanData?.keyword_results?.find(
    (kr: any) => kr.term === selectedKeyword
  );

   const currentBeforeKeywordData = beforeScanData?.keyword_results?.find(
     (kr: any) => kr.term === selectedBeforeAfterKeyword
   );
   const currentAfterKeywordData = afterScanData?.keyword_results?.find(
     (kr: any) => kr.term === selectedBeforeAfterKeyword
   );

  return (
    <>
      <style jsx global>{customStyles}</style>
      <div className="container mx-auto p-4 md:p-8">
        <Tabs defaultValue={urlTab} className="w-full">
          {/* Hide tabs if viewMode is specified */}
          {!urlViewMode && (
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="social-post">Generate Social Post</TabsTrigger>
              <TabsTrigger value="before-after">Before/After Image</TabsTrigger>
              <TabsTrigger value="generate-video">Generate Video</TabsTrigger>
            </TabsList>
          )}

          {/* Tab 1: Generate Social Post */}
          <TabsContent value="social-post">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Controls Column - Hide if viewMode is specified */}
              {!urlViewMode && (
                <div className="md:col-span-1 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Scan Simulation Controls</CardTitle>
                    <CardDescription>Adjust parameters to simulate different scan results.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="pinCount">Number of Pins ({pinCount})</Label>
                      <Slider
                        id="pinCount"
                        min={5}
                        max={50}
                        step={1}
                        value={[pinCount]}
                        onValueChange={(value) => setPinCount(value[0])}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="radius">Radius (km) ({radius})</Label>
                      <Slider
                        id="radius"
                        min={1}
                        max={20}
                        step={1}
                        value={[radius]}
                        onValueChange={(value) => setRadius(value[0])}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Simulated Ranking Quality</Label>
                      <RankingTypeSelector value={rankingType} onChange={setRankingType} />
                    </div>
                    
                    <div className="space-y-2 pt-2 border-t">
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="useCustomLocation" 
                          checked={useCustomLocation} 
                          onCheckedChange={(checked) => setUseCustomLocation(checked === true)}
                        />
                        <Label htmlFor="useCustomLocation">Use Custom Location</Label>
                      </div>
                      
                      {useCustomLocation && (
                        <MapLocationPicker
                          initialCoordinates={customLocation}
                          onLocationChange={(coordinates) => setCustomLocation(coordinates)}
                          className="mt-2"
                        />
                      )}
                    </div>
                    
                    <Button onClick={() => handleGenerateSocialPostScan(false)} className="w-full">
                      Generate New Scan
                    </Button>
                    <Button onClick={() => handleGenerateSocialPostScan(true)} variant="outline" className="w-full">
                      Regenerate Current Area
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                   <CardHeader>
                     <CardTitle>Keywords</CardTitle>
                     <CardDescription>Manage keywords for the simulation.</CardDescription>
                   </CardHeader>
                   <CardContent className="space-y-4">
                      <Input
                         placeholder="Add keyword and press Enter"
                         onKeyDown={handleAddKeyword}
                      />
                       <Label>Selected Keywords:</Label>
                       <ScrollArea className="h-32 border rounded-md p-2">
                         <div className="space-y-2">
                           {availableKeywords.map((keyword) => (
                             <div key={keyword} className="flex items-center space-x-2">
                               <Checkbox
                                 id={`keyword-${keyword}`}
                                 checked={selectedKeywords.includes(keyword)}
                                 onCheckedChange={() => {
                                   toggleKeyword(keyword);
                                   // Regenerate scan when toggling keywords
                                   if (!selectedKeywords.includes(keyword)) {
                                     setSelectedKeyword(keyword);
                                   }
                                   handleGenerateSocialPostScan(true);
                                 }}
                               />
                               <Label
                                 htmlFor={`keyword-${keyword}`}
                               >
                                 {keyword}
                               </Label>
                             </div>
                           ))}
                         </div>
                       </ScrollArea>
                   </CardContent>
                 </Card>
                </div>
              )}

              {/* Map and Info Column - Full width if viewMode is specified */}
              <div className={urlViewMode ? "col-span-full space-y-6" : "md:col-span-3 space-y-6"}>
                 <Card>
                   {!urlViewMode && (
                     <CardHeader>
                        <CardTitle>Simulated Scan Result</CardTitle>
                        {scanData?.business_location?.name && (
                           <CardDescription>
                              Showing results for: <span className="font-semibold">{scanData.business_location.name}</span>
                           </CardDescription>
                        )}
                     </CardHeader>
                   )}
                   <CardContent>
                    <div className="flex flex-col items-center space-y-4">
                      <VerificationBadge />
                      {isLoadingScanData ? (
                         <div className="w-full h-[600px] flex items-center justify-center bg-gray-100 rounded-md">
                             <p>Generating scan data...</p>
                         </div>
                      ) : scanData && selectedKeyword && currentKeywordData ? (
                        <div className="w-full overflow-hidden relative rounded-lg shadow-md" style={{ height: "600px" }}>
                          <MapResultsWrapper
                            scanDate={scanData.completed_at}
                            selectedKeyword={selectedKeyword}
                            businessLocation={scanData.business_location}
                            keywordResults={[currentKeywordData]}
                          />
                          {/* Position KeywordDisplay inside the map container */}
                          {selectedKeyword && scanData && currentKeywordData && (
                            <KeywordDisplay
                              keywordResults={[currentKeywordData]}
                              selectedKeyword={selectedKeyword}
                            />
                          )}
                        </div>
                      ) : (
                         <div className="w-full h-[600px] flex items-center justify-center bg-gray-100 rounded-md">
                             <p>No scan data available. Try adding keywords or generating a new scan.</p>
                         </div>
                      )}
                    </div>
                   </CardContent>
                 </Card>
              </div>
            </div>
          </TabsContent>

          {/* Tab 2: Before/After Image */}
          <TabsContent value="before-after">
             <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                 {/* Controls Column - Hide if viewMode is specified */}
                 {!urlViewMode && (
                   <div className="lg:col-span-1 space-y-6">
                     {/* Before Controls */}
                     <Card>
                         <CardHeader>
                             <CardTitle>"Before" Scan Controls</CardTitle>
                         </CardHeader>
                         <CardContent className="space-y-4">
                             <div className="space-y-2">
                                 <Label>Simulated Ranking Quality</Label>
                                 <RankingTypeSelector value={beforeRankingType} onChange={setBeforeRankingType} />
                             </div>
                             <div className="space-y-2">
                                 <Label htmlFor="beforePinCount">Number of Pins ({beforePinCount})</Label>
                                 <Slider id="beforePinCount" min={5} max={50} step={1} value={[beforePinCount]} onValueChange={(v) => setBeforePinCount(v[0])} />
                             </div>
                             <div className="space-y-2">
                                 <Label htmlFor="beforeRadius">Radius (km) ({beforeRadius})</Label>
                                 <Slider id="beforeRadius" min={1} max={20} step={1} value={[beforeRadius]} onValueChange={(v) => setBeforeRadius(v[0])} />
                             </div>
                             <Button onClick={() => handleGenerateBeforeAfterScan('before')} className="w-full">Generate "Before" Scan</Button>
                         </CardContent>
                     </Card>
                     {/* After Controls */}
                     <Card>
                         <CardHeader>
                             <CardTitle>"After" Scan Controls</CardTitle>
                         </CardHeader>
                         <CardContent className="space-y-4">
                              <div className="space-y-2">
                                 <Label>Simulated Ranking Quality</Label>
                                 <RankingTypeSelector value={afterRankingType} onChange={setAfterRankingType} />
                             </div>
                             <div className="space-y-2">
                                 <Label htmlFor="afterPinCount">Number of Pins ({afterPinCount})</Label>
                                 <Slider id="afterPinCount" min={5} max={50} step={1} value={[afterPinCount]} onValueChange={(v) => setAfterPinCount(v[0])} />
                             </div>
                             <div className="space-y-2">
                                 <Label htmlFor="afterRadius">Radius (km) ({afterRadius})</Label>
                                 <Slider id="afterRadius" min={1} max={20} step={1} value={[afterRadius]} onValueChange={(v) => setAfterRadius(v[0])} />
                             </div>
                             <Button onClick={() => handleGenerateBeforeAfterScan('after')} className="w-full">Generate "After" Scan</Button>
                         </CardContent>
                     </Card>
                     {/* Shared Settings */}
                     <Card>
                         <CardHeader>
                             <CardTitle>Shared Settings</CardTitle>
                             <CardDescription>Location and keywords are shared between Before & After.</CardDescription>
                         </CardHeader>
                         <CardContent className="space-y-4">
                             <div>
                                 <Label>Keyword</Label>
                                 <Select value={selectedBeforeAfterKeyword} onValueChange={setSelectedBeforeAfterKeyword}>
                                     <SelectTrigger>
                                         <SelectValue placeholder="Select Keyword" />
                                     </SelectTrigger>
                                     <SelectContent>
                                         {beforeAfterKeywords.map(kw => (
                                             <SelectItem key={kw} value={kw}>{kw}</SelectItem>
                                         ))}
                                     </SelectContent>
                                 </Select>
                             </div>
                             
                             <div>
                                 <Label htmlFor="custom-keyword">Add Custom Keyword</Label>
                                 <Input 
                                     id="custom-keyword" 
                                     placeholder="Type and press Enter" 
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            const newKeyword = e.currentTarget.value.trim();
                                            if (newKeyword && !beforeAfterKeywords.includes(newKeyword)) {
                                                setBeforeAfterKeywords(prev => [...prev, newKeyword]);
                                                setSelectedBeforeAfterKeyword(newKeyword);
                                                e.currentTarget.value = '';
                                                
                                                setTimeout(() => {
                                                    handleGenerateBeforeAfterScan('before');
                                                    handleGenerateBeforeAfterScan('after');
                                                }, 300);
                                            }
                                        }
                                    }}
                                 />
                             </div>
                             
                             <div className="space-y-2 pt-2 border-t">
                               <div className="flex items-center space-x-2">
                                 <Checkbox 
                                   id="baUseCustomLocation" 
                                   checked={baUseCustomLocation} 
                                   onCheckedChange={(checked) => setBaUseCustomLocation(checked === true)}
                                 />
                                 <Label htmlFor="baUseCustomLocation">Use Custom Location</Label>
                               </div>
                               
                               {baUseCustomLocation && (
                                 <MapLocationPicker
                                   initialCoordinates={baCustomLocation}
                                   onLocationChange={(coordinates) => setBaCustomLocation(coordinates)}
                                   className="mt-2"
                                 />
                               )}
                             </div>
                             
                             <p className="text-xs text-muted-foreground">Location will be used for both before and after scans.</p>
                         </CardContent>
                     </Card>
                   </div>
                 )}

                 {/* Before/After Maps Column - Full width if viewMode is specified */}
                 <div className={urlViewMode ? "col-span-full space-y-6" : "lg:col-span-3 space-y-6"}>
                     <div className={urlViewMode === 'comparison' || !urlViewMode ? "grid grid-cols-1 md:grid-cols-2 gap-6" : ""}>
                         {/* Before Map - Show only if viewMode is not 'after' */}
                         {(urlViewMode !== 'after') && (
                           <Card>
                            {!urlViewMode && (
                              <CardHeader>
                                  <CardTitle>Before</CardTitle>
                                  {beforeScanData?.business_location?.name && (
                                      <CardDescription>
                                          {beforeScanData.business_location.name} - {selectedBeforeAfterKeyword}
                                      </CardDescription>
                                  )}
                              </CardHeader>
                            )}
                            <CardContent>
                                 {isLoadingBeforeScanData ? (
                                     <div className="w-full h-[500px] flex items-center justify-center bg-gray-100 rounded-md">
                                         <p>Generating scan data...</p>
                                     </div>
                                 ) : beforeScanData && currentBeforeKeywordData ? (
                                     <div className="w-full overflow-hidden relative rounded-lg shadow-md" style={{ height: "500px" }}>
                                       <MapResultsWrapper
                                           scanDate={beforeScanData.completed_at}
                                           selectedKeyword={selectedBeforeAfterKeyword}
                                           businessLocation={beforeScanData.business_location}
                                           keywordResults={[currentBeforeKeywordData]}
                                       />
                                       {/* Position KeywordDisplay inside the map container */}
                                       {selectedBeforeAfterKeyword && beforeScanData && currentBeforeKeywordData && (
                                          <KeywordDisplay
                                               keywordResults={[currentBeforeKeywordData]}
                                               selectedKeyword={selectedBeforeAfterKeyword}
                                          />
                                       )}
                                     </div>
                                 ) : (
                                     <div className="w-full h-[500px] flex items-center justify-center bg-gray-100 rounded-md">
                                         <p>No scan data available. Try adding keywords or generating a new scan.</p>
                                     </div>
                                 )}
                            </CardContent>
                           </Card>
                         )}
                         {/* After Map - Show only if viewMode is not 'before' */}
                         {(urlViewMode !== 'before') && (
                           <Card>
                             {!urlViewMode && (
                               <CardHeader>
                                   <CardTitle>After</CardTitle>
                                   {afterScanData?.business_location?.name && (
                                       <CardDescription>
                                           {afterScanData.business_location.name} - {selectedBeforeAfterKeyword}
                                       </CardDescription>
                                   )}
                               </CardHeader>
                             )}
                             <CardContent>
                                {isLoadingAfterScanData ? (
                                     <div className="w-full h-[500px] flex items-center justify-center bg-gray-100 rounded-md">
                                         <p>Generating scan data...</p>
                                     </div>
                                ) : afterScanData && currentAfterKeywordData ? (
                                    <div className="w-full overflow-hidden relative rounded-lg shadow-md" style={{ height: "500px" }}>
                                      <MapResultsWrapper
                                          scanDate={afterScanData.completed_at}
                                          selectedKeyword={selectedBeforeAfterKeyword}
                                          businessLocation={afterScanData.business_location}
                                          keywordResults={[currentAfterKeywordData]}
                                      />
                                      {/* Position KeywordDisplay inside the map container */}
                                      {selectedBeforeAfterKeyword && afterScanData && currentAfterKeywordData && (
                                         <KeywordDisplay
                                             keywordResults={[currentAfterKeywordData]}
                                             selectedKeyword={selectedBeforeAfterKeyword}
                                         />
                                      )}
                                    </div>
                                ) : (
                                     <div className="w-full h-[500px] flex items-center justify-center bg-gray-100 rounded-md">
                                         <p>No scan data available. Try adding keywords or generating a new scan.</p>
                                     </div>
                                )}
                             </CardContent>
                           </Card>
                         )}
                     </div>
                      {/* Generate Image Button - Hide if viewMode is specified */}
                      {!urlViewMode && (
                        <Card>
                          <CardHeader>
                              <CardTitle>Generate Comparison Image</CardTitle>
                              <CardDescription>Create a side-by-side image of the maps above.</CardDescription>
                          </CardHeader>
                          <CardContent className="text-center">
                              {/* Placeholder for actual image generation */}
                              <Button disabled>Generate Image (Coming Soon)</Button>
                              <p className="text-xs text-muted-foreground mt-2">This feature will capture both maps.</p>
                          </CardContent>
                        </Card>
                      )}
                 </div>
             </div>
          </TabsContent>

          {/* Tab 3: Generate Video */}
          <TabsContent value="generate-video">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Controls Column */}
              <div className="lg:col-span-1 space-y-6">
                {/* Video Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Video Settings</CardTitle>
                    <CardDescription>Configure your video generation options.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="videoDuration">Duration (seconds) ({videoDuration})</Label>
                      <Slider
                        id="videoDuration"
                        min={3}
                        max={15}
                        step={1}
                        value={[videoDuration]}
                        onValueChange={(value) => setVideoDuration(value[0])}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Export Format</Label>
                      <Select value={exportFormat} onValueChange={setExportFormat}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select format" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="video">Video (MP4)</SelectItem>
                          <SelectItem value="gif">GIF</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Music Selection */}
                <Card>
                  <CardHeader>
                    <CardTitle>Background Music</CardTitle>
                    <CardDescription>Choose background music for your video.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Music Track</Label>
                      <Select value={selectedMusic} onValueChange={setSelectedMusic}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select music" />
                        </SelectTrigger>
                        <SelectContent>
                          {musicOptions.map((music) => (
                            <SelectItem key={music.name} value={music.name}>
                              {music.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {selectedMusic !== 'none' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => playMusicSample(selectedMusic)}
                        className="w-full"
                      >
                        {currentlyPlayingMusic === selectedMusic ? "Stop Preview" : "Preview Music"}
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* Shared Settings Reference */}
                <Card>
                  <CardHeader>
                    <CardTitle>Video Content</CardTitle>
                    <CardDescription>Uses the same location and keyword from Before & After tab.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selectedBeforeAfterKeyword && (
                      <div>
                        <Label>Current Keyword</Label>
                        <p className="text-sm font-medium">{selectedBeforeAfterKeyword}</p>
                      </div>
                    )}
                    
                    {beforeScanData?.business_location?.name && (
                      <div>
                        <Label>Business Location</Label>
                        <p className="text-sm font-medium">{beforeScanData.business_location.name}</p>
                      </div>
                    )}
                    
                    <p className="text-xs text-muted-foreground">
                      Generate before and after scans in the "Before/After Image" tab first.
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Video Preview and Generation Column */}
              <div className="lg:col-span-3 space-y-6">
                {/* Video Generation */}
                <Card>
                  <CardHeader>
                    <CardTitle>Generate Video</CardTitle>
                    <CardDescription>
                      Create a {videoDuration}-second video showcasing the before/after ranking improvements.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      {beforeScanData && afterScanData && selectedBeforeAfterKeyword ? (
                        <div className="space-y-4">
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <h4 className="font-medium mb-2">Video Preview</h4>
                            <p className="text-sm text-gray-600">
                              Business: {beforeScanData.business_location?.name || "Unknown"}
                            </p>
                            <p className="text-sm text-gray-600">
                              Keyword: {selectedBeforeAfterKeyword}
                            </p>
                            <p className="text-sm text-gray-600">
                              Duration: {videoDuration} seconds
                            </p>
                            <p className="text-sm text-gray-600">
                              Music: {musicOptions.find(m => m.name === selectedMusic)?.label}
                            </p>
                            <p className="text-sm text-gray-600">
                              Format: {exportFormat.toUpperCase()}
                            </p>
                          </div>
                          
                          <Button 
                            onClick={handleGenerateVideo}
                            disabled={isGeneratingVideo}
                            className="w-full"
                            size="lg"
                          >
                            {isGeneratingVideo ? "Generating Video..." : "Generate Video"}
                          </Button>
                        </div>
                      ) : (
                        <div className="p-8 text-center">
                          <p className="text-gray-500 mb-4">
                            Please generate both before and after scans in the "Before/After Image" tab first.
                          </p>
                          <Button variant="outline" disabled>
                            Generate Video
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Video Instructions */}
                <Card>
                  <CardHeader>
                    <CardTitle>How it Works</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-start space-x-2">
                        <span className="font-medium text-blue-600">1.</span>
                        <span>Generate before and after scans in the "Before/After Image" tab</span>
                      </div>
                      <div className="flex items-start space-x-2">
                        <span className="font-medium text-blue-600">2.</span>
                        <span>Configure video settings (duration, music, format)</span>
                      </div>
                      <div className="flex items-start space-x-2">
                        <span className="font-medium text-blue-600">3.</span>
                        <span>Click "Generate Video" to create your before/after comparison</span>
                      </div>
                      <div className="flex items-start space-x-2">
                        <span className="font-medium text-blue-600">4.</span>
                        <span>Video will showcase ranking improvements with your selected music</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
        
        <audio ref={audioPlayerRef} />
      </div>
    </>
  );
}
