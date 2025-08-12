"use client";

import React from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Globe, Edit, Trash, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { decodeBusinessName } from '@/lib/utils/decode-helpers';

interface BusinessCardProps {
  business: UnifiedBusiness;
  onEdit: (business: UnifiedBusiness) => void;
  onDelete: (uuid: string) => void;
  isDeleting: boolean;
}

export function BusinessCard({ business, onEdit, onDelete, isDeleting }: BusinessCardProps) {
  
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
    <Card className="card-lift overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-bold break-words">{decodeBusinessName(business.name) || "Unnamed Business"}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 pb-4">
        {business.address && (
          <div className="flex items-start">
            <MapPin className="mr-2 h-4 w-4 text-gray-500 mt-1 shrink-0" />
            <p className="text-sm text-gray-700 line-clamp-2">{business.address}</p>
          </div>
        )}
        {business.url && (
          <div className="flex items-center">
            <Globe className="mr-2 h-4 w-4 text-gray-500 shrink-0" />
            <a 
              href={business.url} 
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:underline truncate"
            >
              {business.url.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}
        <div className="flex items-start">
          <div className="mr-2 h-4 w-4 flex-shrink-0" /> {/* Spacer for alignment */}
          <div>
            {business.latitude && business.longitude && (
              <p className="text-xs text-gray-500">
                Lat: {business.latitude.toFixed(6)}, Long: {business.longitude.toFixed(6)}
              </p>
            )}
            {business.business_id && (
              <p className="text-xs text-gray-500">ID: {business.business_id}</p>
            )}
            <p className="text-xs text-gray-500">Created: {formatDate(business.created_at)}</p>
          </div>
        </div>
        {business.tags && business.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {parseTags(business.tags).map((tag, index) => (
              <Badge key={index} variant="outline" className="text-xs">
                {tag.trim()}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="border-t bg-gray-50 py-2 px-6">
        <div className="flex justify-between w-full">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => onEdit(business)}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onDelete(business.uuid)}
            disabled={isDeleting}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Trash className="h-4 w-4 mr-1" />
            )}
            Delete
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}    