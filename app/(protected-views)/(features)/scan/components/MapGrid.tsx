"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import axios from '@/lib/axios';
import { Button } from "@/components/ui/button";
import { Lock, Unlock } from "lucide-react";

// Set your Mapbox access token here (or from .env)
mapboxgl.accessToken = "pk.eyJ1IjoiYnVpbGRmYXN0OCIsImEiOiJjbG16M2plOGUxZnhmMmtvY2EzNThsc3dwIn0.gR-v3bJemW4GXh-6w-X1gw";

interface MapGridProps {
  pinCount: number;
  radius?: number;
  unit: string;
  initialCoordinates?: [number, number] | null;
  onCenterChange?: (coordinates: [number, number]) => void;
  hideUnlockButton?: boolean;
  compactView?: boolean;
}

interface Pin {
  latitude: number;
  longitude: number;
  is_center: boolean;
}

export default function MapGrid({ pinCount, radius = 2.5, unit, initialCoordinates, onCenterChange, hideUnlockButton, compactView }: MapGridProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [lng, setLng] = useState(initialCoordinates ? initialCoordinates[0] : -74.006);
  const [lat, setLat] = useState(initialCoordinates ? initialCoordinates[1] : 40.7128);
  const [mapInitialized, setMapInitialized] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);
  const [isMapLocked, setIsMapLocked] = useState(true);

  // Used to track loading states & transitions
  const [loading, setLoading] = useState(false);
  const updateTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const lastUpdateRef = useRef<string>("");
  const isTransitioningRef = useRef(false);
  const lastRadiusRef = useRef(radius);
  const isMapLockedRef = useRef(isMapLocked);

  // Keep references to markers so we can remove them or move them
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  // 1. Initialize the map
  useEffect(() => {
    if (!mapContainer.current || mapInitialized) return;

    lastRadiusRef.current = radius;
    
    const initialZoom = getZoomForRadius(radius);

    const newMap = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [lng, lat],
      zoom: initialZoom,
      attributionControl: false,
      dragPan: !isMapLocked,
      dragRotate: false,
      scrollZoom: !isMapLocked,
      touchZoomRotate: !isMapLocked,
      doubleClickZoom: false,
    });
    map.current = newMap;
    setMapInitialized(true);

    newMap.on("error", (e) => {
      console.error("Mapbox error:", e.error);
    });

    newMap.on("load", () => {
      // Add radius source
      newMap.addSource("radius", {
        type: "geojson",
        data: {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          properties: {},
        },
      });

      // Add radius layer
      newMap.addLayer({
        id: "radius-circle",
        type: "circle",
        source: "radius",
        paint: {
          "circle-radius": 0,
          "circle-color": "rgba(59, 130, 246, 0.1)",
          "circle-stroke-width": 2,
          "circle-stroke-color": "rgba(59, 130, 246, 0.5)",
        },
      });

      isTransitioningRef.current = false;
      setMapLoaded(true);

      // Update scan location when user pans the map
      newMap.on("dragend", () => {
        if (isMapLockedRef.current) return;          // only while unlocked
        const c = newMap.getCenter();
        setLng(c.lng);
        setLat(c.lat);
        onCenterChange?.([c.lng, c.lat]);            // tell parent
      });
    });

    // Cleanup
    return () => {
      if (map.current) {
        markersRef.current.forEach(marker => marker.remove());
        markersRef.current = [];
        map.current.remove();
        map.current = null;
        setMapInitialized(false);
        setMapLoaded(false);
      }
    };
  }, []);

  // 2. Toggle lock/unlock
  useEffect(() => {
    if (!map.current) return;

    // Update ref to current state
    isMapLockedRef.current = isMapLocked;

    if (isMapLocked) {
      map.current.dragPan.disable();
      map.current.scrollZoom.disable();
      map.current.touchZoomRotate.disable();
      // Non-draggable markers
      markersRef.current.forEach(m => m.setDraggable(false));
    } else {
      map.current.dragPan.enable();
      map.current.scrollZoom.enable();
      map.current.touchZoomRotate.enable();
      // Make markers draggable
      markersRef.current.forEach(m => m.setDraggable(true));
    }
  }, [isMapLocked]);

  // 3. Update map whenever input changes
  useEffect(() => {
    if (!mapLoaded || !map.current) return;

    const updateKey = `${lng}-${lat}-${pinCount}-${radius}-${unit}`;
    if (updateKey === lastUpdateRef.current) return;
    lastUpdateRef.current = updateKey;

    if (lastRadiusRef.current !== radius) {
      isTransitioningRef.current = false;
    }

    // Allow new updates to interrupt ongoing transitions for better responsiveness
    // if (isTransitioningRef.current) return;

    let isMounted = true;
    setLoading(true);
    
    let transitionTimeoutRef: NodeJS.Timeout | null = null;

    const updateMap = async () => {
      if (!map.current || !isMounted) return;

      try {
        // Reset transition state to allow new updates
        isTransitioningRef.current = false;
        const newZoom = getZoomForRadius(radius);
        lastRadiusRef.current = radius;

        // 3a. Fetch pins from server
        const newPins = await fetchPins(lng, lat, pinCount);
        if (!isMounted || !map.current) return;

        // 3b. Place markers
        updatePinMarkers(newPins);

        // 3c. Fit bounds
        if (newPins.length > 0) {
          if (newPins.length === 1) {
            // For single pin, just center the map on it
            const pin = newPins[0];
            map.current.setCenter([pin.longitude, pin.latitude]);
            map.current.setZoom(newZoom);
          } else {
            // For multiple pins, fit bounds
            const bounds = new mapboxgl.LngLatBounds();
            newPins.forEach((pin: Pin) => {
              bounds.extend([pin.longitude, pin.latitude]);
            });
            map.current.fitBounds(bounds, {
              padding: { top: 80, bottom: 80, left: 80, right: 80 },
              maxZoom: newZoom,
              minZoom: newZoom,
              duration: 500,  // Reduced from 1500ms for faster updates
              easing: (t) => 1 - Math.pow(1 - t, 3),
            });
          }
        }

        // 3d. Update radius circle
        try {
          const radiusInMeters = unit === "mi" ? radius * 1609.34 : radius * 1000;
          const radiusSource = map.current.getSource("radius") as mapboxgl.GeoJSONSource;
          radiusSource.setData({
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [lng, lat],
            },
            properties: {},
          });

          // Scale circle
          map.current.setPaintProperty("radius-circle", "circle-radius", [
            "interpolate",
            ["linear"],
            ["zoom"],
            0, 0,
            20, radiusInMeters / (Math.cos(lat * Math.PI / 180) * 111.32 * 1000) * 2128.94 * Math.pow(0.5, 20 - newZoom)
          ]);
        } catch (err) {
          console.error("Error updating radius:", err);
        }

        if (transitionTimeoutRef) clearTimeout(transitionTimeoutRef);
        
        transitionTimeoutRef = setTimeout(() => {
          if (isMounted) {
            isTransitioningRef.current = false;
            setLoading(false);
          }
        }, 500);  // Match the animation duration
      } catch (error) {
        console.error("Error updating map:", error);
        isTransitioningRef.current = false;
        setLoading(false);
      }
    };

    // Debounce with shorter delay for more responsive updates
    if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current);
    updateTimeoutRef.current = setTimeout(updateMap, 150);

    return () => {
      isMounted = false;
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current);
      if (transitionTimeoutRef) clearTimeout(transitionTimeoutRef);
    };
  }, [mapLoaded, lng, lat, pinCount, radius, unit]);

  // If parent changes initialCoordinates
  useEffect(() => {
    if (map.current && initialCoordinates) {
      try {
        map.current.setCenter(initialCoordinates);
        setLng(initialCoordinates[0]);
        setLat(initialCoordinates[1]);
      } catch (e) {
        console.error("Error updating center:", e);
      }
    }
  }, [initialCoordinates]);

  // Toggling map lock
  const handleToggleLock = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsMapLocked(!isMapLocked);
  };

  // Helper: fetch pins
  const fetchPins = async (centerLng: number, centerLat: number, count: number) => {
    try {
      const response = await axios.post("/api/scans/preview_pins/", {
        pin_count: count,
        latitude: centerLat,
        longitude: centerLng,
        radius: radius,
      });
      if (response.data?.pins) {
        return response.data.pins;
      }
    } catch (error) {
      console.error("Error fetching pins:", error);
    }
    return [];
  };

  // Helper: create or update markers
  const updatePinMarkers = (pinData: Pin[]) => {
    if (!map.current) return;

    // Remove existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    pinData.forEach((pin) => {
      const el = document.createElement('div');
      el.style.width = '16px';
      el.style.height = '16px';
      el.style.borderRadius = '50%';
      el.style.border = '2px solid white';
      el.style.cursor = 'pointer';
      el.style.background = pin.is_center ? '#ef4444' : '#60a5fa';

      const marker = new mapboxgl.Marker({ element: el, draggable: !isMapLocked })
        .setLngLat([pin.longitude, pin.latitude])
        .addTo(map.current!);

      // If this is the center pin, hooking dragend logic
      if (pin.is_center) {
        marker.on('dragend', () => {
          const newPos = marker.getLngLat();
          const oldCenter = { lng, lat };

          // Update center coords
          setLng(newPos.lng);
          setLat(newPos.lat);
          
          // Notify parent component about the center change
          if (onCenterChange) {
            onCenterChange([newPos.lng, newPos.lat]);
          }

          // SHIFT all other markers by the same offset
          const lngDiff = newPos.lng - oldCenter.lng;
          const latDiff = newPos.lat - oldCenter.lat;

          markersRef.current.forEach(m => {
            if (m !== marker) {
              const pos = m.getLngLat();
              m.setLngLat([pos.lng + lngDiff, pos.lat + latDiff]);
            }
          });
        });
      }

      markersRef.current.push(marker);
    });
  };

  const getZoomForRadius = (r: number) => {
    // For compact view (sidebar), use slightly higher zoom for better visibility
    if (compactView) {
      switch (r) {
        case 1: return 14;
        case 2.5: return 13;
        case 5: return 12;
        case 10: return 11;
        default: return 13;
      }
    }
    
    // Default zoom levels for full-size maps
    switch (r) {
      case 1: return 13;
      case 2.5: return 12;
      case 5: return 11;
      case 10: return 10;
      default: return 11;
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="w-full h-full rounded-lg" />
      
      {/* Lock Toggle */}
      {!hideUnlockButton && (
        <div className="absolute top-4 right-4 z-10">
          <Button
            variant="secondary"
            size="sm"
            className="bg-white hover:bg-gray-100 text-gray-700"
            onClick={handleToggleLock}
            type="button"
          >
            {isMapLocked ? (
              <>
                <Lock className="mr-2 h-4 w-4" />
                Unlock Map
              </>
            ) : (
              <>
                <Unlock className="mr-2 h-4 w-4" />
                Lock Map
              </>
            )}
          </Button>
        </div>
      )}

      {/* {loading && (
        // <div className="absolute bottom-4 left-4 bg-white px-3 py-2 rounded-md text-sm text-gray-700 shadow-md">
        //   Updating map...
        // </div>
      )} */}
    </div>
  );
}
