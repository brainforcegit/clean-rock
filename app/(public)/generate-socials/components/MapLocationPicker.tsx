"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Button } from "@/components/ui/button";
import { Lock, Unlock, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

// Set your Mapbox access token here (or from .env)
mapboxgl.accessToken = "pk.eyJ1IjoiYnVpbGRmYXN0OCIsImEiOiJjbG16M2plOGUxZnhmMmtvY2EzNThsc3dwIn0.gR-v3bJemW4GXh-6w-X1gw";

interface MapLocationPickerProps {
  initialCoordinates?: [number, number] | null;
  onLocationChange?: (coordinates: [number, number]) => void;
  className?: string;
}

export default function MapLocationPicker({ 
  initialCoordinates, 
  onLocationChange,
  className = ""
}: MapLocationPickerProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const marker = useRef<mapboxgl.Marker | null>(null);
  
  const [lng, setLng] = useState(initialCoordinates ? initialCoordinates[0] : -95.7129);
  const [lat, setLat] = useState(initialCoordinates ? initialCoordinates[1] : 37.0902);
  const [mapInitialized, setMapInitialized] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isMapLocked, setIsMapLocked] = useState(false);

  // Initialize the map
  useEffect(() => {
    if (!mapContainer.current || mapInitialized) return;

    const newMap = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [lng, lat],
      zoom: 10,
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
      setMapLoaded(true);
      // Create initial marker
      createMarker(lng, lat);
    });

    // Add click handler to place marker
    newMap.on("click", (e) => {
      if (!isMapLocked) {
        const { lng: clickLng, lat: clickLat } = e.lngLat;
        updateMarkerPosition(clickLng, clickLat);
      }
    });

    // Cleanup
    return () => {
      if (map.current) {
        if (marker.current) {
          marker.current.remove();
          marker.current = null;
        }
        map.current.remove();
        map.current = null;
        setMapInitialized(false);
        setMapLoaded(false);
      }
    };
  }, []);

  // Toggle lock/unlock
  useEffect(() => {
    if (!map.current) return;

    if (isMapLocked) {
      map.current.dragPan.disable();
      map.current.scrollZoom.disable();
      map.current.touchZoomRotate.disable();
      if (marker.current) {
        marker.current.setDraggable(false);
      }
    } else {
      map.current.dragPan.enable();
      map.current.scrollZoom.enable();
      map.current.touchZoomRotate.enable();
      if (marker.current) {
        marker.current.setDraggable(true);
      }
    }
  }, [isMapLocked]);

  // Update marker position when initialCoordinates change
  useEffect(() => {
    if (map.current && initialCoordinates && mapLoaded) {
      const [newLng, newLat] = initialCoordinates;
      if (newLng !== lng || newLat !== lat) {
        updateMarkerPosition(newLng, newLat);
        map.current.setCenter([newLng, newLat]);
      }
    }
  }, [initialCoordinates, mapLoaded]);

  const createMarker = (longitude: number, latitude: number) => {
    if (!map.current) return;

    // Remove existing marker
    if (marker.current) {
      marker.current.remove();
    }

    // Create marker element
    const el = document.createElement('div');
    el.style.width = '24px';
    el.style.height = '24px';
    el.style.borderRadius = '50%';
    el.style.border = '3px solid white';
    el.style.cursor = 'pointer';
    el.style.background = '#ef4444';
    el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';

    // Create new marker
    const newMarker = new mapboxgl.Marker({ 
      element: el, 
      draggable: !isMapLocked 
    })
      .setLngLat([longitude, latitude])
      .addTo(map.current);

    // Add drag event listener
    newMarker.on('dragend', () => {
      const newPos = newMarker.getLngLat();
      updateLocation(newPos.lng, newPos.lat);
    });

    marker.current = newMarker;
  };

  const updateMarkerPosition = (longitude: number, latitude: number) => {
    if (marker.current) {
      marker.current.setLngLat([longitude, latitude]);
    } else {
      createMarker(longitude, latitude);
    }
    updateLocation(longitude, latitude);
  };

  const updateLocation = (longitude: number, latitude: number) => {
    setLng(longitude);
    setLat(latitude);
    
    if (onLocationChange) {
      onLocationChange([longitude, latitude]);
    }
  };

  const handleToggleLock = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsMapLocked(!isMapLocked);
  };

  const handleCenterOnLocation = () => {
    if (map.current) {
      map.current.setCenter([lng, lat]);
      map.current.setZoom(12);
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Location Picker
        </CardTitle>
        <div className="text-sm text-gray-600">
          <div>Latitude: {lat.toFixed(6)}</div>
          <div>Longitude: {lng.toFixed(6)}</div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative w-full h-[300px]">
          <div 
            ref={mapContainer} 
            className="w-full h-full rounded-lg border" 
          />
          
          {/* Controls */}
          <div className="absolute top-2 right-2 z-10 flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="bg-white hover:bg-gray-100 text-gray-700 shadow-md"
              onClick={handleToggleLock}
              type="button"
            >
              {isMapLocked ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Unlock className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="bg-white hover:bg-gray-100 text-gray-700 shadow-md"
              onClick={handleCenterOnLocation}
              type="button"
            >
              <MapPin className="h-4 w-4" />
            </Button>
          </div>

          {/* Instructions */}
          <div className="absolute bottom-2 left-2 z-10">
            <div className="bg-white/90 backdrop-blur-sm rounded-md px-2 py-1 text-xs text-gray-700 shadow-md">
              {isMapLocked ? "Unlock to move pin" : "Click or drag to set location"}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 