import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, CheckCircle2, Globe, MapPin, Newspaper, Search, Star, TrendingUp, XCircle, ExternalLink, RefreshCw } from 'lucide-react';
import { GmbAuditService } from '@/lib/api/generated/services/GmbAuditService';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { toast } from 'sonner';
import { auditTheme } from '@/lib/styles/audit-theme';

interface CitationsSectionProps {
  business?: UnifiedBusiness | null;
  auditData?: any;
}

interface CitationEntry {
  title: string;
  link: string;
  snippet: string;
  domain: string;
  position: number;
}

interface CitationsData {
  total_found: number;
  own_website: CitationEntry[];
  directories: CitationEntry[];
  social_media: CitationEntry[];
  news_mentions: CitationEntry[];
  reviews_sites: CitationEntry[];
  other: CitationEntry[];
  quality_score: number;
  analysis: {
    status: 'poor' | 'average' | 'good' | 'excellent';
    recommendations: string[];
    strengths: string[];
    weaknesses: string[];
    missing_major_sites?: string[];
  };
}

function CitationsSectionComponent({ business, auditData }: CitationsSectionProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [citationsData, setCitationsData] = useState<CitationsData | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  useEffect(() => {
    // Check if citations data is available in the audit data
    if (auditData?.citations_analysis) {
      setCitationsData(auditData.citations_analysis);
      setLastChecked(auditData.citations_checked_at ? new Date(auditData.citations_checked_at) : new Date(auditData.created_at));
      setIsLoading(false);
    }
  }, [auditData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-primary-600';
      case 'average': return 'text-amber-600';
      case 'poor': return 'text-red-600';
      default: return 'text-neutral-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'good': return <TrendingUp className="w-4 h-4 text-primary-600" />;
      case 'average': return <AlertCircle className="w-4 h-4 text-amber-600" />;
      case 'poor': return <XCircle className="w-4 h-4 text-red-600" />;
      default: return null;
    }
  };

  const renderCitationsList = (citations: CitationEntry[], maxItems = 5) => {
    if (!citations.length) {
      return <p className="text-sm text-neutral-500">No citations found in this category</p>;
    }

    return (
      <div className="space-y-2">
        {citations.slice(0, maxItems).map((citation, index) => (
          <div key={index} className="border border-neutral-200 rounded-lg p-3 hover:bg-neutral-50 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm text-neutral-900 truncate">{citation.title}</h4>
                <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{citation.snippet}</p>
                <p className="text-xs text-neutral-500 mt-1">{citation.domain}</p>
              </div>
              <a
                href={citation.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 p-1 hover:bg-neutral-100 rounded"
              >
                <ExternalLink className="w-4 h-4 text-neutral-400" />
              </a>
            </div>
          </div>
        ))}
        {citations.length > maxItems && (
          <p className="text-xs text-gray-500 text-center mt-2">
            And {citations.length - maxItems} more...
          </p>
        )}
      </div>
    );
  };

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="citations" className="border rounded-lg">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <span className="font-medium">Citations</span>
              {citationsData && (
                <div className="flex items-center gap-2">
                  {getStatusIcon(citationsData.analysis.status)}
                  <Badge variant="outline" className={getStatusColor(citationsData.analysis.status)}>
                    {citationsData.analysis.status.charAt(0).toUpperCase() + citationsData.analysis.status.slice(1)}
                  </Badge>
                  <span className="text-sm text-gray-500">({citationsData.total_found} found)</span>
                </div>
              )}
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4 pb-4">
          {isLoading ? (
            <div className="py-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-sm text-gray-500">Loading citations data...</p>
            </div>
          ) : !citationsData ? (
            <div className="py-8 text-center">
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No citations analysis available</p>
              <p className="text-sm text-gray-400">Citations are analyzed as part of the business audit</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Citations Overview</CardTitle>
                  <CardDescription>
                    {lastChecked && `Last checked: ${lastChecked.toLocaleDateString()}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Quality Score */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Quality Score</span>
                        <span className="text-sm font-bold">{citationsData.quality_score}/100</span>
                      </div>
                      <Progress value={citationsData.quality_score} className="h-2" />
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                      <div className="text-center">
                        <Globe className="w-8 h-8 text-blue-500 mx-auto mb-1" />
                        <p className="text-2xl font-bold">{citationsData.total_found}</p>
                        <p className="text-xs text-gray-500">Total Citations</p>
                      </div>
                      <div className="text-center">
                        <MapPin className="w-8 h-8 text-green-500 mx-auto mb-1" />
                        <p className="text-2xl font-bold">{citationsData.directories.length}</p>
                        <p className="text-xs text-gray-500">Directories</p>
                      </div>
                      <div className="text-center">
                        <Star className="w-8 h-8 text-yellow-500 mx-auto mb-1" />
                        <p className="text-2xl font-bold">{citationsData.reviews_sites.length}</p>
                        <p className="text-xs text-gray-500">Review Sites</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Analysis Tabs */}
              <Tabs defaultValue="recommendations" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
                  <TabsTrigger value="strengths">Strengths</TabsTrigger>
                  <TabsTrigger value="citations">Citations</TabsTrigger>
                </TabsList>

                <TabsContent value="recommendations" className="mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Recommended Actions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {citationsData.analysis.recommendations.length > 0 ? (
                        <ul className="space-y-2">
                          {citationsData.analysis.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-500">No specific recommendations at this time.</p>
                      )}

                      {citationsData.analysis.missing_major_sites && citationsData.analysis.missing_major_sites.length > 0 && (
                        <div className="mt-4 p-3 bg-amber-50 rounded-lg">
                          <p className="text-sm font-medium text-amber-900 mb-2">Missing from major sites:</p>
                          <div className="flex flex-wrap gap-2">
                            {citationsData.analysis.missing_major_sites.map((site, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {site}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="strengths" className="mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Current Strengths</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {citationsData.analysis.strengths.length > 0 ? (
                        <ul className="space-y-2">
                          {citationsData.analysis.strengths.map((strength, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm">{strength}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-500">Building your online presence...</p>
                      )}

                      {citationsData.analysis.weaknesses.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-medium text-gray-700 mb-2">Areas for improvement:</p>
                          <ul className="space-y-1">
                            {citationsData.analysis.weaknesses.map((weakness, index) => (
                              <li key={index} className="text-sm text-gray-600 ml-4">• {weakness}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="citations" className="mt-4">
                  <div className="space-y-4">
                    {/* Own Website */}
                    {citationsData.own_website.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center gap-2">
                            <Globe className="w-4 h-4" />
                            Your Website
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {renderCitationsList(citationsData.own_website)}
                        </CardContent>
                      </Card>
                    )}

                    {/* Directories */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          Business Directories ({citationsData.directories.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {renderCitationsList(citationsData.directories)}
                      </CardContent>
                    </Card>

                    {/* Review Sites */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Star className="w-4 h-4" />
                          Review Sites ({citationsData.reviews_sites.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {renderCitationsList(citationsData.reviews_sites)}
                      </CardContent>
                    </Card>

                    {/* Social Media */}
                    {citationsData.social_media.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Social Media ({citationsData.social_media.length})</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {renderCitationsList(citationsData.social_media)}
                        </CardContent>
                      </Card>
                    )}

                    {/* News Mentions */}
                    {citationsData.news_mentions.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center gap-2">
                            <Newspaper className="w-4 h-4" />
                            News & Press ({citationsData.news_mentions.length})
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {renderCitationsList(citationsData.news_mentions)}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export const CitationsSection = React.memo(CitationsSectionComponent);