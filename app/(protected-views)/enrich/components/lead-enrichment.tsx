"use client";

import React from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LinkedinIcon, TwitterIcon, Globe, Building, Users, MapPin, BriefcaseIcon, RefreshCw, CheckCircle2, Sparkles, TrendingUp, ExternalLink } from "lucide-react";

interface LeadEnrichmentProps {
  lead: any;
  isEnriching: boolean;
}

export function LeadEnrichment({ lead, isEnriching }: LeadEnrichmentProps) {
  const hasEnrichmentData = lead.linkedin || lead.twitter || lead.industry || lead.company_size;
  
  if (isEnriching) {
    return (
      <div className="relative overflow-hidden">
        {/* Animated background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 opacity-50"></div>
        <div className="relative p-8">
          <div className="text-center">
            <div className="relative mx-auto w-20 h-20 mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full animate-pulse"></div>
              <div className="absolute inset-2 bg-white rounded-full flex items-center justify-center">
                <RefreshCw className="h-8 w-8 text-blue-600 animate-spin" />
              </div>
            </div>
            
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Enriching Contact Profile</h3>
            <p className="text-gray-600 max-w-md mx-auto mb-8">
              Our AI is gathering comprehensive information from 50+ data sources to build a complete profile
            </p>
            
            <div className="max-w-lg mx-auto">
              <div className="space-y-4">
                {[
                  { label: "Social Profiles", progress: 85 },
                  { label: "Company Data", progress: 67 },
                  { label: "Contact Information", progress: 42 },
                  { label: "Recent Activity", progress: 23 }
                ].map((item, index) => (
                  <div key={index} className="animate-pulse" style={{ animationDelay: `${index * 200}ms` }}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium text-gray-700">{item.label}</span>
                      <span className="text-gray-500">{item.progress}%</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-1000"
                        style={{ width: `${item.progress}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  if (!hasEnrichmentData) {
    return (
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 opacity-30"></div>
        <div className="relative p-8 text-center">
          <div className="relative mx-auto w-24 h-24 mb-6">
            <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full opacity-20"></div>
            <div className="absolute inset-3 bg-white rounded-full shadow-lg flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-amber-500" />
            </div>
          </div>
          
          <h3 className="text-2xl font-bold text-gray-900 mb-3">Ready to Enrich</h3>
          <p className="text-gray-600 max-w-md mx-auto mb-8">
            This lead hasn't been enriched yet. Unlock comprehensive contact information, social profiles, and company insights with one click.
          </p>
          
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 max-w-sm mx-auto mb-6">
            <h4 className="font-semibold text-gray-900 mb-4">What you'll get:</h4>
            <div className="space-y-3 text-left">
              {[
                { icon: LinkedinIcon, text: "LinkedIn & social profiles", color: "text-blue-600" },
                { icon: Building, text: "Company details & size", color: "text-purple-600" },
                { icon: Users, text: "Contact information", color: "text-green-600" },
                { icon: TrendingUp, text: "Recent activity insights", color: "text-orange-600" }
              ].map((item, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center">
                    <item.icon className={`h-4 w-4 ${item.color}`} />
                  </div>
                  <span className="text-sm text-gray-700">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
          
          <Button size="lg" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg">
            <Sparkles className="mr-2 h-5 w-5" />
            Enrich Contact Now
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-8 p-6">
      {/* Success Header */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl"></div>
        <div className="relative p-6 rounded-2xl border border-green-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-pulse"></div>
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">Profile Enriched Successfully</h3>
                <p className="text-green-700 font-medium">92% data completeness • Enhanced with 15 new data points</p>
              </div>
            </div>
            <Badge className="bg-green-100 text-green-800 border-green-300 px-3 py-1">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Complete
            </Badge>
          </div>
        </div>
      </div>

      {/* Social Profiles Section */}
      {(lead.linkedin || lead.twitter) && (
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <h4 className="text-lg font-bold text-gray-900">Social Presence</h4>
          </div>
          
          <div className="grid gap-4">
            {lead.linkedin && (
              <div className="group relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-5 group-hover:opacity-10 transition-opacity rounded-xl"></div>
                <div className="relative p-6 border border-gray-200 rounded-xl hover:border-blue-300 transition-all duration-200 hover:shadow-md bg-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                        <LinkedinIcon className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-gray-900">{lead.name}</h5>
                        <p className="text-blue-600 font-medium">{lead.linkedin}</p>
                        <p className="text-sm text-gray-500">Professional Network</p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-50">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View Profile
                    </Button>
                  </div>
                </div>
              </div>
            )}
            
            {lead.twitter && (
              <div className="group relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-sky-400 to-sky-500 opacity-5 group-hover:opacity-10 transition-opacity rounded-xl"></div>
                <div className="relative p-6 border border-gray-200 rounded-xl hover:border-sky-300 transition-all duration-200 hover:shadow-md bg-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-sky-100 rounded-xl flex items-center justify-center">
                        <TwitterIcon className="h-6 w-6 text-sky-600" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-gray-900">@{lead.twitter.split('/').pop()}</h5>
                        <p className="text-sky-600 font-medium">{lead.twitter}</p>
                        <p className="text-sm text-gray-500">Social Media</p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="border-sky-200 text-sky-700 hover:bg-sky-50">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View Profile
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Company Intelligence */}
      {(lead.company_size || lead.industry || lead.company_website || lead.company_location) && (
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <Building className="h-5 w-5 text-purple-600" />
            </div>
            <h4 className="text-lg font-bold text-gray-900">Company Intelligence</h4>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lead.company && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl opacity-50"></div>
                <div className="relative p-5 border border-purple-200 rounded-xl bg-white/70 backdrop-blur-sm">
                  <div className="flex items-center space-x-3 mb-3">
                    <Building className="h-5 w-5 text-purple-600" />
                    <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">Company</span>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{lead.company}</p>
                </div>
              </div>
            )}
            
            {lead.industry && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl opacity-50"></div>
                <div className="relative p-5 border border-indigo-200 rounded-xl bg-white/70 backdrop-blur-sm">
                  <div className="flex items-center space-x-3 mb-3">
                    <BriefcaseIcon className="h-5 w-5 text-indigo-600" />
                    <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Industry</span>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{lead.industry}</p>
                </div>
              </div>
            )}
            
            {lead.company_size && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl opacity-50"></div>
                <div className="relative p-5 border border-emerald-200 rounded-xl bg-white/70 backdrop-blur-sm">
                  <div className="flex items-center space-x-3 mb-3">
                    <Users className="h-5 w-5 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Size</span>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{lead.company_size}</p>
                </div>
              </div>
            )}
            
            {lead.company_location && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl opacity-50"></div>
                <div className="relative p-5 border border-orange-200 rounded-xl bg-white/70 backdrop-blur-sm">
                  <div className="flex items-center space-x-3 mb-3">
                    <MapPin className="h-5 w-5 text-orange-600" />
                    <span className="text-xs font-bold text-orange-700 uppercase tracking-wider">Location</span>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{lead.company_location}</p>
                </div>
              </div>
            )}
          </div>
          
          {lead.company_website && (
            <div className="relative group mt-4">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl opacity-70"></div>
              <div className="relative p-6 border border-blue-200 rounded-xl bg-white/80 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <Globe className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">Website</p>
                      <a 
                        href={lead.company_website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-lg font-bold text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        {lead.company_website}
                      </a>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-50">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Visit
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Recent Activity */}
      {lead.engagement_data && lead.engagement_data.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-amber-600" />
            </div>
            <h4 className="text-lg font-bold text-gray-900">Recent Activity</h4>
          </div>
          
          <div className="space-y-3">
            {lead.engagement_data.map((item: any, index: number) => (
              <div key={index} className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl opacity-60 group-hover:opacity-80 transition-opacity"></div>
                <div className="relative p-5 border border-amber-200 rounded-xl bg-white/80 backdrop-blur-sm">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h5 className="font-semibold text-gray-900">{item.title}</h5>
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 text-xs">
                          {item.source}
                        </Badge>
                      </div>
                      <p className="text-gray-600 text-sm leading-relaxed">{item.description}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-xs font-medium text-amber-700">
                        {new Date(item.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 