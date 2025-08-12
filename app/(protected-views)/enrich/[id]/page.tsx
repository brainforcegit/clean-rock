"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Users, Mail, CheckCircle2, Clock, AlertTriangle, Send, ArrowUpRight, ExternalLink, RefreshCw } from "lucide-react";
import { LeadContactForm } from "../components/lead-contact-form";
import { LeadEnrichment } from "../components/lead-enrichment";
import { LeadHistory } from "../components/lead-history";
import { toast } from "@/components/hooks/use-toast";
import { mockLeads } from "../data/mock-data";

// Define the Lead type to match our mock data
interface Lead {
  id: string;
  name: string;
  email: string;
  company: string;
  title?: string;
  phone?: string;
  position?: string;
  signupDate: string;
  abandonedStep: string;
  status: string;
  linkedin?: string;
  twitter?: string | null;
  recentActivity?: string;
  enriched: boolean;
  recoveryProbability: number;
  potentialValue: number;
  leadSource?: string;
  notes?: string;
  history?: Array<{
    date: string;
    action: string;
    description: string;
  }>;
  company_size?: string;
  industry?: string;
}

// Create a lookup object from mockLeads for faster access
const mockLeadData = mockLeads.reduce((acc, lead) => {
  acc[lead.id] = {
    ...lead,
    // Ensure these fields exist
    phone: lead.phone || "+1 (555) 123-4567",
    position: lead.position || lead.title || "Unknown Position",
    leadSource: lead.leadSource || "Website Visit",
    notes: lead.notes || "No additional notes"
  };
  return acc;
}, {} as Record<string, Lead>);

const LeadDetailPage = () => {
  const router = useRouter();
  const params = useParams();
  const leadId = params?.id as string;
  
  const [lead, setLead] = useState<Lead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("details");
  const [isEnriching, setIsEnriching] = useState(false);
  
  useEffect(() => {
    // Simulate API call to fetch lead data
    const fetchLeadData = async () => {
      setIsLoading(true);
      
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Get lead from mock data
        const leadData = mockLeadData[leadId];
        
        if (leadData) {
          setLead(leadData);
        } else {
          // Handle non-existent lead
          toast({
            title: "Lead Not Found",
            description: "The requested lead could not be found.",
            variant: "destructive"
          });
          router.push("/enrich");
        }
      } catch (error) {
        console.error("Error fetching lead:", error);
        toast({
          title: "Error",
          description: "Failed to load lead information.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    if (leadId) {
      fetchLeadData();
    }
  }, [leadId, router]);
  
  const handleEnrichContact = () => {
    setIsEnriching(true);
    
    // Simulate API call for enrichment
    setTimeout(() => {
      setIsEnriching(false);
      
      // Update lead with enriched data
      setLead(prevLead => {
        if (!prevLead) return null;
        
        return {
          ...prevLead,
          position: prevLead.position || "Marketing Director",
          phone: prevLead.phone || "+1 (555) 123-4567",
          linkedin: prevLead.linkedin || `linkedin.com/in/${prevLead.name.toLowerCase().replace(' ', '')}`,
          twitter: prevLead.twitter || `twitter.com/${prevLead.name.toLowerCase().replace(' ', '')}`,
          company_size: "50-100 employees",
          industry: "Technology",
          enriched: true,
          history: [
            { 
              date: new Date().toISOString(), 
              action: "Contact Enriched", 
              description: "Lead data enriched from social profiles" 
            },
            ...(prevLead.history || [])
          ]
        };
      });
      
      toast({
        title: "Contact Enriched",
        description: "The lead's profile has been updated with additional information.",
      });
      
      // Switch to enrichment tab to show the new data
      setActiveTab("enrichment");
    }, 2000);
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Recovered':
        return (
          <Badge className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Recovered
          </Badge>
        );
      case 'Responded':
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200">
            <Clock className="w-3 h-3 mr-1" />
            Responded
          </Badge>
        );
      case 'Email Sent':
        return (
          <Badge className="bg-gray-50 text-gray-700 border-gray-200">
            <Mail className="w-3 h-3 mr-1" />
            Email Sent
          </Badge>
        );
      case 'Not Contacted':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Not Contacted
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {status}
          </Badge>
        );
    }
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Button variant="ghost" onClick={() => router.push("/enrich")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Leads
            </Button>
          </div>
        </div>
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }
  
  if (!lead) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Button variant="ghost" onClick={() => router.push("/enrich")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Leads
            </Button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Lead Not Found</h2>
            <p className="text-gray-500 mb-4">The requested lead could not be found or has been deleted.</p>
            <Button onClick={() => router.push("/enrich")}>Return to Leads</Button>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={() => router.push("/enrich")}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Leads
              </Button>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleEnrichContact}
                disabled={isEnriching || lead.enriched}
              >
                {isEnriching ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Enriching...
                  </>
                ) : lead.enriched ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Enriched
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="mr-2 h-4 w-4" />
                    Enrich Contact
                  </>
                )}
              </Button>
              
              <Button size="sm">
                <Mail className="mr-2 h-4 w-4" />
                Contact Lead
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Lead Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">{lead.name}</h1>
              <div className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:space-x-4">
                <div className="text-sm text-gray-500">{lead.email}</div>
                {lead.phone && <div className="text-sm text-gray-500">{lead.phone}</div>}
              </div>
              <div className="mt-2 flex items-center space-x-2">
                <Badge variant="outline" className="text-xs">
                  {lead.company}
                </Badge>
                {lead.position && (
                  <Badge variant="outline" className="text-xs">
                    {lead.position}
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="mt-4 md:mt-0 flex flex-col items-start md:items-end space-y-2">
              {getStatusBadge(lead.status)}
              <div className="text-sm text-gray-500">
                Added {formatDate(lead.signupDate)}
              </div>
              <div className="flex items-baseline">
                <span className="text-lg font-semibold text-gray-900">${lead.potentialValue.toLocaleString()}</span>
                <span className="ml-1 text-sm text-gray-500">potential value</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="border-b border-gray-200 bg-transparent p-0 h-auto">
              <TabsTrigger 
                value="details" 
                className="border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent bg-transparent text-gray-500 data-[state=active]:text-blue-600 rounded-none px-4 py-3"
              >
                Details
              </TabsTrigger>
              <TabsTrigger 
                value="contact"
                className="border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent bg-transparent text-gray-500 data-[state=active]:text-blue-600 rounded-none px-4 py-3"
              >
                Contact
              </TabsTrigger>
              <TabsTrigger 
                value="enrichment"
                className="border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent bg-transparent text-gray-500 data-[state=active]:text-blue-600 rounded-none px-4 py-3"
              >
                Enrichment
              </TabsTrigger>
              <TabsTrigger 
                value="history"
                className="border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent bg-transparent text-gray-500 data-[state=active]:text-blue-600 rounded-none px-4 py-3"
              >
                History
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="details" className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Lead Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Abandoned Step</dt>
                    <dd className="mt-1 text-sm text-gray-900">{lead.abandonedStep}</dd>
                  </div>
                  
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Recovery Probability</dt>
                    <dd className="mt-1">
                      <div className="flex items-center">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 w-20 mr-3">
                          <div 
                            className={`h-2 rounded-full ${
                              lead.recoveryProbability > 80 
                                ? "bg-green-500" 
                                : lead.recoveryProbability > 60 
                                ? "bg-yellow-500" 
                                : "bg-red-500"
                            }`}
                            style={{ width: `${lead.recoveryProbability}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900">{lead.recoveryProbability}%</span>
                      </div>
                    </dd>
                  </div>
                  
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Potential Value</dt>
                    <dd className="mt-1 text-sm text-gray-900">${lead.potentialValue.toLocaleString()}</dd>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Lead Source</dt>
                    <dd className="mt-1 text-sm text-gray-900">{lead.leadSource}</dd>
                  </div>
                  
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Notes</dt>
                    <dd className="mt-1 text-sm text-gray-900">{lead.notes}</dd>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="contact">
            <div className="bg-white rounded-lg border border-gray-200">
              <LeadContactForm lead={lead} />
            </div>
          </TabsContent>
          
          <TabsContent value="enrichment">
            <div className="bg-white rounded-lg border border-gray-200">
              <LeadEnrichment lead={lead} isEnriching={isEnriching} />
            </div>
          </TabsContent>
          
          <TabsContent value="history">
            <div className="bg-white rounded-lg border border-gray-200">
              <LeadHistory lead={lead} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default LeadDetailPage; 