import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Building, CheckCircle2, CheckCircle, TrendingUp, AlertCircle, XCircle, Star, Globe, ExternalLink } from "lucide-react";
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { auditTheme } from '@/lib/styles/audit-theme';

interface GMBDataPoint {
  key: string;
  label: string;
  value: any;
  status: 'excellent' | 'good' | 'average' | 'poor' | 'missing';
  icon: React.ReactNode;
  description: string;
}

interface GMBAnalysis {
  overall_score: number;
  completeness_score: number;
  data_points: GMBDataPoint[];
  recommendations: string[];
  strengths: string[];
  critical_issues: string[];
}

interface GMBDataTabProps {
  auditData: AuditResult;
  gmbAnalysis: GMBAnalysis | null;
}

export const GMBDataTab = ({ auditData, gmbAnalysis }: GMBDataTabProps) => {
  if (!gmbAnalysis) {
    return (
      <div className="py-12 text-center">
        <Building className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
        <p className="text-neutral-500 mb-2">No GMB data available</p>
        <p className="text-sm text-neutral-400">GMB data is analyzed when a business audit is run</p>
      </div>
    );
  }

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

  const formatValue = (key: string, value: any) => {
    if (value === null || value === undefined || value === '') {
      return <span className="text-neutral-400 italic">Not provided</span>;
    }

    switch (key) {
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

      case 'images':
        if (Array.isArray(value) && value.length > 0) {
          return <span className="text-sm">{value.length} photos</span>;
        }
        return <span className="text-neutral-400 italic">No photos</span>;

      case 'hours':
        if (value && typeof value === 'object' && Object.keys(value).length > 0) {
          return <span className="text-sm">Business hours available</span>;
        }
        return <span className="text-neutral-400 italic">No hours provided</span>;

      default:
        if (typeof value === 'object' && value !== null) {
          return <span className="text-sm">{JSON.stringify(value)}</span>;
        }
        return <span className="text-sm">{String(value)}</span>;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <Card className={auditTheme.components.card}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-neutral-900">Google My Business Profile Analysis</CardTitle>
          <CardDescription className="text-xs text-neutral-500">Complete analysis of your GMB profile completeness and optimization</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Building className="h-4 w-4 text-primary-600" />
                <span className="font-medium text-sm text-neutral-800">Profile Completeness Score</span>
              </div>
              <div className="text-2xl font-bold text-primary-600">{gmbAnalysis.overall_score}%</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-neutral-600 mb-1">Data Points Complete</div>
              <div className="text-lg font-semibold text-neutral-900">{gmbAnalysis.completeness_score}%</div>
            </div>
          </div>
          <Progress value={gmbAnalysis.overall_score} className="h-2 mb-6" />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {gmbAnalysis.data_points.map((dataPoint, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div className="flex items-center gap-2">
                  {dataPoint.icon}
                  <span className="text-sm font-medium text-neutral-800">{dataPoint.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusIcon(dataPoint.status)}
                  <span className={`text-sm font-medium ${getStatusColor(dataPoint.status)}`}>
                    {dataPoint.status.charAt(0).toUpperCase() + dataPoint.status.slice(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className={auditTheme.components.card}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-neutral-900">Business Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-neutral-600">Business Name</label>
                <div className="mt-1">
                  {formatValue('title', gmbAnalysis.data_points.find(dp => dp.key === 'title')?.value)}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-600">Address</label>
                <div className="mt-1">
                  {formatValue('address', gmbAnalysis.data_points.find(dp => dp.key === 'address')?.value)}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-600">Phone Number</label>
                <div className="mt-1">
                  {formatValue('phone', gmbAnalysis.data_points.find(dp => dp.key === 'phone')?.value)}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-600">Website</label>
                <div className="mt-1">
                  {formatValue('website', gmbAnalysis.data_points.find(dp => dp.key === 'website')?.value)}
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-neutral-600">Rating</label>
                <div className="mt-1">
                  {formatValue('rating', gmbAnalysis.data_points.find(dp => dp.key === 'rating')?.value)}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-600">Reviews</label>
                <div className="mt-1">
                  {formatValue('reviews', gmbAnalysis.data_points.find(dp => dp.key === 'reviews')?.value)}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-600">Photos</label>
                <div className="mt-1">
                  {formatValue('images', gmbAnalysis.data_points.find(dp => dp.key === 'images')?.value)}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-600">Business Hours</label>
                <div className="mt-1">
                  {formatValue('hours', gmbAnalysis.data_points.find(dp => dp.key === 'hours')?.value)}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className={auditTheme.components.card}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 text-neutral-900">
            <div className="p-1.5 bg-amber-50 rounded">
              <AlertCircle className="h-4 w-4 text-amber-600" />
            </div>
            GMB Optimization Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {gmbAnalysis.critical_issues.length > 0 && (
              <div>
                <h4 className="font-medium text-sm text-neutral-900 mb-2">Critical Issues</h4>
                <div className="space-y-2">
                  {gmbAnalysis.critical_issues.map((issue, index) => (
                    <div key={index} className="flex items-start gap-2 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                      <XCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-neutral-700">{issue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {gmbAnalysis.recommendations.length > 0 && (
              <div>
                <h4 className="font-medium text-sm text-neutral-900 mb-2">Recommendations</h4>
                <div className="space-y-2">
                  {gmbAnalysis.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-2 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                      <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-neutral-700">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {gmbAnalysis.critical_issues.length === 0 && gmbAnalysis.recommendations.length === 0 && (
              <div className="text-center py-8">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="text-base font-semibold text-neutral-900">Great Job!</span>
                </div>
                <p className="text-sm text-neutral-600">
                  Your GMB profile is well-optimized with no critical issues or recommendations at this time.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};