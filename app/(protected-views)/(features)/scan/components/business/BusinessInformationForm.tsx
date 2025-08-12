"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { toast } from "@/components/hooks/use-toast";
import axios from '@/lib/axios';
import { ChevronUp, ChevronDown, AlertCircle, ChevronRight } from "lucide-react";

interface BusinessDetails {
  name: string;
  address: string;
  phone_number: string;
  website: string;
  follow_nofollow: string;
  description: string;
  business_hours?: string;
  latitude?: number;
  longitude?: number;
}

interface BusinessHoursState {
  [day: string]: {
    open: string;
    close: string;
    isClosed: boolean;
  };
}

interface BusinessInformationFormProps {
  businessId?: string;
  initialData?: Partial<BusinessDetails>;
  onSave?: (businessData: BusinessDetails) => void;
  onToggle?: () => void;
  isExpanded?: boolean;
  showAlert?: boolean;
  onTestModeClick?: () => void;
}

const timeOptions = () => {
  const options = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const period = hour >= 12 ? "PM" : "AM";
      const displayHour = hour % 12 === 0 ? 12 : hour % 12;
      const formattedTime = `${displayHour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')} ${period}`;
      options.push(formattedTime);
    }
  }
  return options;
};

const parseBusinessHours = (hoursString: string | undefined): BusinessHoursState => {
  const defaultState: BusinessHoursState = {
    Monday: { open: "09:00 AM", close: "05:00 PM", isClosed: false },
    Tuesday: { open: "09:00 AM", close: "05:00 PM", isClosed: false },
    Wednesday: { open: "09:00 AM", close: "05:00 PM", isClosed: false },
    Thursday: { open: "09:00 AM", close: "05:00 PM", isClosed: false },
    Friday: { open: "09:00 AM", close: "05:00 PM", isClosed: false },
    Saturday: { open: "09:00 AM", close: "05:00 PM", isClosed: true },
    Sunday: { open: "09:00 AM", close: "05:00 PM", isClosed: true }
  };
  
  if (!hoursString) return defaultState;
  
  try {
    const dayMap: Record<string, string> = {
      'Mo': 'Monday',
      'Tu': 'Tuesday',
      'We': 'Wednesday',
      'Th': 'Thursday',
      'Fr': 'Friday',
      'Sa': 'Saturday',
      'Su': 'Sunday'
    };
    
    const result = {...defaultState};
    
    const groups = hoursString.split(',').map(s => s.trim());
    
    for (const group of groups) {
      const [daysStr, hoursStr] = group.split(' ');
      
      if (!daysStr || !hoursStr) continue;
      
      let days: string[] = [];
      if (daysStr.includes('-')) {
        const [start, end] = daysStr.split('-');
        const allDays = Object.keys(dayMap);
        const startIdx = allDays.indexOf(start);
        const endIdx = allDays.indexOf(end);
        
        if (startIdx >= 0 && endIdx >= 0) {
          const dayAbbrs = allDays.slice(startIdx, endIdx + 1);
          days = dayAbbrs.map(abbr => dayMap[abbr]);
        }
      } else {
        if (dayMap[daysStr]) {
          days = [dayMap[daysStr]];
        }
      }
      
      if (hoursStr === 'Closed') {
        days.forEach(day => {
          result[day] = {...result[day], isClosed: true};
        });
      } else if (hoursStr.includes('-')) {
        const [openTime, closeTime] = hoursStr.split('-');
        
        const formatTime = (timeStr: string) => {
          let [hour, minute] = timeStr.split(':').map(Number);
          const period = hour >= 12 ? 'PM' : 'AM';
          hour = hour % 12 || 12;
          return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')} ${period}`;
        };
        
        days.forEach(day => {
          result[day] = {
            open: formatTime(openTime),
            close: formatTime(closeTime),
            isClosed: false
          };
        });
      }
    }
    
    return result;
  } catch (error) {
    console.error("Error parsing business hours:", error);
    return defaultState;
  }
};

const formatBusinessHours = (hours: BusinessHoursState): string => {
  const dayAbbreviations: Record<string, string> = {
    Monday: 'Mo',
    Tuesday: 'Tu',
    Wednesday: 'We',
    Thursday: 'Th',
    Friday: 'Fr',
    Saturday: 'Sa',
    Sunday: 'Su'
  };

  let result = '';
  let currentGroup: string[] = [];
  let currentHours = '';

  Object.entries(hours).forEach(([day, { open, close, isClosed }], index, array) => {
    const dayAbbr = dayAbbreviations[day];
    const hoursString = isClosed ? 'Closed' : `${open.replace(' AM', '').replace(' PM', '')}-${close.replace(' AM', '').replace(' PM', '')}`;
    
    if (index === 0 || hoursString !== currentHours) {
      if (currentGroup.length > 0) {
        const groupStr = currentGroup.length === 1 
          ? currentGroup[0] 
          : `${currentGroup[0]}-${currentGroup[currentGroup.length - 1]}`;
        result += (result ? ', ' : '') + groupStr + ' ' + currentHours;
      }
      
      currentGroup = [dayAbbr];
      currentHours = hoursString;
    } else {
      currentGroup.push(dayAbbr);
    }
    
    if (index === array.length - 1) {
      const groupStr = currentGroup.length === 1 
        ? currentGroup[0] 
        : `${currentGroup[0]}-${currentGroup[currentGroup.length - 1]}`;
      result += (result ? ', ' : '') + groupStr + ' ' + currentHours;
    }
  });

  return result;
};


export function BusinessInformationForm({ 
  businessId, 
  initialData, 
  onSave,
  onToggle,
  isExpanded = true,
  showAlert = false,
  onTestModeClick
}: BusinessInformationFormProps) {
  // Remove the default phone number initialization and use initialData directly
  const [formData, setFormData] = useState<Partial<BusinessDetails>>(initialData || {});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [businessHours, setBusinessHours] = useState<BusinessHoursState>(
    parseBusinessHours(initialData?.business_hours)
  );
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Remove social media functions
  
  const handleFollowNofollow = (value: string) => {
    setFormData(prev => ({
      ...prev,
      follow_nofollow: value
    }));
  };
  
  const handleBusinessHourChange = (day: string, field: 'open' | 'close', value: string) => {
    setBusinessHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
    
    const formattedHours = formatBusinessHours({
      ...businessHours,
      [day]: {
        ...businessHours[day],
        [field]: value
      }
    });
    
    setFormData(prev => ({
      ...prev,
      business_hours: formattedHours
    }));
  };
  
  const toggleDayClosed = (day: string, isClosed: boolean) => {
    setBusinessHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        isClosed
      }
    }));
    
    const formattedHours = formatBusinessHours({
      ...businessHours,
      [day]: {
        ...businessHours[day],
        isClosed
      }
    });
    
    setFormData(prev => ({
      ...prev,
      business_hours: formattedHours
    }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const requiredFields = ['name', 'address', 'phone_number', 'description'];
    const missingFields = requiredFields.filter(field => !formData[field as keyof BusinessDetails]);
    
    if (!formData.description) {
      toast({
        title: "Business Description Required",
        description: "Please provide a complete business description before submitting. This information is required for creating citations.",
        variant: "destructive"
      });
      return;
    } else if (missingFields.length > 0) {
      toast({
        title: "Missing Required Fields",
        description: `Please fill out: ${missingFields.join(', ')}`,
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      let response;
      if (businessId) {
        const payload = {
          business_details: formData,
          status: "ACTIVE"
        };
        response = await axios.put(`/citations/business/${businessId}/`, payload);
      } else {
        const payload = {
          business_details: formData,
          status: "ACTIVE"
        };
        response = await axios.post(`/citations/business/`, payload);
      }
      
      toast({
        title: "Success",
        description: "Business information saved successfully!"
      });
      
      const updatedBusinessDetails = response.data.business_details || formData;
      setFormData(updatedBusinessDetails);
      
      if (onSave) {
        onSave(updatedBusinessDetails as BusinessDetails);
      }
      
      return response.data;
    } catch (error) {
      console.error("Error saving business info:", error);
      toast({
        title: "Error",
        description: "Failed to save business information. Please try again.",
        variant: "destructive"
      });
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const isFormComplete = () => {
    const requiredFields = ['name', 'address', 'phone_number', 'description'];
    return requiredFields.every(field => !!formData[field as keyof BusinessDetails]);
  };
  
  const handleDelete = async () => {
    if (!businessId) return;
    
    setIsDeleting(true);
    try {
      // Change from DELETE to POST request with body
      await axios.post('/citations/business/delete_all_citations/', {
        business_uuid: businessId
      });
      
      toast({
        title: "Business Deleted",
        description: "Your business and all associated citations have been scheduled for deletion."
      });
      
      // Redirect to citations page
      window.location.href = '/citations';
    } catch (error: any) {
      console.error("Error deleting business:", error);
      // Handle rate limit error specifically
      if (error.response?.status === 429) {
        toast({
          title: "Daily Limit Reached",
          description: error.response.data.error,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Error",
          description: error.response?.data?.error || "Failed to delete business. Please try again.",
          variant: "destructive"
        });
      }
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <Card className="w-full">
      {showAlert && (
        <Alert 
          className="mb-0 bg-amber-50 border-amber-200 cursor-pointer hover:bg-amber-100/50 transition-colors border-b rounded-t-lg rounded-b-none"
          onClick={onToggle}
        >
          <div className="flex items-start justify-between w-full">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 mr-2" />
              <div>
                <AlertTitle className="text-amber-700">
                  Complete Your Business Information
                </AlertTitle>
                <AlertDescription className="text-amber-600 mt-1">
                  We will use this information to create citations for your business.
                  <br />
                  (Enable Test Mode button in the top right to create citations without business information.)
                </AlertDescription>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.location.href = '/upgrade';
                    }}
                  >
                    Upgrade Plan
                  </Button>
                  <Button 
                    variant="outline" 
                    className="border-orange-300 text-orange-600 hover:bg-orange-50"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTestModeClick?.();
                    }}
                  >
                    Test Mode
                  </Button>
                </div>
              </div>
            </div>
            <div className="text-amber-700">
              {isExpanded ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </div>
          </div>
        </Alert>
      )}
      <CardHeader className={showAlert ? "border-t-0 rounded-t-none" : ""}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={onToggle}>
            <CardTitle className="text-lg">Business Information</CardTitle>
            {onToggle && (
              isExpanded ? 
                <ChevronUp className="h-5 w-5 text-gray-500" /> : 
                <ChevronDown className="h-5 w-5 text-gray-500" />
            )}
          </div>
        </div>
      </CardHeader>
      {isExpanded && <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Business Name *</Label>
            <Input
              id="name"
              name="name"
              value={formData.name || ""}
              onChange={handleChange}
              placeholder="Acme Corporation"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="address">Business Address *</Label>
            <Input
              id="address"
              name="address"
              value={formData.address || ""}
              onChange={handleChange}
              placeholder="123 Main St, City, State, ZIP"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="phone_number">Phone Number *</Label>
            <Input
              id="phone_number"
              name="phone_number"
              value={formData.phone_number || ""}
              onChange={handleChange}
              placeholder="(555) 123-4567"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="website">Business Website URL (Optional)</Label>
            <Input
              id="website"
              name="website"
              value={formData.website || ""}
              onChange={handleChange}
              placeholder="https://www.example.com"
            />
          </div>
          
          <div className="space-y-2">
            <Label>Link Type *</Label>
            <div className="flex space-x-4">
              <div className="flex items-center space-x-2">
                <input 
                  type="radio" 
                  id="naked"
                  name="follow_nofollow"
                  value="naked"
                  checked={formData.follow_nofollow === "naked"}
                  onChange={() => handleFollowNofollow("naked")}
                />
                <Label htmlFor="naked" className="cursor-pointer">Naked</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input 
                  type="radio" 
                  id="follow"
                  name="follow_nofollow"
                  value="follow"
                  checked={formData.follow_nofollow === "follow"}
                  onChange={() => handleFollowNofollow("follow")}
                />
                <Label htmlFor="follow" className="cursor-pointer">Follow</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input 
                  type="radio" 
                  id="nofollow"
                  name="follow_nofollow"
                  value="nofollow"
                  checked={formData.follow_nofollow === "nofollow"}
                  onChange={() => handleFollowNofollow("nofollow")}
                />
                <Label htmlFor="nofollow" className="cursor-pointer">NoFollow</Label>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Business Description *</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description || ""}
              onChange={handleChange}
              placeholder="Required: Provide a detailed description of your business..."
              rows={4}
              required
              className={!formData.description ? "border-red-300 focus:border-red-500" : ""}
            />
          </div>
          
          {/* Business hours section commented out
          <div className="space-y-4">
            <Label>Business Hours</Label>
            {Object.entries(businessHours).map(([day, hours]) => (
              <div key={day} className="flex items-center space-x-4">
                <div className="w-32">{day}</div>
                
                {!hours.isClosed ? (
                  <>
                    <Select 
                      value={hours.open} 
                      onValueChange={(value) => handleBusinessHourChange(day, 'open', value)}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue placeholder="Opening time" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeOptions().map((time) => (
                          <SelectItem key={`${day}-open-${time}`} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <span>to</span>
                    
                    <Select 
                      value={hours.close} 
                      onValueChange={(value) => handleBusinessHourChange(day, 'close', value)}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue placeholder="Closing time" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeOptions().map((time) => (
                          <SelectItem key={`${day}-close-${time}`} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                ) : (
                  <div className="text-gray-500">Closed</div>
                )}
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={!hours.isClosed}
                    onCheckedChange={(checked) => toggleDayClosed(day, !checked)}
                  />
                  <Label className="cursor-pointer">Open</Label>
                </div>
              </div>
            ))}
          </div>
          */}
          
          <div className="pt-4">
            <Button 
              type="submit" 
              className="w-full"
              disabled={isSubmitting || !isFormComplete()}
            >
              {isSubmitting ? "Saving..." : "Save Business Information"}
            </Button>
          </div>

          {/* {businessId && (
            <div className="mt-8 pt-8 border-t border-red-200">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium text-red-700">Danger Zone</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Once you delete a business, there is no going back. Please be certain.
                  </p>
                </div>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full"
                      onClick={(e) => e.preventDefault()} // Prevent form submission
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete Business"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the business
                        and all associated data. This includes all citations generated for this business.
                        If this business has an active subscription or paid services, please cancel them first.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handleDelete} 
                        className="bg-red-600 hover:bg-red-700"
                        disabled={isDeleting}
                      >
                        {isDeleting ? "Deleting..." : "Yes, delete business"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          )} */}
        </form>
      </CardContent>}
    </Card>
  );
}
