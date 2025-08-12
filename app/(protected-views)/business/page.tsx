"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building, Search, Plus, Loader2, Trash2, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { BusinessService } from '@/lib/api/generated/services/BusinessService';
import { OpenAPI } from '@/lib/api/generated';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { AddBusinessModal } from './components/AddBusinessModal';
import { decodeBusinessName } from '@/lib/utils/decode-helpers';
import { NewReleaseNotification } from './components/NewReleaseNotification';

export default function BusinessPage() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<UnifiedBusiness[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');


  useEffect(() => {
    fetchBusinesses();
  }, []);



  const fetchBusinesses = async () => {
    setIsLoading(true);
    try {
      console.log('Fetching businesses from:', '/business/api/businesses/');
      console.log('OpenAPI.BASE configured as:', OpenAPI.BASE);
      
      const response = await BusinessService.businessApiBusinessesList();
      console.log('API response:', response);
      console.log('Response results:', response.results);
      
      setBusinesses(response.results || []);
      
      if (!response.results || response.results.length === 0) {
        console.warn('No businesses returned from API');
      } else {
        console.log(`Successfully loaded ${response.results.length} businesses`);
      }
    } catch (error) {
      console.error("Error fetching businesses:", error);
      console.error("Error details:", {
        message: error instanceof Error ? error.message : 'Unknown error',
        openApiBase: OpenAPI.BASE,
        timestamp: new Date().toISOString()
      });
      
      let errorMessage = "Failed to fetch businesses. Please try again.";
      if (error instanceof Error) {
        if (error.message.includes('API configuration')) {
          errorMessage = "API configuration issue. Please refresh the page.";
        } else if (error.message.includes('Network')) {
          errorMessage = "Network error. Please check your connection and try again.";
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBusinessAdded = async (newBusiness: UnifiedBusiness) => {
    console.log('New business added with phone number:', newBusiness.phoneNumber);
    setIsModalOpen(false);
    toast({
      title: "Success",
      description: "Business added successfully!",
    });
    await fetchBusinesses();
  };

  const handleDeleteBusiness = async (businessId: string) => {
    try {
      await BusinessService.businessApiBusinessesDestroy(businessId);
      setBusinesses(businesses.filter(b => b.uuid !== businessId));
      toast({
        title: "Success",
        description: "Business deleted successfully!",
      });
    } catch (error) {
      console.error("Error deleting business:", error);
      toast({
        title: "Error",
        description: "Failed to delete business. Please try again.",
        variant: "destructive",
      });
    }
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

  const filteredBusinesses = businesses.filter(business =>
    business.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    business.url?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    business.address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <NewReleaseNotification />
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Businesses</h1>
          <p className="text-gray-600 mt-1">Manage your business listings and information</p>
        </div>
        <Button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Business
        </Button>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search businesses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm ? 'No businesses found' : 'No businesses yet'}
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm 
                ? 'Try adjusting your search terms'
                : 'Get started by adding your first business'
              }
            </p>
            {!searchTerm && (
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Business
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBusinesses.map((business) => (
            <div key={business.uuid} className="relative">
              <Card 
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => router.push(`/business/${business.uuid}`)}
              >
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-900 line-clamp-2">
                    {decodeBusinessName(business.name) || 'Unnamed Business'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {business.address && (
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {business.address}
                    </p>
                  )}
                  {business.url && (
                    <a
                      href={business.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:text-blue-800 underline block truncate"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {business.url}
                    </a>
                  )}
                  <div className="flex justify-start items-center pt-2">
                    <Badge variant="secondary" className="text-xs">
                      Active
                    </Badge>
                  </div>
                  
                  <div className="border-t pt-3 mt-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Sparkles className="h-4 w-4 text-gray-400" />
                        <Label className="text-sm font-medium text-gray-500">
                          AI GBP agent
                        </Label>
                      </div>
                      <Switch
                        disabled={true}
                        checked={false}
                        className="opacity-50"
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      Coming soon - Advanced AI automation
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteBusiness(business.uuid!);
                }}
                className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50 bg-white/80 backdrop-blur-sm"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <AddBusinessModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onBusinessAdded={handleBusinessAdded}
      />
    </div>
  );
}
