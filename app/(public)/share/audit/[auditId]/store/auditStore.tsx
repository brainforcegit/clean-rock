import { create } from 'zustand';
import { Building, MapPin, Phone, Globe, Clock, Star, Users, Camera, Link } from "lucide-react";
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';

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

interface AuditStore {
  auditData: AuditResult | null;
  gmbAnalysis: GMBAnalysis | null;
  citationsData: CitationsData | null;
  activeTab: string;
  setAuditData: (data: AuditResult | null) => void;
  setGmbAnalysis: (analysis: GMBAnalysis | null) => void;
  setCitationsData: (data: CitationsData | null) => void;
  setActiveTab: (tab: string) => void;
  processGMBAnalysis: (placeResults: any) => GMBAnalysis;
}

export const useAuditStore = create<AuditStore>((set, get) => ({
  auditData: null,
  gmbAnalysis: null,
  citationsData: null,
  activeTab: 'overview',
  
  setAuditData: (data) => set({ auditData: data }),
  setGmbAnalysis: (analysis) => set({ gmbAnalysis: analysis }),
  setCitationsData: (data) => set({ citationsData: data }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  
  processGMBAnalysis: (placeResults: any): GMBAnalysis => {
    const dataPoints: GMBDataPoint[] = [];
    let totalScore = 0;
    let maxScore = 0;
    const recommendations: string[] = [];
    const strengths: string[] = [];
    const criticalIssues: string[] = [];

    const checks = [
      { key: 'title', label: 'Business Name', icon: <Building className="w-4 h-4" />, weight: 10 },
      { key: 'address', label: 'Address', icon: <MapPin className="w-4 h-4" />, weight: 10 },
      { key: 'phone', label: 'Phone Number', icon: <Phone className="w-4 h-4" />, weight: 8 },
      { key: 'website', label: 'Website', icon: <Globe className="w-4 h-4" />, weight: 8 },
      { key: 'hours', label: 'Business Hours', icon: <Clock className="w-4 h-4" />, weight: 9 },
      { key: 'rating', label: 'Rating', icon: <Star className="w-4 h-4" />, weight: 7 },
      { key: 'reviews', label: 'Reviews Count', icon: <Users className="w-4 h-4" />, weight: 6 },
      { key: 'images', label: 'Photos', icon: <Camera className="w-4 h-4" />, weight: 6 },
      { key: 'type', label: 'Business Category', icon: <Building className="w-4 h-4" />, weight: 7 },
      { key: 'place_id', label: 'Google Place ID', icon: <Link className="w-4 h-4" />, weight: 5 }
    ];

    checks.forEach(check => {
      const value = placeResults[check.key];
      let status: GMBDataPoint['status'] = 'missing';
      let pointScore = 0;

      maxScore += check.weight;

      if (value !== undefined && value !== null && value !== '') {
        switch (check.key) {
          case 'title':
            status = String(value).length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Business name is properly set');
            else criticalIssues.push('Business name is missing');
            break;
          case 'address':
            const addressStr = String(value);
            status = addressStr.length > 10 ? 'excellent' : addressStr.length > 0 ? 'average' : 'missing';
            pointScore = status === 'excellent' ? check.weight : status === 'average' ? check.weight * 0.7 : 0;
            if (status === 'excellent') strengths.push('Complete address information available');
            else if (status === 'average') recommendations.push('Address information could be more complete');
            else criticalIssues.push('Address information is missing');
            break;
          case 'phone':
            status = String(value).length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Phone number is available for customers');
            else recommendations.push('Add a phone number for better customer contact');
            break;
          case 'website':
            const websiteStr = String(value);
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
            let categoryStr = '';
            if (Array.isArray(value) && value.length > 0) {
              categoryStr = value[0];
            } else if (typeof value === 'string' && value.length > 0) {
              categoryStr = value;
            }
            status = categoryStr.length > 0 ? 'excellent' : 'missing';
            pointScore = status === 'excellent' ? check.weight : 0;
            if (status === 'excellent') strengths.push('Business category is properly set');
            else criticalIssues.push('Business category is missing');
            break;
          case 'place_id':
            status = String(value).length > 0 ? 'excellent' : 'missing';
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
        description: ''
      });
    });

    const overallScore = Math.round((totalScore / maxScore) * 100);
    const completenessScore = Math.round((dataPoints.filter(dp => dp.status !== 'missing').length / dataPoints.length) * 100);

    return {
      overall_score: overallScore,
      completeness_score: completenessScore,
      data_points: dataPoints,
      recommendations,
      strengths,
      critical_issues: criticalIssues
    };
  }
}));