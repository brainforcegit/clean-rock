"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Save, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useCampaigns } from '../logic/useCampaigns';
import BusinessAutocomplete from './BusinessAutocomplete';
import PaywallAlert from './PaywallAlert';
import { isSubscriptionError } from '../utils/errorUtils';
import UpgradeModal from './UpgradeModal';
import type { ReviewCampaign, ReviewCampaignRequest } from '@/lib/api/generated';
import { ReviewCampaignStatusEnum } from '@/lib/api/generated';

interface CampaignFormProps {
  campaign?: ReviewCampaign;
  onClose: () => void;
  onCampaignCreated?: (campaign: ReviewCampaign) => void;
}

export default function CampaignForm({ campaign, onClose, onCampaignCreated }: CampaignFormProps) {
  const { createCampaign, updateCampaign, loading, error, clearError } = useCampaigns();
  
  // Form state
  const [formData, setFormData] = useState<Partial<ReviewCampaignRequest>>({
    name: campaign?.name || '',
    review_url: campaign?.review_url || '',
    business_name: campaign?.business_name || '',
    business_address: campaign?.business_address || '',
    business_phone: campaign?.business_phone || '',
    business_website: campaign?.business_website || '',
    place_id: campaign?.place_id || '',
    status: campaign?.status || ReviewCampaignStatusEnum.ACTIVE,
    test_mode: campaign?.test_mode || false
  });
  
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [testMode, setTestMode] = useState(campaign?.test_mode || false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isBusinessDetailsExpanded, setIsBusinessDetailsExpanded] = useState(false);

  // Watch for subscription errors and show modal
  useEffect(() => {
    if (error && isSubscriptionError(error)) {
      setShowUpgradeModal(true);
      clearError(); // Clear the form error since we're showing modal
    }
  }, [error, clearError]);

  const handleInputChange = (field: keyof ReviewCampaignRequest, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear validation error when user starts typing
    if (validationErrors[field]) {
      setValidationErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleBusinessSelect = (businessData: Partial<ReviewCampaignRequest>) => {
    setFormData(prev => ({ ...prev, ...businessData }));
    // Clear validation errors for fields that were auto-filled
    const fieldsToUpdate = ['business_name', 'business_address', 'business_phone', 'business_website', 'review_url'];
    setValidationErrors(prev => {
      const updated = { ...prev };
      fieldsToUpdate.forEach(field => {
        if (updated[field]) delete updated[field];
      });
      return updated;
    });
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.name?.trim()) {
      errors.name = 'Campaign name is required';
    }
    
    if (!formData.business_name?.trim()) {
      errors.business_name = 'Business name is required';
    }
    
    if (!formData.business_address?.trim()) {
      errors.business_address = 'Business address is required';
    }
    
    if (!formData.review_url?.trim()) {
      errors.review_url = 'Review URL is required';
    } else if (!formData.review_url.startsWith('http')) {
      errors.review_url = 'Please enter a valid URL starting with http:// or https://';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }
    
    try {
      if (campaign) {
        // Update existing campaign
        const result = await updateCampaign(campaign.id, formData);
        if (result) {
          onClose();
        }
      } else {
        // Create new campaign
        const result = await createCampaign(formData as ReviewCampaignRequest);
        if (result) {
          if (onCampaignCreated) {
            onCampaignCreated(result);
          } else {
            onClose();
          }
        }
      }
    } catch (err) {
      console.error('Error saving campaign:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {campaign ? 'Edit Campaign' : 'New Campaign'}
            </h1>
            <p className="text-slate-600">
              {campaign ? 'Update your review booster campaign' : 'Create a new review booster campaign'}
              {testMode && <span className="text-orange-500 ml-2">(Test data, no emails sent)</span>}
            </p>
          </div>
        </div>
        
        {/* Test Mode Toggle */}
        <div className="flex items-center space-x-2">
          <Switch
            id="testModeToggle"
            checked={testMode}
            onCheckedChange={(checked) => {
              setTestMode(checked);
              setFormData(prev => ({ ...prev, test_mode: checked }));
              
              // Auto-fill test data when enabling test mode
              if (checked) {
                setFormData(prev => ({
                  ...prev,
                  name: prev.name || 'Test Campaign - Demo Business',
                  business_name: prev.business_name || 'Demo Business',
                  business_address: prev.business_address || 'Test Location Address',
                  business_phone: prev.business_phone || '(555) 123-4567',
                  business_website: prev.business_website || 'https://demobusiness.com',
                  review_url: prev.review_url || 'https://search.google.com/local/writereview?placeid=ChIJOfgxjeKxEmsRqXCuDSZQg-k',
                  place_id: prev.place_id || 'ChIJOfgxjeKxEmsRqXCuDSZQg-k',
                  test_mode: true
                }));
              } else {
                // Don't clear data when disabling test mode - keep existing data
                setFormData(prev => ({ ...prev, test_mode: false }));
              }
            }}
            className={testMode ? "data-[state=checked]:bg-orange-400" : ""}
          />
          <Label 
            htmlFor="testModeToggle" 
            className={`text-sm ${testMode ? "text-orange-500" : ""}`}
          >
            ✨ Test Mode
          </Label>
        </div>
        
      </div>

      {/* Error Display - Non-subscription errors only */}
      {error && !isSubscriptionError(error) && (
        <div className="flex items-center space-x-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearError}
            className="text-red-700 hover:text-red-800 ml-auto"
          >
            Dismiss
          </Button>
        </div>
      )}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-slate-900">Campaign Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Campaign Name */}
          <div className="space-y-2">
            <Label htmlFor="campaign-name">Campaign Name *</Label>
            <Input
              id="campaign-name"
              value={formData.name || ''}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="e.g., Happy Customer Follow-up"
              className={`border-slate-200 ${validationErrors.name ? 'border-red-300' : ''}`}
            />
            {validationErrors.name && (
              <p className="text-sm text-red-600">{validationErrors.name}</p>
            )}
          </div>

          {/* Business Information via Google Maps Autocomplete */}
          <BusinessAutocomplete
            onBusinessSelect={handleBusinessSelect}
            placeholder="Search for your business on Google Maps..."
            initialValue={formData.business_name || ''}
            testMode={testMode}
            testBusinessData={testMode ? formData : null}
          />
          
          {/* Collapsible Manual fields for editing */}
          {(formData.business_name || formData.business_address) && (
            <div className="space-y-4 p-4 bg-slate-50 rounded-lg border">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-slate-900">Business Details</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsBusinessDetailsExpanded(!isBusinessDetailsExpanded)}
                  className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700"
                  title={isBusinessDetailsExpanded ? "Collapse details" : "Expand details"}
                >
                  {isBusinessDetailsExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
              
              {isBusinessDetailsExpanded && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="business-name">Business Name *</Label>
                      <Input
                        id="business-name"
                        value={formData.business_name || ''}
                        onChange={(e) => handleInputChange('business_name', e.target.value)}
                        placeholder="Your Business Name"
                        className={`border-slate-200 ${validationErrors.business_name ? 'border-red-300' : ''}`}
                      />
                      {validationErrors.business_name && (
                        <p className="text-sm text-red-600">{validationErrors.business_name}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="business-address">Business Address *</Label>
                    <Input
                      id="business-address"
                      value={formData.business_address || ''}
                      onChange={(e) => handleInputChange('business_address', e.target.value)}
                      placeholder="123 Main Street, City, State 12345"
                      className={`border-slate-200 ${validationErrors.business_address ? 'border-red-300' : ''}`}
                    />
                    {validationErrors.business_address && (
                      <p className="text-sm text-red-600">{validationErrors.business_address}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="business-website">Business Website</Label>
                    <Input
                      id="business-website"
                      value={formData.business_website || ''}
                      onChange={(e) => handleInputChange('business_website', e.target.value)}
                      placeholder="https://yourbusiness.com"
                      className="border-slate-200"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="review-url">Review Platform URL *</Label>
                    <Input
                      id="review-url"
                      value={formData.review_url || ''}
                      onChange={(e) => handleInputChange('review_url', e.target.value)}
                      placeholder="Auto-generated from business selection"
                      className={`border-slate-200 ${validationErrors.review_url ? 'border-red-300' : ''}`}
                    />
                    {validationErrors.review_url && (
                      <p className="text-sm text-red-600">{validationErrors.review_url}</p>
                    )}
                    <p className="text-sm text-slate-500">
                      Review URL is automatically generated when you select a business above
                    </p>
                  </div>
                </div>
              )}
              
              {!isBusinessDetailsExpanded && (
                <p className="text-sm text-slate-500">
                  Click to expand and edit business details manually
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-between pt-6 border-t border-slate-200">
        <Button
          variant="outline"
          onClick={onClose}
          className="border-slate-200 text-slate-600 hover:bg-slate-50"
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          className="bg-blue-600 hover:bg-blue-700 text-white"
          disabled={loading}
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              {campaign ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              {campaign ? 'Update Campaign' : 'Create Campaign'}
            </>
          )}
        </Button>
      </div>
      
      {/* Upgrade Modal */}
      <UpgradeModal 
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        isTestMode={formData.test_mode || false}
        onEnableTestMode={() => {
          setTestMode(true);
          setFormData(prev => ({
            ...prev,
            name: prev.name || 'Test Campaign - Demo Business',
            business_name: prev.business_name || 'Demo Business',
            business_address: prev.business_address || 'Test Location Address',
            business_phone: prev.business_phone || '(555) 123-4567',
            business_website: prev.business_website || 'https://demobusiness.com',
            review_url: prev.review_url || 'https://search.google.com/local/writereview?placeid=ChIJOfgxjeKxEmsRqXCuDSZQg-k',
            place_id: prev.place_id || 'ChIJOfgxjeKxEmsRqXCuDSZQg-k',
            test_mode: true
          }));
        }}
      />
    </div>
  );
}  