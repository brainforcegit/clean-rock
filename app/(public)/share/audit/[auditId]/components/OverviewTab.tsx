import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Target, CheckCircle2, XCircle, TrendingDown, DollarSign, TrendingUp, AlertCircle } from "lucide-react";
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

interface OverviewTabProps {
  auditData: AuditResult;
  gmbAnalysis: GMBAnalysis | null;
  citationsData: CitationsData | null;
}

export const OverviewTab = ({ auditData, gmbAnalysis, citationsData }: OverviewTabProps) => {
  const criticalIssues = [
    ...(gmbAnalysis?.critical_issues || []),
    ...((auditData as any)?.issues_identified || [])
  ];

  const recommendations = [
    ...(gmbAnalysis?.recommendations || []),
    ...(citationsData?.analysis?.recommendations || [])
  ];

  const strengths = [
    ...(gmbAnalysis?.strengths || []),
    ...(citationsData?.analysis?.strengths || [])
  ];

  return (
    <div className="space-y-4">
      {auditData.revenue_impact && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <Card className="border-neutral-200 bg-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-600 font-medium">Lost Leads</p>
                  <p className="text-2xl font-bold text-neutral-900">
                    {auditData.revenue_impact.lost_leads_monthly || 0}
                  </p>
                  <p className="text-xs text-neutral-500">per month</p>
                </div>
                <div className="p-2 bg-red-50 rounded-lg">
                  <TrendingDown className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-neutral-200 bg-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-600 font-medium">Lost Revenue</p>
                  <p className="text-2xl font-bold text-neutral-900">
                    ${auditData.revenue_impact.lost_revenue_monthly || 0}
                  </p>
                  <p className="text-xs text-neutral-500">per month</p>
                </div>
                <div className="p-2 bg-red-50 rounded-lg">
                  <DollarSign className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-neutral-200 bg-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-600 font-medium">Recovery Potential</p>
                  <p className="text-2xl font-bold text-primary-600">
                    ${auditData.revenue_impact.potential_revenue_recovery || 0}
                  </p>
                  <p className="text-xs text-neutral-500">opportunity</p>
                </div>
                <div className="p-2 bg-primary-50 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-primary-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {criticalIssues.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
        >
          <Card className={auditTheme.components.card}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-neutral-900">
                <div className="p-1.5 bg-red-50 rounded">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                </div>
                Critical Issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {criticalIssues.slice(0, 5).map((issue, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                    <XCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-neutral-800">{issue}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">High priority</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {recommendations.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card className={auditTheme.components.card}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-neutral-900">
                <div className="p-1.5 bg-primary-50 rounded">
                  <Target className="h-4 w-4 text-primary-600" />
                </div>
                Recommended Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {recommendations.slice(0, 5).map((rec, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                    <AlertCircle className="h-4 w-4 text-primary-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-neutral-800">{rec}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {strengths.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
        >
          <Card className={auditTheme.components.card}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-neutral-900">
                <div className="p-1.5 bg-green-50 rounded">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                </div>
                Current Strengths
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {strengths.slice(0, 5).map((strength, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                    <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-neutral-800">{strength}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
};