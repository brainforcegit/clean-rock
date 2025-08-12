"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, MapPin, Calendar, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Business } from '@/lib/api/generated/models/Business';

interface BusinessInfoBoxProps {
  businessId?: string;
  businessData: Partial<Business>;
}

export function BusinessInfoBox({ businessId, businessData }: BusinessInfoBoxProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Business Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Website */}
        {businessData.url && (
          <div className="flex items-start">
            <ExternalLink className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-700 mb-1">Website</p>
              <a 
                href={businessData.url} 
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline break-words block"
              >
                {businessData.url.replace(/^https?:\/\//, '')}
              </a>
            </div>
          </div>
        )}

        {/* Address */}
        {businessData.address && (
          <div className="flex items-start">
            <MapPin className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-700 mb-1">Address</p>
              <p className="text-sm text-gray-600">{businessData.address}</p>
            </div>
          </div>
        )}

        {/* Coordinates */}
        {businessData.latitude && businessData.longitude && (
          <div className="flex items-start">
            <div className="mr-2 h-4 w-4 flex-shrink-0" /> {/* Spacer for alignment */}
            <div>
              <p className="text-xs text-gray-500">
                Lat: {businessData.latitude.toFixed(6)}, Long: {businessData.longitude.toFixed(6)}
              </p>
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
        {businessData.tags && businessData.tags.length > 0 && (
          <div className="flex items-start">
            <Tag className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Tags</p>
              <div className="flex flex-wrap gap-1">
                {businessData.tags.map((tag, index) => (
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
          onClick={() => {
            // If implementing edit functionality
          }}
        >
          Edit Business Information
        </Button>
      </CardContent>
    </Card>
  );
}  