"use client";

import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Phone } from "lucide-react";
import {
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';

interface BusinessFormProps {
  formData: Partial<UnifiedBusiness>;
  formMode: 'create' | 'edit';
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function BusinessForm({ 
  formData, 
  formMode, 
  onInputChange, 
  onSubmit 
}: BusinessFormProps) {
  return (
    <form onSubmit={onSubmit}>
      <div className="grid gap-4 py-4">
        <div className="grid gap-2">
          <Label htmlFor="name">Business Name</Label>
          <Input
            id="name"
            name="name"
            value={formData.name || ''}
            onChange={onInputChange}
            placeholder="Enter business name"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            value={formData.description || ''}
            onChange={onInputChange}
            placeholder="Business description for listings, SEO, and marketing"
            rows={2}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="phoneNumber">Phone Number</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              id="phoneNumber"
              name="phoneNumber"
              value={formData.phoneNumber || ''}
              onChange={onInputChange}
              placeholder="Enter phone number (e.g., +1 (555) 123-4567)"
              className="pl-10"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="url">Website URL</Label>
          <Input
            id="url"
            name="url"
            value={formData.url || ''}
            onChange={onInputChange}
            placeholder="https://example.com"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            name="address"
            value={formData.address || ''}
            onChange={onInputChange}
            placeholder="Enter business address"
            rows={2}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label htmlFor="latitude">Latitude</Label>
            <Input
              id="latitude"
              name="latitude"
              type="number"
              step="any"
              value={formData.latitude || ''}
              onChange={onInputChange}
              placeholder="e.g. 37.7749"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="longitude">Longitude</Label>
            <Input
              id="longitude"
              name="longitude"
              type="number"
              step="any"
              value={formData.longitude || ''}
              onChange={onInputChange}
              placeholder="e.g. -122.4194"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="business_id">Business ID (Optional)</Label>
          <Input
            id="business_id"
            name="business_id"
            value={formData.business_id || ''}
            onChange={onInputChange}
            placeholder="Enter business identifier"
          />
        </div>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">Cancel</Button>
        </DialogClose>
        <Button type="submit">
          {formMode === 'create' ? 'Create Business' : 'Update Business'}
        </Button>
      </DialogFooter>
    </form>
  );
} 