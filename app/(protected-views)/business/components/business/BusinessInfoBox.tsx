"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, MapPin, Calendar, Tag, Edit, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { EditBusinessModal } from './EditBusinessModal';
import dynamic from 'next/dynamic';
import 'mapbox-gl/dist/mapbox-gl.css';

// Import MapGrid dynamically to avoid SSR issues with mapbox-gl
const MapGrid = dynamic(() => import("../../../(features)/scan/components/MapGrid"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-40 bg-gray-100 rounded-lg flex items-center justify-center border">
      <div className="text-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
        <p className="text-xs text-gray-500">Loading map...</p>
      </div>
    </div>
  )
});

interface BusinessInfoBoxProps {
  businessId?: string;
  businessData: Partial<UnifiedBusiness>;
  onUpdate?: (updatedBusiness: UnifiedBusiness) => void;
}

export function BusinessInfoBox({ businessId, businessData, onUpdate }: BusinessInfoBoxProps) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Helper function to parse tags - handle both string and array formats
  const parseTags = (tags?: string | Array<string>) => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    if (typeof tags === 'string') {
      return tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    }
    return [];
  };

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader>
        <CardTitle className="text-lg">Business Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 overflow-hidden">
        {/* Live Map */}
        <div className="w-full h-40 bg-gray-100 rounded-lg border overflow-hidden mb-4 relative">
          {businessData.latitude && businessData.longitude ? (
            <MapGrid
              pinCount={1}
              radius={1}
              unit="km"
              initialCoordinates={[businessData.longitude, businessData.latitude]}
              onCenterChange={() => {}}
              hideUnlockButton={true}
              compactView={true}
            />
          ) : (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center">
              <div className="text-center">
                <MapPin className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                <p className="text-xs text-gray-500">No location data</p>
              </div>
            </div>
          )}
        </div>

        {/* Phone Number */}
        <div className="flex items-start">
          <Phone className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-700 mb-1">Phone</p>
            {businessData.phoneNumber ? (
              <a 
                href={`tel:${businessData.phoneNumber}`}
                className="text-sm text-blue-600 hover:underline break-words"
              >
                {businessData.phoneNumber}
              </a>
            ) : (
              <p className="text-sm text-gray-400 italic">No phone number provided</p>
            )}
          </div>
        </div>

        {/* Website */}
        {businessData.url && (
          <div className="flex items-start">
            <ExternalLink className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-700 mb-1">Map URL</p>
              <a 
                href={businessData.url} 
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline block"
                title={businessData.url.replace(/^https?:\/\//, '')}
              >
                <span className="break-all">
                  {businessData.url.replace(/^https?:\/\//, '')}
                </span>
              </a>
            </div>
          </div>
        )}

        {/* Address */}
        {businessData.address && (
          <div className="flex items-start">
            <MapPin className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-700 mb-1">Address</p>
              <p className="text-sm text-gray-600 break-words">{businessData.address}</p>
            </div>
          </div>
        )}

        {/* Coordinates */}
        {businessData.latitude && businessData.longitude && (
          <div className="flex items-start">
            <div className="mr-2 h-4 w-4 flex-shrink-0" /> {/* Spacer for alignment */}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500 break-words">
                Lat: {businessData.latitude.toFixed(6)}, Long: {businessData.longitude.toFixed(6)}
              </p>
            </div>
          </div>
        )}

        {/* Place ID */}
        {businessData.place_id && (
          <div className="flex items-start">
            <div className="mr-2 h-4 w-4 flex-shrink-0" /> {/* Spacer for alignment */}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-700 mb-1">Google Place ID</p>
              <p className="text-xs text-gray-600 font-mono break-all">{businessData.place_id}</p>
            </div>
          </div>
        )}

        {/* Created Date */}
        {businessData.created_at && (
          <div className="flex items-start">
            <Calendar className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-700 mb-1">Created</p>
              <p className="text-sm text-gray-600">{formatDate(businessData.created_at)}</p>
            </div>
          </div>
        )}

        {/* Tags */}
        {businessData.tags && parseTags(businessData.tags).length > 0 && (
          <div className="flex items-start">
            <Tag className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Tags</p>
              <div className="flex flex-wrap gap-1">
                {parseTags(businessData.tags).map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Edit Button */}
        <Button 
          variant="outline" 
          className="w-full mt-4"
          onClick={() => setIsEditModalOpen(true)}
        >
          <Edit className="h-4 w-4 mr-2" />
          Edit Business Information
        </Button>

        {/* Edit Business Modal */}
        <EditBusinessModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          business={businessData as UnifiedBusiness}
          onSave={(updatedBusiness) => {
            if (onUpdate) {
              onUpdate(updatedBusiness);
            }
            setIsEditModalOpen(false);
          }}
        />
      </CardContent>
    </Card>
  );
}  