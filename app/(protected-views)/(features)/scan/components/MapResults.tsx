"use client";

import { useEffect, useRef, useState, forwardRef, useImperativeHandle, useMemo } from "react";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { PinRankingsSheet } from './PinRankingsSheet';
import axios from '@/lib/axios';

// Set Mapbox access token from environment variable
mapboxgl.accessToken = 'pk.eyJ1IjoiYnVpbGRmYXN0OCIsImEiOiJjbG16M2plOGUxZnhmMmtvY2EzNThsc3dwIn0.gR-v3bJemW4GXh-6w-X1gw';

// Define pin interface
interface BusinessLocation {
  lat: number;
  lng: number;
  name: string;
}

interface KeywordResult {
  term: string;
  avg_rank: number;
  pins: PinResult[];
}

interface PinResult {
  id?: number;
  lat: number;
  lng: number;
  rank: number;
  found: boolean;
  error?: string;
  is_center: boolean;
}

interface Pin {
  id?: string;
  latitude: number;
  longitude: number;
  isCenter: boolean;
  rank: number;
  found: boolean;
  error?: string;
  keyword: string;
}

interface MapResultsProps {
  selectedKeyword?: string;
  scanDate?: string;
  businessLocation?: BusinessLocation;
  keywordResults?: KeywordResult[];
  onKeywordSelect?: (keyword: string) => void;
  hideKeywordFilters?: boolean;
}

// Define map pin format used internally
interface MapPin {
  id: string;
  lngLat: [number, number];
  isCenter: boolean;
  rank: number;
  found: boolean;
  error?: string;
  keyword: string;
}

// SVG definitions for custom sprite icons
const SVG_SPRITES = {
  businessLocation: `
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
      <path d="M20 5C14.4772 5 10 9.47715 10 15C10 17.5 11 20 13 22C15 24 20 30 20 30C20 30 25 24 27 22C29 20 30 17.5 30 15C30 9.47715 25.5228 5 20 5Z" fill="#3B82F6" stroke="#2563EB" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="20" cy="15" r="5" fill="white"/>
    </svg>
  `,
  rankNotFound: `
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
      <circle cx="20" cy="20" r="18" fill="#F44336" stroke="#D32F2F" stroke-width="2" />
      <path d="M12 12L28 28M12 28L28 12" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="20" cy="20" r="10" fill="#D32F2F"/>
      <text x="20" y="25" font-family="Arial" font-size="12" font-weight="900" fill="white" text-anchor="middle">RANK</text>
    </svg>
  `,

  rankDroplet: `
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
      <path d="M20 5C20 5 8 17 8 25C8 32.5 13.5 37.5 20 37.5C26.5 37.5 32 32.5 32 25C32 17 20 5 20 5Z" fill="#F44336" stroke="#D32F2F" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <text x="20" y="29" font-family="Arial" font-size="12" font-weight="900" fill="white" text-anchor="middle">RANK</text>
    </svg>
  `,
  rankDropletYellow: `
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
      <path d="M20 5C20 5 8 17 8 25C8 32.5 13.5 37.5 20 37.5C26.5 37.5 32 32.5 32 25C32 17 20 5 20 5Z" fill="#EAB308" stroke="#A16207" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <text x="20" y="29" font-family="Arial" font-size="12" font-weight="900" fill="white" text-anchor="middle">RANK</text>
    </svg>
  `,
  rankStar1: `
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
      <path d="M20 2.5L25.1479 13.5735L37.2696 15.1517L28.4348 23.6765L30.5267 35.7233L20 30L9.47329 35.7233L11.5652 23.6765L2.73039 15.1517L14.8521 13.5735L20 2.5Z" fill="#4CAF50" stroke="#2E7D32" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <text x="20" y="25" font-family="Arial" font-size="14" font-weight="900" fill="white" text-anchor="middle">RANK</text>
    </svg>
  `,
};

const MapResults = forwardRef<any, MapResultsProps>(({ selectedKeyword: initialSelectedKeyword, scanDate, businessLocation, keywordResults = [], onKeywordSelect, hideKeywordFilters = false }, ref) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [selectedKeyword, setSelectedKeyword] = useState<string | undefined>(initialSelectedKeyword);
  const [pins, setPins] = useState<MapPin[]>([]);
  const [showRankingsSheet, setShowRankingsSheet] = useState(false);
  const [selectedPin, setSelectedPin] = useState<Pin & { businessRankings?: any[] } | null>(null);
  
  // Default map center and zoom
  const [lng, lat, zoom] = useMemo(() => {
    if (businessLocation) {
      return [businessLocation.lng, businessLocation.lat, 12];
    }
    // Default to US center if no business location
    return [-95.7129, 37.0902, 4];
  }, [businessLocation]);
  
  // Initialize map function
  const initializeMap = () => {
    map.current = new mapboxgl.Map({
      container: mapContainer.current!,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [lng, lat],
      zoom: zoom,
      attributionControl: false,
      preserveDrawingBuffer: true,
    });

    // Handle map errors
    map.current.on('error', (e) => {
      console.error('Mapbox error:', e.error);
    });

    let spritesLoaded = false;

    map.current.on('load', () => {
      if (!map.current || spritesLoaded) return;

      console.log("Map loaded, initializing pins");

      // Load SVG sprites with the correct function name
      loadSvgSprites(map.current)
        .then(() => {
          spritesLoaded = true;
          console.log("Sprites loaded successfully");
          setMapLoaded(true);
          updatePinData(); // Initial pin update after sprites are loaded
        })
        .catch(err => console.error("Error loading sprites:", err));

      // Add pins as a source with initial empty data
      map.current.addSource('pins', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: []
        }
      });

      // Add layers with empty source
      // --- Rank >3 and <=20: Teardrop with embedded text
      map.current.addLayer({
        id: 'pins-rank-droplet-icon',
        type: 'symbol',
        source: 'pins',
        filter: [
          'all',
          ['>', ['get', 'rank'], 3],
          ['<=', ['get', 'rank'], 20]
        ],
        layout: {
          'icon-image': ['concat', 'rank-', ['get', 'rank']],
          'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 1, 15, 1.75, 20, 2.5],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'visibility': 'visible'
        },
        paint: {
          'icon-opacity': 1
        }
      });

      // --- Rank >20 or not found (99): Teardrop with "21+" text
      map.current.addLayer({
        id: 'pins-rank-21-plus-icon',
        type: 'symbol',
        source: 'pins',
        filter: [
          'all',
          ['>', ['get', 'rank'], 20]
        ],
        layout: {
          'icon-image': ['case', 
            ['==', ['get', 'rank'], 99], 'rank-99',
            ['concat', 'rank-', ['get', 'rank']]
          ],
          'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 1, 15, 1.75, 20, 2.5],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'visibility': 'visible'
        },
        paint: {
          'icon-opacity': 1
        }
      });

      // --- Rank 1-3: Green Star with embedded text
      map.current.addLayer({
        id: 'pins-rank-star-1-icon',
        type: 'symbol',
        source: 'pins',
        filter: [
          'all',
          ['<=', ['get', 'rank'], 3]
        ],
        layout: {
          'icon-image': ['concat', 'rank-', ['get', 'rank']],
          'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 1, 15, 1.75, 20, 2.5],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'visibility': 'visible'
        },
        paint: {
          'icon-opacity': 1
        }
      });

      // Set up popup
      const popup = new mapboxgl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: [0, -10], // Default offset for desktop
        className: 'map-popup' // Add a class for custom styling
      });

      // Function to check if we're on a mobile device
      const isMobileDevice = () => {
        return window.innerWidth < 768; // Common breakpoint for mobile devices
      };

      // Function to show popup with rank info
      const showPopup = (e: mapboxgl.MapMouseEvent & { features?: mapboxgl.MapboxGeoJSONFeature[] }) => {
        if (!map.current || !e.features || e.features.length === 0) return;

        const feature = e.features[0];
        const coordinates = feature.geometry.type === 'Point'
          ? (feature.geometry.coordinates as [number, number])
          : [0, 0];

        const rank = feature.properties?.rank;
        const isCenter = feature.properties?.isCenter;

        // Ensure popup is anchored over the actual hovered feature
        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }

        // Adjust popup offset for mobile to prevent label overlap
        if (isMobileDevice()) {
          popup.options.offset = [0, -30]; // Increase vertical offset on mobile
        } else {
          popup.options.offset = [0, -10]; // Default offset for desktop
        }

        let popupContent = '';

        if (rank > 20) {
          popupContent = `
            <div class="p-2 popup-content">
              <div class="flex items-center mb-1">
                <p class="font-bold text-gray-700">Rank: 21+</p>
              </div>
              <p class="text-sm text-gray-600">Lower visibility in this area.</p>
              ${isCenter ? '<p class="text-xs text-blue-600 mt-1">Your business location</p>' : ''}
            </div>
          `;
        } else if (rank <= 3) {
          popupContent = `
            <div class="p-2 popup-content">
              <div class="flex items-center mb-1">
                <p class="font-bold text-green-700">Top Ranking: ${rank}</p>
              </div>
              <p class="text-sm text-gray-600">Excellent visibility here!</p>
              ${isCenter ? '<p class="text-xs text-blue-600 mt-1">Your business location</p>' : ''}
            </div>
          `;
        } else if (rank <= 10) {
          popupContent = `
            <div class="p-2 popup-content">
              <div class="flex items-center mb-1">
                <p class="font-bold text-yellow-700">Good Ranking: ${rank}</p>
              </div>
              <p class="text-sm text-gray-600">Still on the first page.</p>
              ${isCenter ? '<p class="text-xs text-blue-600 mt-1">Your business location</p>' : ''}
            </div>
          `;
        } else {
          popupContent = `
            <div class="p-2 popup-content">
              <div class="flex items-center mb-1">
                <p class="font-bold text-red-700">Low Ranking: ${rank}</p>
              </div>
              <p class="text-sm text-gray-600">Needs improvement!</p>
              ${isCenter ? '<p class="text-xs text-blue-600 mt-1">Your business location</p>' : ''}
            </div>
          `;
        }

        popup
          .setLngLat(coordinates as mapboxgl.LngLatLike)
          .setHTML(popupContent)
          .addTo(map.current);
      };

      // Set up event listeners
      const layers = ['pins-rank-droplet-icon', 'pins-rank-star-1-icon', 'pins-rank-21-plus-icon'];
      
      layers.forEach(layer => {
        map.current!.on('mouseenter', layer, (e) => {
          map.current!.getCanvas().style.cursor = 'pointer';
          showPopup(e);
        });
        map.current!.on('mouseleave', layer, () => {
          map.current!.getCanvas().style.cursor = '';
          popup.remove();
        });
        // map.current!.on('click', layer, handlePinClick);
      });
    });
  };

  // Handle pin click event
  const handlePinClick = (e: mapboxgl.MapMouseEvent & { features?: mapboxgl.MapboxGeoJSONFeature[] }) => {
    if (!map.current || !e.features || e.features.length === 0) return;

    const feature = e.features[0];
    const coordinates = feature.geometry.type === 'Point'
      ? (feature.geometry.coordinates as [number, number])
      : [0, 0];

    const rank = feature.properties?.rank;
    const keyword = feature.properties?.keyword;
    const isCenter = feature.properties?.isCenter || false;
    const found = feature.properties?.found !== false; // Default to true if not specified



    const fetchBusinessRankings = async () => {
      try {
        const currentPath = window.location.pathname;
        const scanId = currentPath.split('/').pop();
        
        // Get the pin ID from the feature properties
        const pinId = feature.properties?.id;
        
        console.log('🔥 Pin clicked:', {
          pinId,
          pinIdType: typeof pinId,
          featureProperties: feature.properties,
          apiParams: {
            pin: pinId || null,
            lat: coordinates[1],
            lng: coordinates[0],
            keyword: keyword
          }
        });

        // Use axios to make the API call with query parameters
        const response = await axios.get(`/api/scans/${scanId}/search_results/`, {
          params: {
            pin: pinId || null,
            lat: coordinates[1],
            lng: coordinates[0],
            keyword: keyword
          }
        });



        let businessRankings = [];
        
        const searchResults = response.data;
        
        if (searchResults.results && Array.isArray(searchResults.results) && searchResults.results.length > 0) {

          
          const searchResult = searchResults.results[0];
          
          if (searchResult && searchResult.all_results) {
            try {
              let allResults = searchResult.all_results;
              if (typeof allResults === 'string') {
                allResults = JSON.parse(allResults);
              }
              
              if (Array.isArray(allResults)) {
                businessRankings = allResults.slice(0, 20);

              }
            } catch (e) {
              console.error('Error parsing all_results:', e);
            }
          }
        }



        setSelectedPin({
          id: feature.id as string,
          latitude: coordinates[1],
          longitude: coordinates[0],
          rank: rank,
          keyword: keyword,
          isCenter: isCenter,
          found: found,
          businessRankings: businessRankings
        });
      } catch (error) {
        console.error('Error fetching business rankings:', error);
        
        setSelectedPin({
          id: feature.id as string,
          latitude: coordinates[1],
          longitude: coordinates[0],
          rank: rank,
          keyword: keyword,
          isCenter: isCenter,
          found: found,
          businessRankings: []
        });
      }
    };

    fetchBusinessRankings();
    setShowRankingsSheet(true);
  };

  // Get unique keywords from keywordResults
  const availableKeywords = useMemo(() => {
    return Array.from(new Set(keywordResults.map(kr => kr.term)));
  }, [keywordResults]);

  // Update pin data when selected keyword changes
  useEffect(() => {
    if (mapLoaded) {
      updatePinData();
    }
  }, [selectedKeyword]);
  
  useEffect(() => {
    if (initialSelectedKeyword !== selectedKeyword) {
      setSelectedKeyword(initialSelectedKeyword);
    }
  }, [initialSelectedKeyword]);

  // Helper function to find closest pin's rank
  // TODO : Probably move this to the backend, where we get the cloest pin rank if we can't find its rank
  const findClosestPinRank = (centerLat: number, centerLng: number, pins: PinResult[]): number => {
    if (!pins || pins.length === 0) return 1;
    
    // Filter to only found pins
    const foundPins = pins.filter(pin => pin.found && !pin.is_center);
    if (foundPins.length === 0) return 1;
    
    // Just take the first found pin's rank as a simple solution
    return foundPins[0].rank;
  };

  // Transform backend data to map pins
  const transformPinsData = (): MapPin[] => {
    let mapPins: MapPin[] = [];

    console.log('🔥 Transforming scan data - Full keyword results:', {
      selectedKeyword,
      keywordResults,
      businessLocation,
      totalKeywords: keywordResults?.length || 0
    });
    


    // Add business location pin with regular pin styling
    if (businessLocation) {
      // Find the center pin's rank from the selected keyword results
      let centerPinRank = 1; // Default fallback
      if (keywordResults && keywordResults.length > 0) {
        const relevantKeywordResult = selectedKeyword 
          ? keywordResults.find(kr => kr.term === selectedKeyword)
          : keywordResults[0];
        
        if (relevantKeywordResult) {
          const centerPin = relevantKeywordResult.pins.find(pin => pin.is_center);
          
          // Only update centerPinRank if the center pin is found and has a valid rank
          if (centerPin && centerPin.found && centerPin.rank !== null && centerPin.rank !== undefined) {
            centerPinRank = centerPin.rank;
          } else {
            // If center pin rank not found, use the rank of a nearby pin
            centerPinRank = findClosestPinRank(
              businessLocation.lat,
              businessLocation.lng,
              relevantKeywordResult.pins
            );
          }
        }
      }

      mapPins.push({
        id: 'business-location',
        lngLat: [businessLocation.lng, businessLocation.lat],
        isCenter: true,
        rank: centerPinRank,
        found: true,
        keyword: selectedKeyword || ''
      });
    }

    // Process keyword results
    if (keywordResults && keywordResults.length > 0) {
      keywordResults.forEach(keywordResult => {
        // Skip if not the selected keyword (when one is selected)
        if (selectedKeyword && keywordResult.term !== selectedKeyword) {
          return;
        }

        // Process pins for this keyword
        const keywordPins = keywordResult.pins
          // Filter out center pins since we already added the business location pin with the center pin's rank
          .filter(pin => !pin.is_center)
          .map((pin, index) => ({
            id: pin.id ? String(pin.id) : `pin-${keywordResult.term}-${index}`,
            lngLat: [pin.lng, pin.lat] as [number, number],
            isCenter: pin.is_center,
            rank: pin.found ? pin.rank : 99,
            found: pin.found,
            error: pin.error,
            keyword: keywordResult.term
          }));
        mapPins.push(...keywordPins);
      });
    }

    return mapPins;
  };

  // Update pin data without reloading the map
  const updatePinData = () => {
    if (!map.current || !mapLoaded) return;

    const mapPins = transformPinsData();
    
    console.log('🔥 Updated pin data on map:', {
      totalPins: mapPins.length,
      selectedKeyword,
      mapPins: mapPins.map(pin => ({
        id: pin.id,
        coordinates: pin.lngLat,
        rank: pin.rank,
        keyword: pin.keyword,
        isCenter: pin.isCenter,
        found: pin.found,
        error: pin.error
      }))
    });
    
    // Update the source data
    const source = map.current.getSource('pins') as mapboxgl.GeoJSONSource;
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: mapPins.map(pin => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: pin.lngLat
          },
          properties: {
            id: pin.id,
            isCenter: pin.isCenter,
            rank: pin.rank,
            found: pin.found,
            error: pin.error,
            keyword: pin.keyword
          }
        }))
      });

      // Calculate bounds that include all pins
      if (mapPins.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();
        mapPins.forEach(pin => {
          bounds.extend(pin.lngLat);
        });

        // Fit the map to the bounds with padding
        map.current.fitBounds(bounds, {
          padding: { top: 100, bottom: 100, left: 100, right: 100 },
          maxZoom: 13, // Limit max zoom to ensure pins aren't too spread out
          duration: 1000 // Smooth animation duration in milliseconds
        });
      }
    }
  };

  // Update popup content to include error messages
  const createPopupContent = (feature: mapboxgl.MapboxGeoJSONFeature) => {
    const props = feature.properties;
    const rank = props?.rank;
    const error = props?.error;
    const keyword = props?.keyword;

    if (error) {
      return `
        <div class="p-2">
          <div class="flex items-center mb-1">
            <p class="font-bold text-red-700">Error</p>
          </div>
          <p class="text-sm text-gray-600">${error}</p>
          ${keyword ? `<p class="text-xs text-gray-500 mt-1">Keyword: ${keyword}</p>` : ''}
        </div>
      `;
    }

    if (rank === 0) {
      return `
        <div class="p-2">
          <div class="flex items-center mb-1">
            <p class="font-bold text-gray-700">${businessLocation?.name || 'Business Location'}</p>
          </div>
          <p class="text-sm text-gray-600">Your business is here.</p>
        </div>
      `;
    }

    // Rest of popup content logic remains the same...
  };

  // Calculate average rank for selected keyword
  const getSelectedKeywordStats = () => {
    if (!selectedKeyword || !keywordResults) return null;
    
    const keywordResult = keywordResults.find(kr => kr.term === selectedKeyword);
    if (!keywordResult) return null;

    return {
      avgRank: keywordResult.avg_rank,
      totalPins: keywordResult.pins.length,
      foundPins: keywordResult.pins.filter(p => p.found).length
    };
  };

  // Function to load SVG sprites
  const loadSvgSprites = (map: mapboxgl.Map) => {
    // Helper function to convert SVG string to image
    const svgToImage = (svgString: string, callback: (image: HTMLImageElement | null, error?: Error) => void) => {
      // Create a Blob from the SVG string
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const img = new Image();

      img.onload = () => {
        // Set image rendering attributes for better quality
        img.style.imageRendering = 'high-quality';
        callback(img);
        // Clean up by revoking the object URL
        URL.revokeObjectURL(url);
      };

      img.onerror = (e) => {
        console.error('Error loading SVG:', e);
        // Always call callback with null and error to ensure errorCb is called properly
        callback(null, new Error('Failed to load SVG'));
        URL.revokeObjectURL(url);
      };

      // Add error handling for the URL creation
      try {
        img.src = url;
      } catch (e) {
        console.error('Error setting image source:', e);
        callback(null, new Error('Failed to set image source'));
        URL.revokeObjectURL(url);
      }
    };

    // For each SVG sprite, load it into the map
    const loadSprite = (spriteName: string, svgString: string) => {
      return new Promise<void>((resolve, reject) => {
        svgToImage(svgString, (image, error) => {
          if (error || !image) {
            console.error(`Error loading sprite ${spriteName}:`, error);
            resolve(); // Continue with other sprites
            return;
          }

          // Add the image to the map's style
          if (!map.hasImage(spriteName)) {
            map.addImage(spriteName, image);
          }
          resolve();
        });
      });
    };

    // Function to create dynamic SVG with rank number
    const createRankSvg = (svgTemplate: string, rank: number | string) => {
      return svgTemplate.replace('RANK', rank.toString());
    };

    // Add all the sprites
    return Promise.all([
      loadSprite('business-marker', SVG_SPRITES.businessLocation),
      // Load base sprites
      loadSprite('rank-not-found-base', SVG_SPRITES.rankNotFound),
      loadSprite('rank-droplet-base', SVG_SPRITES.rankDroplet),
      loadSprite('rank-star-1-base', SVG_SPRITES.rankStar1),
      
      // Also load numbered versions for ranks 1-30
      ...Array.from({length: 30}, (_, i) => {
        const rank = i + 1;
        if (rank <= 3) {
          return loadSprite(`rank-${rank}`, createRankSvg(SVG_SPRITES.rankStar1, rank));
        } else if (rank > 20) {
          return loadSprite(`rank-${rank}`, createRankSvg(SVG_SPRITES.rankDroplet, '20+'));
        } else if (rank <= 10) {
          return loadSprite(`rank-${rank}`, createRankSvg(SVG_SPRITES.rankDropletYellow, rank));
        } else {
          return loadSprite(`rank-${rank}`, createRankSvg(SVG_SPRITES.rankDroplet, rank));
        }
      }),
      
      // Add specific sprite for rank 99 (not found)
      loadSprite('rank-99', createRankSvg(SVG_SPRITES.rankDroplet, '20+'))
    ]);
  };

  // Initialize map
  useEffect(() => {
    if (mapContainer.current && !map.current) {
      initializeMap();
    }

    // Add resize event listener to adjust popup offset
    const handleResize = () => {
      if (map.current) {
        // Force re-render of popups when window size changes
        const popups = document.querySelectorAll('.mapboxgl-popup');
        popups.forEach(popup => {
          popup.classList.toggle('mobile-view', window.innerWidth < 768);
        });
      }
    };

    window.addEventListener('resize', handleResize);
    
    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Consolidated update effect
  useEffect(() => {
    if (mapLoaded && map.current) {
      updatePinData();
    }
  }, [selectedKeyword, keywordResults, mapLoaded]);


  const calculateAverageRank = () => {
    if (!keywordResults || keywordResults.length === 0) return 0;

    const selectedKeywordResult = selectedKeyword 
      ? keywordResults.find(kr => kr.term === selectedKeyword)
      : keywordResults[0];
    
    if (!selectedKeywordResult) return 0;
    
    const rankedPins = selectedKeywordResult.pins.filter(pin => pin.found);
    if (rankedPins.length === 0) return 0;

    const sum = rankedPins.reduce((total, pin) => total + pin.rank, 0);
    return (sum / rankedPins.length).toFixed(1);
  };

  return (
    <div className="relative size-full">
      {/* Keyword filter bubbles */}
      {!hideKeywordFilters && (
        <div className="absolute md:top-4 md:right-4 bottom-4 right-4 z-10 w-[280px]">
          <div className="bg-white rounded-lg shadow-md p-2">
            <div className="flex flex-wrap gap-1.5">
              {availableKeywords.map((keyword, index) => (
              <button
                key={keyword}
                onClick={() => {
                  setSelectedKeyword(keyword);
                  if (onKeywordSelect) onKeywordSelect(keyword);
                }}
                className={`px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                  selectedKeyword === keyword
                    ? 'bg-blue-100 text-blue-800 ring-1 ring-blue-400'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {keyword}
                {keywordResults.find(kr => kr.term === keyword)?.avg_rank && (
                  <span className="ml-1.5 px-1 py-0.5 rounded-full text-[10px] bg-white">
                    #{Math.round(keywordResults.find(kr => kr.term === keyword)?.avg_rank || 0)}
                  </span>
                )}
              </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Map container */}
      <div ref={mapContainer} className="size-full rounded-2xl overflow-hidden" />
      
      {/* Pin Rankings Sheet */}
      <PinRankingsSheet 
        isOpen={showRankingsSheet}
        onClose={() => setShowRankingsSheet(false)}
        selectedPin={selectedPin}
      />
    </div>
  );
});

MapResults.displayName = "MapResults";

export default MapResults;
