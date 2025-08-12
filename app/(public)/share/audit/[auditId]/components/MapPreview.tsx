import { MapPin } from "lucide-react";
import dynamic from 'next/dynamic';
import 'mapbox-gl/dist/mapbox-gl.css';

// Dynamically import MapGrid to avoid SSR issues
const MapGrid = dynamic(() => import("../../../../../(protected-views)/(features)/scan/components/MapGrid"), {
  ssr: false,
  loading: () => (
    <div className="bg-gray-100 rounded-lg h-40 relative overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-6 w-6 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Loading map...</p>
        </div>
      </div>
    </div>
  )
});

interface MapPreviewProps {
  business: any;
}

export const MapPreview = ({ business }: MapPreviewProps) => {
  const address = business?.business_info?.address || business?.business_name || "Business Location";
  
  // Extract coordinates from SerpAPI Maps response
  let latitude = null;
  let longitude = null;
  
  // SerpAPI Maps response structure - coordinates are in gps_coordinates
  if (business?.serpapi_maps_response?.place_results?.gps_coordinates) {
    const gpsCoords = business.serpapi_maps_response.place_results.gps_coordinates;
    latitude = gpsCoords.latitude;
    longitude = gpsCoords.longitude;
  }
  // Fallback: Try position field (alternative structure)
  else if (business?.serpapi_maps_response?.place_results?.position) {
    const position = business.serpapi_maps_response.place_results.position;
    latitude = position.lat;
    longitude = position.lng;
  }
  // Fallback: Check if coordinates are stored elsewhere in audit data
  else if (business?.audit_metadata?.latitude && business?.audit_metadata?.longitude) {
    latitude = business.audit_metadata.latitude;
    longitude = business.audit_metadata.longitude;
  }
  // Additional fallback: Direct business coordinates (unlikely but possible)
  else if (business?.latitude && business?.longitude) {
    latitude = business.latitude;
    longitude = business.longitude;
  }
  
  console.log('🔥 MapPreview debug:', { 
    latitude, 
    longitude, 
    serpapi_response: business?.serpapi_maps_response,
    has_place_results: !!business?.serpapi_maps_response?.place_results,
    place_results_keys: business?.serpapi_maps_response?.place_results ? Object.keys(business.serpapi_maps_response.place_results) : null
  });
  
  // If no coordinates available, show fallback
  if (!latitude || !longitude) {
    return (
      <div className="bg-gray-100 rounded-lg h-40 relative overflow-hidden border">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <p className="text-sm text-gray-600 font-medium">No location data</p>
            <p className="text-xs text-gray-500 mt-1 px-2 line-clamp-2">{address}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full bg-gray-100 overflow-hidden print-map">
      <MapGrid
        pinCount={1}
        radius={1}
        unit="km"
        initialCoordinates={[longitude, latitude]}
        hideUnlockButton={true}
        compactView={true}
      />
    </div>
  );
};