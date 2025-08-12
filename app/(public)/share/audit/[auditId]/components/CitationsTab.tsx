import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Search, Globe, MapPin, Star, Users, Newspaper, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
import { auditTheme } from '@/lib/styles/audit-theme';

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

interface CitationsTabProps {
  citationsData: CitationsData | null;
}

export const CitationsTab = ({ citationsData }: CitationsTabProps) => {
  if (!citationsData) {
    return (
      <div className="py-12 text-center">
        <Search className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
        <p className="text-neutral-500 mb-2">No citations analysis available</p>
        <p className="text-sm text-neutral-400">Citations are analyzed as part of the business audit</p>
      </div>
    );
  }

  const renderCitationsList = (citations: CitationEntry[], maxItems = 5) => {
    if (!citations.length) {
      return <p className="text-sm text-neutral-500">No citations found in this category</p>;
    }

    return (
      <div className="space-y-3">
        {citations.slice(0, maxItems).map((citation, index) => (
          <div key={index} className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 hover:bg-neutral-100 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <h4 className="font-medium text-sm text-neutral-900">{citation.title}</h4>
                <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{citation.snippet}</p>
                <p className="text-xs text-neutral-500 mt-1">{citation.domain}</p>
              </div>
              <a
                href={citation.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 p-1 hover:bg-neutral-100 rounded transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-neutral-500" />
              </a>
            </div>
          </div>
        ))}
        {citations.length > maxItems && (
          <p className="text-xs text-neutral-500 text-center mt-3">
            And {citations.length - maxItems} more citations...
          </p>
        )}
      </div>
    );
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
          <CardTitle className="text-base text-neutral-900">Citations Overview</CardTitle>
          <CardDescription className="text-xs text-neutral-500">Analysis of your business mentions across the web</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
            <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
              <Globe className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-xl font-bold text-neutral-900">{citationsData.total_found}</div>
              <div className="text-xs text-neutral-500">Total Citations</div>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
              <MapPin className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-xl font-bold text-neutral-900">{citationsData.directories.length}</div>
              <div className="text-xs text-neutral-500">Directories</div>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
              <Star className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-xl font-bold text-neutral-900">{citationsData.reviews_sites.length}</div>
              <div className="text-xs text-neutral-500">Review Sites</div>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg border border-neutral-200">
              <Newspaper className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-xl font-bold text-neutral-900">{citationsData.news_mentions.length}</div>
              <div className="text-xs text-neutral-500">News Mentions</div>
            </div>
          </div>
          
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-neutral-700">Quality Score</span>
              <span className="text-sm font-bold text-neutral-900">{citationsData.quality_score}/100</span>
            </div>
            <Progress value={citationsData.quality_score} className="h-2" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-neutral-900">
              <MapPin className="h-4 w-4 text-primary-600" />
              Business Directories ({citationsData.directories.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {renderCitationsList(citationsData.directories)}
          </CardContent>
        </Card>

        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-neutral-900">
              <Star className="h-4 w-4 text-primary-600" />
              Review Sites ({citationsData.reviews_sites.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {renderCitationsList(citationsData.reviews_sites)}
          </CardContent>
        </Card>

        {citationsData.social_media.length > 0 && (
          <Card className={auditTheme.components.card}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2 text-neutral-900">
                <Users className="h-4 w-4 text-primary-600" />
                Social Media ({citationsData.social_media.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {renderCitationsList(citationsData.social_media)}
            </CardContent>
          </Card>
        )}

        {citationsData.news_mentions.length > 0 && (
          <Card className={auditTheme.components.card}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2 text-neutral-900">
                <Newspaper className="h-4 w-4 text-primary-600" />
                News & Press ({citationsData.news_mentions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {renderCitationsList(citationsData.news_mentions)}
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-neutral-900">
              <div className="p-1 bg-green-50 rounded">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              </div>
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            {citationsData.analysis.strengths.length > 0 ? (
              <ul className="space-y-2">
                {citationsData.analysis.strengths.map((strength, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-neutral-700">{strength}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-neutral-500">Building your online presence...</p>
            )}
          </CardContent>
        </Card>

        <Card className={auditTheme.components.card}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-neutral-900">
              <div className="p-1 bg-amber-50 rounded">
                <AlertCircle className="h-4 w-4 text-amber-600" />
              </div>
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {citationsData.analysis.recommendations.length > 0 ? (
              <ul className="space-y-2">
                {citationsData.analysis.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-neutral-700">{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-neutral-500">No specific recommendations at this time.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};