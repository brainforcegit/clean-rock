import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { 
  AlertCircle, 
  CheckCircle2, 
  Globe, 
  MapPin, 
  Phone, 
  Clock, 
  Star, 
  Camera, 
  XCircle, 
  Info,
  Building,
  Link,
  Users,
  Calendar,
  ExternalLink,
  Shield,
  Zap,
  TrendingUp
} from 'lucide-react';
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { auditTheme } from '@/lib/styles/audit-theme';

interface GMBDataAnalysisProps {
  business?: UnifiedBusiness | null;
  auditData?: any;
}

interface GMBDataPoint {
  key: string;
  label: string;
  value: any;
  status: 'excellent' | 'good' | 'average' | 'poor' | 'missing';
  icon: React.ReactNode;
  description: string;
  recommendations?: string[];
}

interface GMBAnalysis {
  overall_score: number;
  completeness_score: number;
  data_points: GMBDataPoint[];
  recommendations: string[];
  strengths: string[];
  critical_issues: string[];
}

function GMBDataAnalysisComponent({ business, auditData }: GMBDataAnalysisProps) {
  const [gmbAnalysis, setGmbAnalysis] = useState<GMBAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (auditData?.serpapi_maps_response?.place_results) {
      analyzeGMBData(auditData.serpapi_maps_response.place_results);
    } else {
      setIsLoading(false);
    }
  }, [auditData]);

  const analyzeGMBData = (placeResults: any) => {
    const dataPoints: GMBDataPoint[] = [];
    let totalScore = 0;
    let maxScore = 0;
    const recommendations: string[] = [];
    const strengths: string[] = [];
    const criticalIssues: string[] = [];

    // Analyze each data point
    const checks = [
      {
        key: 'title',
        label: 'Business Name',
        icon: <Building className="w-4 h-4" />,
        description: 'Your business name as it appears on Google',
        weight: 10
      },
      {
        key: 'address',
        label: 'Address',
        icon: <MapPin className="w-4 h-4" />,
        description: 'Complete business address information',
        weight: 10
      },
      {
        key: 'phone',
        label: 'Phone Number',
        icon: <Phone className="w-4 h-4" />,
        description: 'Contact phone number for customers',
        weight: 8
      },
      {
        key: 'website',
        label: 'Website',
        icon: <Globe className="w-4 h-4" />,
        description: 'Business website URL',
        weight: 8
      },
      {
        key: 'hours',
        label: 'Business Hours',
        icon: <Clock className="w-4 h-4" />,
        description: 'Operating hours and schedule',
        weight: 9
      },
      {
        key: 'rating',
        label: 'Rating',
        icon: <Star className="w-4 h-4" />,
        description: 'Average customer rating',
        weight: 7
      },
      {
        key: 'reviews',
        label: 'Reviews Count',
        icon: <Users className="w-4 h-4" />,
        description: 'Total number of customer reviews',
        weight: 6
      },
      {
        key: 'images',
        label: 'Photos',
        icon: <Camera className="w-4 h-4" />,
        description: 'Business photos and images',
        weight: 6
      },
      {
        key: 'type',
        label: 'Business Category',
        icon: <Building className="w-4 h-4" />,
        description: 'Primary business category',
        weight: 7
      },
      {
        key: 'place_id',
        label: 'Google Place ID',
        icon: <Link className="w-4 h-4" />,
        description: 'Unique Google identifier',
        weight: 5
      }
    ];

    checks.forEach(check => {
      const value = placeResults[check.key];
      let status: GMBDataPoint['status'] = 'missing';
      let pointScore = 0;
      const pointRecommendations: string[] = [];

      maxScore += check.weight;

      if (value !== undefined && value !== null && value !== '') {
        switch (check.key) {
          case 'title':
            const titleStr = typeof value === 'string' ? value : String(value);
            status = titleStr.length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Business name is properly set');
            else criticalIssues.push('Business name is missing');
            break;

          case 'address':
            const addressStr = typeof value === 'string' ? value : String(value);
            status = addressStr.length > 10 ? 'excellent' : addressStr.length > 0 ? 'average' : 'missing';
            pointScore = status === 'excellent' ? check.weight : status === 'average' ? check.weight * 0.7 : 0;
            if (status === 'excellent') strengths.push('Complete address information available');
            else if (status === 'average') recommendations.push('Address information could be more complete');
            else criticalIssues.push('Address information is missing');
            break;

          case 'phone':
            const phoneStr = typeof value === 'string' ? value : String(value);
            status = phoneStr.length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Phone number is available for customers');
            else recommendations.push('Add a phone number for better customer contact');
            break;

          case 'website':
            const websiteStr = typeof value === 'string' ? value : String(value);
            status = websiteStr.length > 0 && websiteStr.startsWith('http') ? 'excellent' : websiteStr.length > 0 ? 'average' : 'missing';
            pointScore = status === 'excellent' ? check.weight : status === 'average' ? check.weight * 0.7 : 0;
            if (status === 'excellent') strengths.push('Website URL is properly configured');
            else if (status === 'average') recommendations.push('Ensure website URL is properly formatted');
            else recommendations.push('Add a website URL to drive more traffic');
            break;

          case 'hours':
            const hasHours = value && typeof value === 'object' && Object.keys(value).length > 0;
            status = hasHours ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Business hours are clearly defined');
            else recommendations.push('Add business hours to help customers know when you\'re open');
            break;

          case 'rating':
            const rating = parseFloat(value);
            if (rating >= 4.5) status = 'excellent';
            else if (rating >= 4.0) status = 'good';
            else if (rating >= 3.5) status = 'average';
            else if (rating > 0) status = 'poor';
            else status = 'missing';
            
            pointScore = status === 'excellent' ? check.weight : 
                        status === 'good' ? check.weight * 0.8 : 
                        status === 'average' ? check.weight * 0.6 : 
                        status === 'poor' ? check.weight * 0.4 : 0;
            
            if (status === 'excellent') strengths.push('Excellent customer rating');
            else if (status === 'good') strengths.push('Good customer rating');
            else if (status === 'average') recommendations.push('Work on improving customer satisfaction to boost rating');
            else if (status === 'poor') criticalIssues.push('Low customer rating needs immediate attention');
            else recommendations.push('Encourage customers to leave reviews');
            break;

          case 'reviews':
            const reviewCount = parseInt(value);
            if (reviewCount >= 100) status = 'excellent';
            else if (reviewCount >= 50) status = 'good';
            else if (reviewCount >= 20) status = 'average';
            else if (reviewCount > 0) status = 'poor';
            else status = 'missing';
            
            pointScore = status === 'excellent' ? check.weight : 
                        status === 'good' ? check.weight * 0.8 : 
                        status === 'average' ? check.weight * 0.6 : 
                        status === 'poor' ? check.weight * 0.4 : 0;
            
            if (status === 'excellent') strengths.push('Great number of customer reviews');
            else if (status === 'good') strengths.push('Good number of customer reviews');
            else recommendations.push('Encourage more customers to leave reviews');
            break;

          case 'images':
            const photoCount = Array.isArray(value) ? value.length : 0;
            if (photoCount >= 10) status = 'excellent';
            else if (photoCount >= 5) status = 'good';
            else if (photoCount >= 1) status = 'average';
            else status = 'missing';
            
            pointScore = status === 'excellent' ? check.weight : 
                        status === 'good' ? check.weight * 0.8 : 
                        status === 'average' ? check.weight * 0.6 : 0;
            
            if (status === 'excellent') strengths.push('Rich photo gallery showcases your business');
            else if (status === 'good') strengths.push('Good selection of business photos');
            else if (status === 'average') recommendations.push('Add more photos to showcase your business');
            else recommendations.push('Add photos to make your listing more appealing');
            break;

          case 'type':
            // Handle type field which can be an array or string
            let categoryStr = '';
            if (Array.isArray(value) && value.length > 0) {
              categoryStr = value[0]; // Use first type as primary category
            } else if (typeof value === 'string' && value.length > 0) {
              categoryStr = value;
            }
            status = categoryStr.length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Business category is properly set');
            else criticalIssues.push('Business category is missing');
            break;

          case 'place_id':
            const placeIdStr = typeof value === 'string' ? value : String(value);
            status = placeIdStr.length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Google Place ID is available');
            break;

          default:
            status = 'good';
            pointScore = check.weight * 0.8;
        }
      }

      totalScore += pointScore;

      dataPoints.push({
        key: check.key,
        label: check.label,
        value: value,
        status,
        icon: check.icon,
        description: check.description,
        recommendations: pointRecommendations
      });
    });

    const overallScore = Math.round((totalScore / maxScore) * 100);
    const completenessScore = Math.round((dataPoints.filter(dp => dp.status !== 'missing').length / dataPoints.length) * 100);

    setGmbAnalysis({
      overall_score: overallScore,
      completeness_score: completenessScore,
      data_points: dataPoints,
      recommendations: recommendations,
      strengths: strengths,
      critical_issues: criticalIssues
    });
    
    setIsLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-primary-600';
      case 'average': return 'text-amber-600';
      case 'poor': return 'text-red-600';
      case 'missing': return 'text-neutral-400';
      default: return 'text-neutral-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'good': return <TrendingUp className="w-4 h-4 text-primary-600" />;
      case 'average': return <AlertCircle className="w-4 h-4 text-amber-600" />;
      case 'poor': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'missing': return <XCircle className="w-4 h-4 text-neutral-400" />;
      default: return null;
    }
  };

  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" | null | undefined => {
    switch (status) {
      case 'excellent': return 'secondary';
      case 'good': return 'secondary';
      case 'average': return 'secondary';
      case 'poor': return 'secondary';
      case 'missing': return 'secondary';
      default: return 'secondary';
    }
  };

  const formatValue = (key: string, value: any) => {
    if (value === null || value === undefined || value === '') {
      return <span className="text-neutral-400 italic">Not provided</span>;
    }

    switch (key) {
      case 'hours':
        if (Array.isArray(value) && value.length > 0) {
          return (
            <div className="text-sm space-y-1">
              {value.slice(0, 3).map((dayObj: any, index: number) => {
                const dayName = Object.keys(dayObj)[0];
                const dayHours = dayObj[dayName];
                
                return (
                  <div key={index} className="text-xs">
                    <span className="font-medium capitalize">{dayName}:</span> {dayHours}
                  </div>
                );
              })}
              {value.length > 3 && <div className="text-xs text-gray-500">...and {value.length - 3} more days</div>}
            </div>
          );
        } else if (typeof value === 'object' && value !== null) {
          // Handle legacy object format
          const days = Object.keys(value);
          if (days.length === 0) return <span className="text-gray-400 italic">Not provided</span>;
          return (
            <div className="text-sm space-y-1">
              {days.slice(0, 3).map(day => {
                const dayValue = value[day];
                let displayValue = '';
                
                if (typeof dayValue === 'object' && dayValue !== null) {
                  displayValue = JSON.stringify(dayValue).replace(/[{}"]/g, '');
                } else {
                  displayValue = String(dayValue);
                }
                
                displayValue = displayValue.replace(/,/g, ', ');
                
                return (
                  <div key={day} className="text-xs">
                    <span className="font-medium capitalize">{day}:</span> {displayValue}
                  </div>
                );
              })}
              {days.length > 3 && <div className="text-xs text-gray-500">...and {days.length - 3} more days</div>}
            </div>
          );
        }
        return <span className="text-neutral-400 italic">Not provided</span>;

      case 'images':
        if (Array.isArray(value) && value.length > 0) {
          return (
            <div className="space-y-2">
              <span className="text-sm font-medium">{value.length} photos</span>
              <div className="flex gap-2">
                {value.slice(0, 3).map((photo: any, index: number) => (
                  <img
                    key={index}
                    src={photo.thumbnail || photo.serpapi_thumbnail}
                    alt={photo.title || `Business photo ${index + 1}`}
                    className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                    onError={(e) => {
                      const img = e.target as HTMLImageElement;
                      img.style.display = 'none';
                    }}
                  />
                ))}
                {value.length > 3 && (
                  <div className="w-16 h-16 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                    <span className="text-xs text-gray-500">+{value.length - 3}</span>
                  </div>
                )}
              </div>
            </div>
          );
        }
        return <span className="text-neutral-400 italic">No photos</span>;

      case 'rating':
        if (value) {
          return (
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="text-sm font-medium">{value}/5</span>
            </div>
          );
        }
        return <span className="text-neutral-400 italic">No rating</span>;

      case 'reviews':
        if (value) {
          return <span className="text-sm">{value} reviews</span>;
        }
        return <span className="text-neutral-400 italic">No reviews</span>;

      case 'website':
        if (value && typeof value === 'string' && value.startsWith('http')) {
          return (
            <a 
              href={value} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
            >
              <Globe className="w-3 h-3" />
              Visit website
              <ExternalLink className="w-3 h-3" />
            </a>
          );
        }
        return <span className="text-sm">{typeof value === 'object' ? JSON.stringify(value) : String(value)}</span>;

      case 'type':
        // Handle type field which can be an array or string
        if (Array.isArray(value) && value.length > 0) {
          return <span className="text-sm">{value[0]}</span>; // Show first type as primary category
        } else if (typeof value === 'string' && value.length > 0) {
          return <span className="text-sm">{value}</span>;
        }
        return <span className="text-neutral-400 italic">No category</span>;

      default:
        if (typeof value === 'object' && value !== null) {
          return <span className="text-sm">{JSON.stringify(value)}</span>;
        }
        return <span className="text-sm">{String(value)}</span>;
    }
  };

  const getOverallStatus = () => {
    if (!gmbAnalysis) return 'missing';
    if (gmbAnalysis.overall_score >= 80) return 'excellent';
    if (gmbAnalysis.overall_score >= 60) return 'good';
    if (gmbAnalysis.overall_score >= 40) return 'average';
    return 'poor';
  };

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="gmb-data" className="border rounded-lg">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <span className="font-medium">GMB Data Analysis</span>
              {gmbAnalysis && (
                <div className="flex items-center gap-2">
                  {getStatusIcon(getOverallStatus())}
                  <Badge variant={getStatusBadgeVariant(getOverallStatus())} className={getStatusColor(getOverallStatus())}>
                    {getOverallStatus().charAt(0).toUpperCase() + getOverallStatus().slice(1)}
                  </Badge>
                  <span className="text-sm text-gray-500">({gmbAnalysis.overall_score}% score)</span>
                </div>
              )}
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4 pb-4">
          {isLoading ? (
            <div className="py-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-sm text-gray-500">Analyzing GMB data...</p>
            </div>
          ) : !gmbAnalysis ? (
            <div className="py-8 text-center">
              <Building className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No GMB data available</p>
              <p className="text-sm text-gray-400">GMB data is analyzed when a business audit is run</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Single GMB Data Card */}
              <div className="bg-white border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">Google My Business Profile</h3>
                    <p className="text-xs text-gray-500">Complete information about your business listing</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-blue-600">{gmbAnalysis.overall_score}%</div>
                    <div className="text-xs text-gray-500">Profile Score</div>
                  </div>
                </div>

                {/* Business Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs font-medium text-gray-600">Business Name</label>
                      <p className="text-xs text-gray-900">{gmbAnalysis.data_points.find(dp => dp.key === 'title')?.value || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600">Address</label>
                      <p className="text-xs text-gray-900">{gmbAnalysis.data_points.find(dp => dp.key === 'address')?.value || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600">Phone Number</label>
                      <p className="text-xs text-gray-900">{gmbAnalysis.data_points.find(dp => dp.key === 'phone')?.value || 'Not provided'}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs font-medium text-gray-600">Website</label>
                      <div className="text-xs text-gray-900">
                        {formatValue('website', gmbAnalysis.data_points.find(dp => dp.key === 'website')?.value)}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600">Rating</label>
                      <div className="text-xs text-gray-900">
                        {formatValue('rating', gmbAnalysis.data_points.find(dp => dp.key === 'rating')?.value)}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600">Reviews</label>
                      <div className="text-xs text-gray-900">
                        {formatValue('reviews', gmbAnalysis.data_points.find(dp => dp.key === 'reviews')?.value)}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs font-medium text-gray-600">Business Hours</label>
                      <div className="text-xs text-gray-900">
                        {formatValue('hours', gmbAnalysis.data_points.find(dp => dp.key === 'hours')?.value)}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600">Photos</label>
                      <div className="text-xs text-gray-900">
                        {formatValue('images', gmbAnalysis.data_points.find(dp => dp.key === 'images')?.value)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Data Completeness Status */}
                <div className="border-t pt-3">
                  <h4 className="text-xs font-medium text-gray-600 mb-2">Profile Completeness</h4>
                  <div className="flex flex-wrap gap-1">
                    {gmbAnalysis.data_points.map((dataPoint, index) => (
                      <div key={index} className="flex items-center gap-1">
                        {dataPoint.status === 'excellent' || dataPoint.status === 'good' ? (
                          <div className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{dataPoint.label}</span>
                          </div>
                        ) : dataPoint.status === 'average' ? (
                          <div className="flex items-center gap-1 bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs">
                            <AlertCircle className="w-3 h-3" />
                            <span>{dataPoint.label}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs">
                            <XCircle className="w-3 h-3" />
                            <span>{dataPoint.label}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recommendations - Always show */}
              <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg p-3">
                <h4 className="font-semibold text-amber-900 mb-2 flex items-center gap-2 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  Why Complete Your GMB Profile Matters for Rankings
                </h4>
                <div className="space-y-2 text-xs text-amber-800">
                  <p className="text-xs mb-2 text-amber-900">
                    Missing or incomplete information can significantly impact your local search rankings. Here's what you should focus on:
                  </p>
                  
                  {/* Critical Issues */}
                  {gmbAnalysis.critical_issues.length > 0 && (
                    <div className="mb-2">
                      <p className="font-medium text-red-900 mb-1 text-xs">🚨 Critical Issues:</p>
                      {gmbAnalysis.critical_issues.slice(0, 3).map((issue, index) => (
                        <div key={index} className="flex items-start gap-1 mb-1">
                          <span className="text-red-600 font-bold text-xs">•</span>
                          <span className="text-red-800 text-xs">{issue}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Recommendations */}
                  {gmbAnalysis.recommendations.length > 0 && (
                    <div className="mb-2">
                      <p className="font-medium text-amber-900 mb-1 text-xs">⚡ Action Items:</p>
                      {gmbAnalysis.recommendations.slice(0, 3).map((rec, index) => (
                        <div key={index} className="flex items-start gap-1 mb-1">
                          <span className="text-amber-600 font-bold text-xs">•</span>
                          <span className="text-amber-800 text-xs">{rec}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Always show general recommendations */}
                  <div className="mb-2">
                    <p className="font-medium text-amber-900 mb-1 text-xs">📈 Ranking Impact:</p>
                    <div className="space-y-1">
                      <div className="flex items-start gap-1">
                        <span className="text-green-600 font-bold text-xs">•</span>
                        <span className="text-amber-800 text-xs">Complete profiles rank up to 50% higher in local search results</span>
                      </div>
                      <div className="flex items-start gap-1">
                        <span className="text-green-600 font-bold text-xs">•</span>
                        <span className="text-amber-800 text-xs">Adding photos increases engagement by 42% and clicks by 35%</span>
                      </div>
                      <div className="flex items-start gap-1">
                        <span className="text-green-600 font-bold text-xs">•</span>
                        <span className="text-amber-800 text-xs">Businesses with complete hours info get 38% more visits</span>
                      </div>
                      <div className="flex items-start gap-1">
                        <span className="text-green-600 font-bold text-xs">•</span>
                        <span className="text-amber-800 text-xs">Regular reviews and responses improve local ranking by 25%</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-amber-100 border border-amber-300 rounded-lg p-2">
                    <p className="font-semibold text-amber-900 mb-1 text-xs">💡 Pro Tip:</p>
                    <p className="text-amber-800 text-xs">
                      Each missing piece of information is a missed opportunity for customers to find you. 
                      Google favors complete, accurate, and regularly updated business profiles in local search results.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export const GMBDataAnalysis = React.memo(GMBDataAnalysisComponent);