"use client";

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  MapPin,
  Building,
  CheckCircle,
  ArrowRight,
  Star,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { LeadsService } from '@/lib/api/generated';
import type { DemoLeadsResponse, DemoLead } from '@/lib/api/generated';
import { toast } from 'sonner';

// Interface for table data
interface Lead {
  name: string;
  company: string;
  title: string;
  location: string;
  phone: string;
  url: string;
  email: string;
  desc: string;
}

export function LeadsPreviewInterface() {
  const [demoLeads, setDemoLeads] = useState<Lead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [totalDemoResults, setTotalDemoResults] = useState(0);

  // Function to map API response to table format
  const mapDemoLeadToTableLead = (apiLead: DemoLead): Lead => ({
    name: apiLead.full_name || 'Unknown',
    company: apiLead.company || apiLead.business_name || 'Unknown Company',
    title: apiLead.job_title || 'Unknown Title',
    location: apiLead.location || apiLead.address || 'Unknown Location', 
    phone: apiLead.phone || 'XXX-XXX-XXXX',
    url: apiLead.url || apiLead.website || 'https://example.com',
    email: apiLead.email || 'example@company.com',
    desc: apiLead.description || 'No description available.'
  });

  // Fetch demo leads from API
  const fetchDemoLeads = async () => {
    setIsLoadingLeads(true);
    try {
      // Use default location and count for preview
      const location = "Austin, TX";
      const demoCount = 5;
      const response: DemoLeadsResponse = await LeadsService.getDemoLeads(location, demoCount);
      
      console.log("Fetched Demo Leads for Preview Interface", response);

      if (response.leads) {
        const mappedLeads = response.leads.map(mapDemoLeadToTableLead);
        setDemoLeads(mappedLeads);
        setTotalDemoResults(response.total_count || mappedLeads.length);
      } else {
        setDemoLeads([]);
        setTotalDemoResults(0);
      }
    } catch (error) {
      console.error('Error fetching demo leads:', error);
      // Fallback to empty state or show error message
      setDemoLeads([]);
      setTotalDemoResults(0);
      toast.error('Failed to load demo leads');
    } finally {
      setIsLoadingLeads(false);
    }
  };

  // Fetch demo leads on component mount
  useEffect(() => {
    fetchDemoLeads();
  }, []);

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Demo Filters Section */}
      <div className="w-1/4 min-w-[300px]">
        <Card className="bg-gray-50/70 sticky top-4 overflow-hidden shadow-md">
          <CardContent className="p-4 space-y-5">
            {/* Example Search Demo */}
            <div className="space-y-3 pb-4 border-b border-gray-200">
              <h4 className="text-sm font-medium text-gray-900">Example Search</h4>
              <div className="bg-blue-50/50 rounded-lg p-3 border border-blue-200">
                <p className="text-sm text-gray-800 italic">
                  "Find marketing agencies in Austin"
                </p>
              </div>
              <p className="text-xs text-gray-600">
                Search results will show businesses matching your criteria with contact information
              </p>
            </div>

            {/* Sample Filters */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium flex items-center">
                  <MapPin className="h-4 w-4 text-gray-500 mr-2" />
                  Location
                </h4>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-blue-50 text-blue-600 hover:bg-blue-100 py-1 px-2">
                  Austin, TX
                </Badge>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium flex items-center">
                  <Building className="h-4 w-4 text-gray-500 mr-2" />
                  Industries
                </h4>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-green-50 text-green-600 hover:bg-green-100 py-1 px-2">
                  Marketing & Advertising
                </Badge>
              </div>
            </div>

            {/* Feature Highlights */}
            <div className="space-y-3 pt-3 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-900">Features</h4>
              <div className="space-y-2 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  <span>Verified contact information</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  <span>Business details & descriptions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  <span>Export to CSV</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  <span>Real-time search results</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Demo Results Table */}
      <div className="md:w-3/5 lg:w-2/3 overflow-hidden">
        <Card className="shadow-md">
          <div className="relative">
            {/* Header */}
            <div className="bg-white border-b p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Preview Results
                  </h3>
                  <p className="text-sm text-gray-600">
                    See what your search results will look like
                  </p>
                </div>
                <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200">
                  Demo Data
                </Badge>
              </div>
              
              <div className="mt-3 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-md inline-block">
                Preview showing {demoLeads.length} of {totalDemoResults.toLocaleString()}+ estimated results
              </div>
            </div>

            {/* Loading State */}
            {isLoadingLeads ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Loading demo leads...</span>
              </div>
            ) : (
              <>
                {/* Table Header */}
                <div className="bg-gray-50 border-b">
                  <div className="min-w-[900px]">
                    <div className="grid grid-cols-9 gap-3 py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <div className="col-span-1">Name</div>
                      <div className="col-span-1">Company</div>
                      <div className="col-span-1">Title</div>
                      <div className="col-span-1">Location</div>
                      <div className="col-span-1">Phone</div>
                      <div className="col-span-1">Website</div>
                      <div className="col-span-1">Email</div>
                      <div className="col-span-2">Description</div>
                    </div>
                  </div>
                </div>

                {/* Demo Table Rows */}
                <div className="min-w-[900px]">
                  {demoLeads.map((lead, index) => (
                    <div
                      key={index}
                      className={`grid grid-cols-9 gap-3 py-4 px-6 border-b hover:bg-gray-50 transition-colors ${
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'
                      }`}
                    >
                      <div className="text-sm font-medium truncate overflow-hidden col-span-1">{lead.name}</div>
                      <div className="text-sm col-span-1 overflow-hidden">
                        <span className="truncate block">{lead.company}</span>
                      </div>
                      <div className="text-sm truncate overflow-hidden col-span-1">{lead.title}</div>
                      <div className="text-sm truncate overflow-hidden col-span-1">{lead.location}</div>
                      <div className="text-sm truncate overflow-hidden col-span-1 blur-sm select-none pointer-events-none">{lead.phone}</div>
                      <div className="text-sm text-blue-600 truncate overflow-hidden col-span-1 blur-sm select-none pointer-events-none">
                        {lead.url}
                      </div>
                      <div className="text-sm truncate overflow-hidden col-span-1 blur-sm select-none pointer-events-none">{lead.email}</div>
                      <div className="text-sm col-span-2 overflow-hidden blur-sm select-none pointer-events-none">
                        <span className="line-clamp-2 text-gray-600">{lead.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Call-to-Action Overlay */}
            <div className="absolute inset-0 bg-white/20 backdrop-blur-0 flex items-center justify-center">
              <div className="text-center max-w-md mx-auto p-8">
                <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
                  <Search className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    Ready to find your leads?
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Create your first search to unlock detailed contact information and start connecting with potential customers.
                  </p>
                  <div className="space-y-3">
                    <Link href="/leads/search">
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3">
                        <Search className="h-5 w-5 mr-2" />
                        Create Your First Search
                        <ArrowRight className="h-5 w-5 ml-2" />
                      </Button>
                    </Link>
                    <p className="text-xs text-gray-500">
                      Start with our free trial
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
} 